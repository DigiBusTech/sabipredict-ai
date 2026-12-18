import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getCurrentUserProfile } from '@/lib/db';
import {
  memoryConversations,
  memoryMessages,
  type SupportConversationRecord,
  type SupportMessageRecord,
} from '@/lib/visitor-analytics';

export async function GET(req: NextRequest) {
  const profile = await getCurrentUserProfile();
  if (!profile || profile.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const conversationId = req.nextUrl.searchParams.get('conversationId');

  let conversations: SupportConversationRecord[] = [];
  let messages: SupportMessageRecord[] = [];

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('support_conversations')
      .select('*')
      .order('last_message_at', { ascending: false })
      .limit(100);

    if (!error && Array.isArray(data)) {
      conversations = data as SupportConversationRecord[];
    }

    if (conversationId) {
      const msgRes = await admin
        .from('support_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });
      if (!msgRes.error && Array.isArray(msgRes.data)) {
        messages = msgRes.data as SupportMessageRecord[];
      }
    }
  } catch {
    // fallback below
  }

  if (conversations.length === 0 && memoryConversations.size > 0) {
    conversations = Array.from(memoryConversations.values()).sort(
      (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
    );
  }
  if (conversationId && messages.length === 0) {
    messages = memoryMessages.get(conversationId) || [];
  }

  return NextResponse.json({ conversations, messages });
}

export async function POST(req: NextRequest) {
  const profile = await getCurrentUserProfile();
  if (!profile || profile.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const action = body?.action as 'reply' | 'set_status';
    const conversationId = String(body?.conversationId || '').trim();

    if (!conversationId) {
      return NextResponse.json({ error: 'Missing conversationId' }, { status: 400 });
    }

    const admin = createAdminClient();
    const now = new Date().toISOString();

    if (action === 'set_status') {
      const status = body?.status as SupportConversationRecord['status'];
      if (!['ai_active', 'agent_active', 'resolved'].includes(status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
      }

      const mem = memoryConversations.get(conversationId);
      if (mem) mem.status = status;

      await admin
        .from('support_conversations')
        .update({ status })
        .eq('id', conversationId);

      return NextResponse.json({ success: true, status });
    }

    if (action === 'reply') {
      const content = String(body?.content || '').trim();
      if (!content) {
        return NextResponse.json({ error: 'Reply message cannot be empty.' }, { status: 400 });
      }

      const msg: SupportMessageRecord = {
        id: crypto.randomUUID(),
        conversation_id: conversationId,
        sender: 'agent',
        content,
        created_at: now,
      };

      const memList = memoryMessages.get(conversationId) || [];
      memList.push(msg);
      memoryMessages.set(conversationId, memList);

      const memConv = memoryConversations.get(conversationId);
      if (memConv) {
        memConv.status = 'agent_active';
        memConv.last_message_at = now;
      }

      await admin.from('support_messages').insert(msg);
      await admin
        .from('support_conversations')
        .update({ status: 'agent_active', last_message_at: now })
        .eq('id', conversationId);

      return NextResponse.json({ success: true, message: msg });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Admin support action failed.' },
      { status: 500 }
    );
  }
}
