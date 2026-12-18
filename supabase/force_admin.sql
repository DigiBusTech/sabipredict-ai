-- Force-sync Admin status in both auth.users metadata and public.profiles
-- Run this in your Supabase SQL Editor

DO $$
DECLARE
  target_email TEXT := 'rnsmkp@gmail.com';
  uid UUID;
BEGIN
  SELECT id INTO uid
  FROM auth.users
  WHERE LOWER(email) = LOWER(target_email)
  LIMIT 1;

  IF uid IS NULL THEN
    RAISE EXCEPTION 'No auth.users account found for %', target_email;
  END IF;

  -- 1. Set admin role in auth.users metadata so JWT & fallback always recognize admin
  UPDATE auth.users
  SET
    raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb,
    raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
  WHERE id = uid;

  -- 2. Remove any duplicate/stale profile rows for this email with a wrong id
  DELETE FROM public.profiles
  WHERE LOWER(email) = LOWER(target_email) AND id <> uid;

  -- 3. Upsert the exact profile row matching auth.users.id as active VIP Admin
  INSERT INTO public.profiles (
    id, email, full_name, role, subscription_status, subscription_tier, updated_at
  )
  VALUES (
    uid,
    target_email,
    'Mr Ekpe',
    'admin',
    'active',
    'vip',
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    role = 'admin',
    subscription_status = 'active',
    subscription_tier = 'vip',
    updated_at = NOW();
END $$;
