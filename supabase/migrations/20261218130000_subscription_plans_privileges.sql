ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active subscription plans" ON public.subscription_plans;
CREATE POLICY "Public can view active subscription plans"
    ON public.subscription_plans FOR SELECT
    USING (is_active = true);

GRANT SELECT ON TABLE public.subscription_plans TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.subscription_plans TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.subscription_plans TO service_role;
