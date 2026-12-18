-- Grant privileges on system_settings and manual_payment_methods so Admin saves work reliably
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin full control on system_settings" ON public.system_settings;
CREATE POLICY "Admin full control on system_settings"
    ON public.system_settings FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.system_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.system_settings TO service_role;

ALTER TABLE public.manual_payment_methods ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON TABLE public.manual_payment_methods TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.manual_payment_methods TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.manual_payment_methods TO service_role;
