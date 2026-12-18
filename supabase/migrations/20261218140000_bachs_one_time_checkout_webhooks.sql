CREATE TABLE IF NOT EXISTS public.bachs_processed_webhook_events (
    event_id TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.bachs_processed_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.bachs_processed_webhook_events FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.fulfill_bachs_checkout_event(
    p_event_id TEXT,
    p_user_id UUID,
    p_plan_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
    v_plan_interval TEXT;
    v_plan_price NUMERIC(10, 2);
    v_plan_tier TEXT;
    v_current_vip_until TIMESTAMPTZ;
    v_start_at TIMESTAMPTZ;
    v_duration INTERVAL;
    v_inserted INTEGER;
BEGIN
    IF p_event_id IS NULL OR p_event_id = '' OR p_user_id IS NULL OR p_plan_id IS NULL OR p_plan_id = '' THEN
        RAISE EXCEPTION 'Invalid Bachs checkout event metadata';
    END IF;

    SELECT interval, price, tier
      INTO v_plan_interval, v_plan_price, v_plan_tier
      FROM public.subscription_plans
     WHERE id = p_plan_id;
    IF NOT FOUND OR v_plan_tier = 'free' OR v_plan_price <= 0 THEN
        RAISE EXCEPTION 'Paid subscription plan not found';
    END IF;

    INSERT INTO public.bachs_processed_webhook_events (event_id)
    VALUES (p_event_id)
    ON CONFLICT (event_id) DO NOTHING;
    GET DIAGNOSTICS v_inserted = ROW_COUNT;
    IF v_inserted = 0 THEN
        RETURN false;
    END IF;

    SELECT vip_until
      INTO v_current_vip_until
      FROM public.profiles
     WHERE id = p_user_id
     FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Profile for Bachs checkout event not found';
    END IF;

    v_start_at := GREATEST(COALESCE(v_current_vip_until, now()), now());
    v_duration := CASE v_plan_interval
        WHEN 'weekly' THEN INTERVAL '7 days'
        WHEN 'yearly' THEN INTERVAL '1 year'
        WHEN 'lifetime' THEN INTERVAL '100 years'
        ELSE INTERVAL '1 month'
    END;

    UPDATE public.profiles
       SET role = CASE WHEN role = 'admin' THEN role ELSE 'vip_user' END,
           subscription_status = 'active',
           subscription_tier = 'vip',
           current_plan_id = p_plan_id,
           vip_until = v_start_at + v_duration,
           updated_at = now()
     WHERE id = p_user_id;

    RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.fulfill_bachs_checkout_event(TEXT, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_bachs_checkout_event(TEXT, UUID, TEXT) TO service_role;
