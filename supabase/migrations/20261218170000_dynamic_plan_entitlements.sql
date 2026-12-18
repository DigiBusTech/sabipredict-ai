ALTER TABLE public.subscription_plans
  ADD COLUMN IF NOT EXISTS entitlements JSONB NOT NULL DEFAULT '{}'::jsonb;

UPDATE public.subscription_plans
SET entitlements = CASE
  WHEN tier = 'free' THEN
    '{"features": {"remix_studio": true, "screenshot_ocr": true, "predictions": true, "vip_lounge": false, "match_analytics": false, "affiliate_dashboard": false, "ad_free": false}, "limits": {"dailyRemixes": 10, "dailyOcr": 1, "maxLegs": 25, "maxSplits": 3}}'::jsonb
  WHEN id IN ('plan_vip_weekly', 'plan_vip_yearly') THEN
    '{"features": {"remix_studio": true, "screenshot_ocr": true, "predictions": true, "vip_lounge": true, "match_analytics": true, "affiliate_dashboard": false, "ad_free": true}, "limits": {"dailyRemixes": null, "dailyOcr": null, "maxLegs": null, "maxSplits": 3}}'::jsonb
  ELSE
    '{"features": {"remix_studio": true, "screenshot_ocr": true, "predictions": true, "vip_lounge": true, "match_analytics": true, "affiliate_dashboard": true, "ad_free": true}, "limits": {"dailyRemixes": null, "dailyOcr": null, "maxLegs": null, "maxSplits": 3}}'::jsonb
END
WHERE entitlements IS NULL OR entitlements = '{}'::jsonb;

ALTER TABLE public.subscription_plans
  ALTER COLUMN entitlements SET DEFAULT
    '{"features": {"remix_studio": true, "screenshot_ocr": true, "predictions": true, "vip_lounge": true, "match_analytics": true, "affiliate_dashboard": true, "ad_free": true}, "limits": {"dailyRemixes": null, "dailyOcr": null, "maxLegs": null, "maxSplits": 3}}'::jsonb;
