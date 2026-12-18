-- =============================================================================
-- SABIREMIX: DYNAMIC SUBSCRIPTION PLANS SEED (ADMIN-MANAGED)
-- Run this in Supabase SQL Editor to populate Free & VIP Pro (Weekly/Monthly/Yearly) plans
-- =============================================================================

INSERT INTO public.subscription_plans (id, name, price, currency, "interval", tier, features, translations, entitlements, is_active) VALUES
(
  'plan_free',
  'Free Member',
  0.00,
  'USD',
  'monthly',
  'free',
  '["10 daily ticket remixes", "Up to 25 legs per slip", "Split into up to 3 slips", "1 Screenshot OCR scan per day", "5-Bookmaker market translation", "Free daily AI predictions"]'::jsonb,
  '{"fr": {"name": "Membre Gratuit", "features": ["10 remix par jour", "Jusqu''à 25 sélections", "Division en 3 tickets", "1 scan OCR par jour"]}, "es": {"name": "Miembro Gratis", "features": ["10 remix diarios", "Hasta 25 selecciones", "División en 3 boletos", "1 escaneo OCR al día"]}, "pt": {"name": "Membro Gratuito", "features": ["10 remixes por dia", "Até 25 seleções", "Divisão em 3 bilhetes", "1 OCR por dia"]}}'::jsonb,
  '{"features": {"remix_studio": true, "screenshot_ocr": true, "predictions": true, "vip_lounge": false, "match_analytics": false, "affiliate_dashboard": false, "ad_free": false}, "limits": {"dailyRemixes": 10, "dailyOcr": 1, "maxLegs": 25, "maxSplits": 3}}'::jsonb,
  true
),
(
  'plan_vip_weekly',
  'VIP Pro Weekly',
  9.99,
  'USD',
  'weekly',
  'standard',
  '["Unlimited daily ticket remixes", "Unlimited legs per slip", "Unlimited Screenshot OCR scans", "5-Bookmaker market translation", "Full VIP Lounge & Banker of the Day", "Ad-free experience"]'::jsonb,
  '{"fr": {"name": "VIP Pro Hebdo", "features": ["Remix illimités", "Sélections illimitées", "OCR illimité", "Accès complet VIP Lounge"]}, "es": {"name": "VIP Pro Semanal", "features": ["Remix ilimitados", "Selecciones ilimitadas", "OCR ilimitado", "Acceso completo VIP Lounge"]}, "pt": {"name": "VIP Pro Semanal", "features": ["Remixes ilimitados", "Seleções ilimitadas", "OCR ilimitado", "Acesso total VIP Lounge"]}}'::jsonb,
  '{"features": {"remix_studio": true, "screenshot_ocr": true, "predictions": true, "vip_lounge": true, "match_analytics": true, "affiliate_dashboard": false, "ad_free": true}, "limits": {"dailyRemixes": null, "dailyOcr": null, "maxLegs": null, "maxSplits": 3}}'::jsonb,
  true
),
(
  'plan_vip_monthly',
  'VIP Pro Monthly',
  24.99,
  'USD',
  'monthly',
  'gold',
  '["Unlimited daily ticket remixes", "Unlimited legs & 3+ slip splits", "Unlimited Screenshot OCR scans", "80%+ High-Confidence VIP Picks", "Daily Banker of the Day", "Affiliate Partner Eligibility", "Ad-free experience"]'::jsonb,
  '{"fr": {"name": "VIP Pro Mensuel", "features": ["Remix illimités", "OCR illimité", "Pronostics VIP 80%+", "Banquier du jour", "Sans publicité"]}, "es": {"name": "VIP Pro Mensual", "features": ["Remix ilimitados", "OCR ilimitado", "Pronósticos VIP 80%+", "Banquero del día", "Sin anuncios"]}, "pt": {"name": "VIP Pro Mensal", "features": ["Remixes ilimitados", "OCR ilimitado", "Palpites VIP 80%+", "Banqueiro do dia", "Sem anúncios"]}}'::jsonb,
  '{"features": {"remix_studio": true, "screenshot_ocr": true, "predictions": true, "vip_lounge": true, "match_analytics": true, "affiliate_dashboard": true, "ad_free": true}, "limits": {"dailyRemixes": null, "dailyOcr": null, "maxLegs": null, "maxSplits": 3}}'::jsonb,
  true
),
(
  'plan_vip_yearly',
  'VIP Pro Annual',
  199.99,
  'USD',
  'yearly',
  'platinum',
  '["Best Value — Save 33% vs Monthly", "Unlimited Everything (Remix + OCR + VIP)", "Full Year VIP Lounge & Banker Access", "Priority Bookmaker Overlay & Share Links", "Ad-free experience"]'::jsonb,
  '{"fr": {"name": "VIP Pro Annuel", "features": ["Économisez 33%", "Tout illimité (Remix + OCR + VIP)", "Accès annuel VIP Lounge", "Sans publicité"]}, "es": {"name": "VIP Pro Anual", "features": ["Ahorra 33%", "Todo ilimitado (Remix + OCR + VIP)", "Acceso anual VIP Lounge", "Sin anuncios"]}, "pt": {"name": "VIP Pro Anual", "features": ["Economize 33%", "Tudo ilimitado (Remix + OCR + VIP)", "Acesso anual VIP Lounge", "Sem anúncios"]}}'::jsonb,
  '{"features": {"remix_studio": true, "screenshot_ocr": true, "predictions": true, "vip_lounge": true, "match_analytics": true, "affiliate_dashboard": false, "ad_free": true}, "limits": {"dailyRemixes": null, "dailyOcr": null, "maxLegs": null, "maxSplits": 3}}'::jsonb,
  true
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  price = EXCLUDED.price,
  currency = EXCLUDED.currency,
  "interval" = EXCLUDED."interval",
  tier = EXCLUDED.tier,
  features = EXCLUDED.features,
  translations = EXCLUDED.translations,
  entitlements = EXCLUDED.entitlements,
  is_active = EXCLUDED.is_active;
