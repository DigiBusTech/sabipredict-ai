-- SabiRemix: Shareable Remixed Tickets Table
-- Run this in your Supabase SQL Editor to enable persistent SRX-XXXXX share links.

CREATE TABLE IF NOT EXISTS public.remixed_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sabiremix_code TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  target_bookmaker TEXT NOT NULL,
  combined_odds NUMERIC(10, 2) NOT NULL,
  estimated_payout NUMERIC(12, 2) NOT NULL DEFAULT 0,
  stake NUMERIC(12, 2) NOT NULL DEFAULT 1000,
  legs JSONB NOT NULL DEFAULT '[]'::jsonb,
  share_text TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_remixed_tickets_code
  ON public.remixed_tickets (sabiremix_code);

ALTER TABLE public.remixed_tickets ENABLE ROW LEVEL SECURITY;

-- Anyone with the share code can view a remixed ticket
DROP POLICY IF EXISTS "Public can read remixed tickets" ON public.remixed_tickets;
CREATE POLICY "Public can read remixed tickets"
  ON public.remixed_tickets
  FOR SELECT
  USING (true);

-- Anyone can create a shareable remixed ticket
DROP POLICY IF EXISTS "Public can insert remixed tickets" ON public.remixed_tickets;
CREATE POLICY "Public can insert remixed tickets"
  ON public.remixed_tickets
  FOR INSERT
  WITH CHECK (true);
