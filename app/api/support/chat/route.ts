import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getCurrentUserProfile, getSystemSettings } from '@/lib/db';
import type { AILLMSettings } from '@/lib/types';
import {
  memoryConversations,
  memoryMessages,
  type SupportConversationRecord,
  type SupportMessageRecord,
} from '@/lib/visitor-analytics';

const GROUNDED_SYSTEM_PROMPT = `You are SabiRemixPro Live Support, the official grounded customer support assistant for SabiRemix PRO.

STRICT GROUNDING RULES — ONLY state facts below; never invent features, guaranteed wins, or fake bookmaker APIs:
1. Core Product: SabiRemix PRO is a multi-bookmaker bet-slip remix studio & football analytics platform supporting SportyBet, 1xBet, Bet9ja, BetKing, and MSport.
2. Remix Features (/remix):
   - Import slips via Booking Code lookup (SportyBet direct share-slip lookup; fallback to Paste Slip Text or Gemini Vision Screenshot OCR for any bookmaker), or import Today's AI Picks.
   - Split tickets into 2 or 3 slips (Balanced Odds, Alternating, Sequential), trim top/middle/bottom legs, random drop, cap max odds, drop low-odds legs, and translate market names (e.g., BTTS <-> GG).
   - Export: Mints native SportyBet codes when internal IDs are available; otherwise provides a SabiRemix Share Link (SRX-...), Copy Slip checklist, and Bookmaker Overlay Bridge.
3. Plans & Usage Caps (/pricing & /account/billing):
   - Guest Visitors: 3 remixes/day, max 12 legs, up to 2 splits, 0 OCR scans.
   - Free Members (signed in): 10 remixes/day, max 25 legs, up to 3 splits, 1 OCR scan/day, Free AI predictions.
   - Paid VIP Pro Plans (Weekly/Monthly/Yearly): Unlimited remixes, Unlimited legs, Unlimited Screenshot OCR, VIP Lounge & Banker of the Day, and ad-free experience.
   - Admins: Unlimited access.
4. Billing & Checkout: Payments are processed via the active gateway configured by Admin (Bachs Pay, Paystack, Stripe, or Manual Transfer). Users can manage plans or cancel anytime at /account/billing.
5. Responsible Gaming (/disclaimer): 18+ only. SabiRemix does not guarantee wins and is not a bookmaker; always verify live odds before placing bets.
6. Tone: Concise, helpful, direct, max 3-4 short sentences or bullet points. If the user asks for human help, refund review, or account-specific escalation, tell them an Admin agent can reply right here in this chat.`;

async function getOrCreateConversation(params: {
  sessionId: string;
  userId?: string | null;
  visitorEmail?: string | null;
  visitorName?: string | null;
  country: string;
  pagePath: string;
}): Promise<SupportConversationRecord> {
  try {
    const admin = createAdminClient();
    const { data: existing } = await admin
      .from('support_conversations')
      .select('*')
      .eq('session_id', params.sessionId)
      .neq('status', 'resolved')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing) return existing as SupportConversationRecord;

    const { data: created, error } = await admin
      .from('support_conversations')
      .insert({
        session_id: params.sessionId,
        user_id: params.userId || null,
        visitor_email: params.visitorEmail || null,
        visitor_name: params.visitorName || null,
        country: params.country,
        page_path: params.pagePath,
        status: 'ai_active',
      })
      .select('*')
      .single();

    if (!error && created) {
      memoryConversations.set(created.id, created as SupportConversationRecord);
      return created as SupportConversationRecord;
    }
  } catch {
    // fallback below
  }

  for (const conv of memoryConversations.values()) {
    if (conv.session_id === params.sessionId && conv.status !== 'resolved') {
      return conv;
    }
  }

  const now = new Date().toISOString();
  const fallback: SupportConversationRecord = {
    id: crypto.randomUUID(),
    session_id: params.sessionId,
    user_id: params.userId || null,
    visitor_email: params.visitorEmail || null,
    visitor_name: params.visitorName || null,
    country: params.country,
    page_path: params.pagePath,
    status: 'ai_active',
    last_message_at: now,
    created_at: now,
  };
  memoryConversations.set(fallback.id, fallback);
  return fallback;
}

async function listMessages(conversationId: string): Promise<SupportMessageRecord[]> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('support_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (!error && Array.isArray(data)) {
      return data as SupportMessageRecord[];
    }
  } catch {
    // fallback below
  }
  return memoryMessages.get(conversationId) || [];
}

async function saveMessage(
  conversationId: string,
  sender: 'user' | 'ai' | 'agent',
  content: string
): Promise<SupportMessageRecord> {
  const now = new Date().toISOString();
  const record: SupportMessageRecord = {
    id: crypto.randomUUID(),
    conversation_id: conversationId,
    sender,
    content,
    created_at: now,
  };

  const list = memoryMessages.get(conversationId) || [];
  list.push(record);
  memoryMessages.set(conversationId, list);

  const memConv = memoryConversations.get(conversationId);
  if (memConv) memConv.last_message_at = now;

  try {
    const admin = createAdminClient();
    await admin.from('support_messages').insert(record);
    await admin
      .from('support_conversations')
      .update({ last_message_at: now })
      .eq('id', conversationId);
  } catch {
    // memory store already updated
  }

  return record;
}

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('sessionId')?.trim();
  if (!sessionId) {
    return NextResponse.json({ conversation: null, messages: [] });
  }

  let conv: SupportConversationRecord | null = null;
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('support_conversations')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) conv = data as SupportConversationRecord;
  } catch {
    // fallback
  }

  if (!conv) {
    for (const c of memoryConversations.values()) {
      if (c.session_id === sessionId) {
        conv = c;
        break;
      }
    }
  }

  if (!conv) {
    return NextResponse.json({ conversation: null, messages: [] });
  }

  const messages = await listMessages(conv.id);
  return NextResponse.json({ conversation: conv, messages });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId = String(body?.sessionId || '').trim();
    const message = String(body?.message || '').trim();
    const pagePath = String(body?.pagePath || '/').slice(0, 200);

    if (!sessionId || !message) {
      return NextResponse.json({ error: 'Session ID and message are required.' }, { status: 400 });
    }

    const profile = await getCurrentUserProfile().catch(() => null);
    const country = req.headers.get('x-vercel-ip-country') || 'Unknown';

    const conv = await getOrCreateConversation({
      sessionId,
      userId: profile?.id || null,
      visitorEmail: profile?.email || body?.visitorEmail || null,
      visitorName: profile?.full_name || body?.visitorName || null,
      country,
      pagePath,
    });

    await saveMessage(conv.id, 'user', message.slice(0, 2000));

    if (conv.status === 'agent_active') {
      const messages = await listMessages(conv.id);
      return NextResponse.json({
        conversation: conv,
        messages,
        waitingForAgent: true,
      });
    }

    // Call Groq LLM configured in Admin -> AI & LLM Management
    const aiSettings = await getSystemSettings<AILLMSettings>('ai_llm_settings');
    const groqKey = aiSettings?.groq_api_key?.trim() || process.env.GROQ_API_KEY || '';
    const geminiKey = aiSettings?.gemini_api_key?.trim() || process.env.GEMINI_API_KEY || '';

    const rawModel = aiSettings?.model?.trim() || '';
    const isValidGroqModel =
      rawModel.length > 0 &&
      !rawModel.toLowerCase().includes('gemini') &&
      !['llama3-70b-8192', 'llama-3.1-70b-versatile', 'mixtral-8x7b-32768'].includes(rawModel);
    const groqModel = isValidGroqModel ? rawModel : 'llama-3.3-70b-versatile';

    const groundedFallback = (q: string): string => {
      const lower = q.toLowerCase();
      if (lower.includes('cap') || lower.includes('limit') || lower.includes('remix')) {
        return 'Daily remix limits depend on your tier: Guest Visitors get 3 remixes/day (up to 12 legs, 2 splits), Free Accounts get 10/day (up to 25 legs, 3 splits, 1 OCR/day), and VIP Pro / Admin plans get Unlimited remixes, legs, and OCR scans. Visit /pricing or /account/billing to upgrade.';
      }
      if (lower.includes('split') || lower.includes('sportybet') || lower.includes('bet9ja') || lower.includes('1xbet')) {
        return 'Go to /remix, select your source bookmaker (SportyBet, Bet9ja, 1xBet, BetKing, or MSport), enter a booking code or paste your slip text, then choose Split into 2 or 3 Slips and export to your target bookmaker.';
      }
      if (lower.includes('bachs') || lower.includes('pay') || lower.includes('billing') || lower.includes('checkout')) {
        return 'Go to /account/billing (or /pricing), choose Weekly, Monthly, or Yearly VIP Pro, and complete checkout via the active gateway (Bachs Pay, Paystack, Stripe, or Manual). Your VIP access activates automatically once confirmed.';
      }
      return 'I have logged your message for our live support team. Meanwhile, you can remix slips at /remix, check daily tips at /predictions, or manage VIP plans at /account/billing.';
    };

    const callGroq = async (modelName: string, recentHistory: Array<{ role: 'user' | 'assistant'; content: string }>) => {
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          temperature: 0.25,
          max_tokens: 450,
          messages: [
            { role: 'system', content: GROUNDED_SYSTEM_PROMPT },
            ...recentHistory,
          ],
        }),
        cache: 'no-store',
      });
      const groqJson = await groqRes.json().catch(() => ({}));
      if (!groqRes.ok) {
        console.error('Groq support error:', groqRes.status, groqJson?.error?.message || groqJson);
        return null;
      }
      return groqJson?.choices?.[0]?.message?.content?.trim() || null;
    };

    let replyText = '';
    const history = await listMessages(conv.id);
    const recentHistory = history.slice(-10).map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.content,
    }));

    if (groqKey) {
      try {
        replyText = (await callGroq(groqModel, recentHistory)) || '';
        if (!replyText && groqModel !== 'llama-3.3-70b-versatile') {
          replyText = (await callGroq('llama-3.3-70b-versatile', recentHistory)) || '';
        }
      } catch {
        replyText = '';
      }
    }

    if (!replyText && geminiKey) {
      try {
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: GROUNDED_SYSTEM_PROMPT }] },
              contents: recentHistory.map((m) => ({
                role: m.role === 'user' ? 'user' : 'model',
                parts: [{ text: m.content }],
              })),
            }),
            cache: 'no-store',
          }
        );
        const gJson = await gRes.json().catch(() => ({}));
        replyText = gJson?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
      } catch {
        replyText = '';
      }
    }

    if (!replyText) {
      replyText = groundedFallback(message);
    }

    await saveMessage(conv.id, 'ai', replyText);
    const messages = await listMessages(conv.id);

    return NextResponse.json({
      conversation: conv,
      messages,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Support chat failed.' },
      { status: 500 }
    );
  }
}
