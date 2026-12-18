-- =============================================================================
-- SABIREMIX PRO: VISITOR ANALYTICS & GROUNDED LIVE SUPPORT CHAT TABLES
-- Run in Supabase SQL Editor
-- =============================================================================

-- 1. Visitor Events Table
CREATE TABLE IF NOT EXISTS public.visitor_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  path TEXT NOT NULL,
  referrer TEXT,
  traffic_source TEXT NOT NULL DEFAULT 'Direct',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  ip_address TEXT,
  country TEXT NOT NULL DEFAULT 'Unknown',
  region TEXT,
  city TEXT,
  device_type TEXT NOT NULL DEFAULT 'Desktop',
  browser TEXT NOT NULL DEFAULT 'Other',
  os TEXT NOT NULL DEFAULT 'Other',
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_visitor_events_created_at ON public.visitor_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visitor_events_source ON public.visitor_events (traffic_source);
CREATE INDEX IF NOT EXISTS idx_visitor_events_country ON public.visitor_events (country);

ALTER TABLE public.visitor_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert visitor events" ON public.visitor_events;
CREATE POLICY "Public can insert visitor events"
  ON public.visitor_events FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can read visitor events" ON public.visitor_events;
CREATE POLICY "Admins can read visitor events"
  ON public.visitor_events FOR SELECT
  USING (public.is_admin());

GRANT INSERT ON TABLE public.visitor_events TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.visitor_events TO authenticated, service_role;

-- 2. Support Conversations Table
CREATE TABLE IF NOT EXISTS public.support_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  visitor_email TEXT,
  visitor_name TEXT,
  country TEXT DEFAULT 'Unknown',
  page_path TEXT DEFAULT '/',
  status TEXT NOT NULL DEFAULT 'ai_active' CHECK (status IN ('ai_active', 'agent_active', 'resolved')),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_conversations_last_msg ON public.support_conversations (last_message_at DESC);

ALTER TABLE public.support_conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert support conversations" ON public.support_conversations;
CREATE POLICY "Public can insert support conversations"
  ON public.support_conversations FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public can read own session support conversations" ON public.support_conversations;
CREATE POLICY "Public can read own session support conversations"
  ON public.support_conversations FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins manage all support conversations" ON public.support_conversations;
CREATE POLICY "Admins manage all support conversations"
  ON public.support_conversations FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT, INSERT, UPDATE ON TABLE public.support_conversations TO anon, authenticated, service_role;

-- 3. Support Messages Table
CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.support_conversations(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('user', 'ai', 'agent')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_messages_conv ON public.support_messages (conversation_id, created_at ASC);

ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert support messages" ON public.support_messages;
CREATE POLICY "Public can insert support messages"
  ON public.support_messages FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public can read support messages" ON public.support_messages;
CREATE POLICY "Public can read support messages"
  ON public.support_messages FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins manage all support messages" ON public.support_messages;
CREATE POLICY "Admins manage all support messages"
  ON public.support_messages FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.support_messages TO anon, authenticated, service_role;
