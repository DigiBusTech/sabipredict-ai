'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Send, Bot, UserCheck, CheckCircle2, RefreshCw } from 'lucide-react';
import type { SupportConversationRecord, SupportMessageRecord } from '@/lib/visitor-analytics';

export default function SupportChatTab() {
  const [conversations, setConversations] = useState<SupportConversationRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportMessageRecord[]>([]);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadSupport = useCallback(async (targetId?: string | null) => {
    setLoading(true);
    try {
      const qs = targetId ? `?conversationId=${encodeURIComponent(targetId)}` : '';
      const res = await fetch(`/api/admin/support${qs}`);
      if (res.ok) {
        const data = await res.json();
        const convs: SupportConversationRecord[] = data.conversations || [];
        setConversations(convs);
        if (!targetId && convs.length > 0) {
          setSelectedId(convs[0].id);
        }
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSupport(selectedId);
  }, [loadSupport, selectedId]);

  const selectedConv = conversations.find((c) => c.id === selectedId) || null;

  async function sendAgentReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !replyText.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch('/api/admin/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reply',
          conversationId: selectedId,
          content: replyText.trim(),
        }),
      });
      if (res.ok) {
        setReplyText('');
        await loadSupport(selectedId);
      }
    } finally {
      setSending(false);
    }
  }

  async function updateStatus(status: SupportConversationRecord['status']) {
    if (!selectedId) return;
    await fetch('/api/admin/support', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'set_status',
        conversationId: selectedId,
        status,
      }),
    });
    await loadSupport(selectedId);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1D293D] bg-[#0E1522] p-5">
        <div>
          <h2 className="text-base font-black text-white">
            SabiRemixPro Live Support &amp; Agent Chat Manager
          </h2>
          <p className="text-xs text-slate-400">
            Monitor grounded Groq AI conversations, take over live as a human agent, or mark tickets resolved.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadSupport(selectedId)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1D293D] bg-[#070B12] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-96">
        {/* Conversations List */}
        <div className="lg:col-span-4 rounded-xl border border-[#1D293D] bg-[#0E1522] p-3 space-y-2 max-h-[600px] overflow-y-auto custom-scrollbar">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No support chats yet. Visitor chats from the bottom-right widget appear here.
            </div>
          ) : (
            conversations.map((c) => {
              const active = c.id === selectedId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left rounded-xl border p-3 space-y-1 transition cursor-pointer ${
                    active
                      ? 'border-emerald-500/50 bg-[#070B12]'
                      : 'border-[#1D293D] bg-[#070B12]/50 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">
                      {c.visitor_name || c.visitor_email || c.session_id.slice(0, 14)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
                        c.status === 'agent_active'
                          ? 'bg-amber-500/20 text-amber-300'
                          : c.status === 'resolved'
                          ? 'bg-slate-800 text-slate-400'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {c.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center justify-between">
                    <span>
                      {c.country || 'Unknown'} • {c.page_path || '/'}
                    </span>
                    <span className="font-mono text-[10px]">
                      {new Date(c.last_message_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Transcript & Agent Reply */}
        <div className="lg:col-span-8 rounded-xl border border-[#1D293D] bg-[#0E1522] flex flex-col max-h-[600px]">
          {selectedConv ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1D293D] p-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-emerald-400" />
                  <span className="text-xs font-bold text-white">
                    {selectedConv.visitor_email || selectedConv.session_id}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateStatus('ai_active')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#1D293D] bg-[#070B12] px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:border-emerald-400 cursor-pointer"
                  >
                    <Bot className="h-3.5 w-3.5" />
                    AI Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus('agent_active')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#1D293D] bg-[#070B12] px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:border-amber-400 cursor-pointer"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Agent Takeover
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus('resolved')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#1D293D] bg-[#070B12] px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:text-white cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Resolve
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs custom-scrollbar">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.sender === 'user' ? 'items-start' : 'items-end'
                    }`}
                  >
                    <span className="mb-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      {m.sender === 'user'
                        ? 'Visitor'
                        : m.sender === 'agent'
                        ? 'Live Agent (You)'
                        : 'Groq AI'}
                    </span>
                    <div
                      className={`max-w-[80%] rounded-xl px-3.5 py-2 whitespace-pre-wrap leading-relaxed ${
                        m.sender === 'user'
                          ? 'border border-[#1D293D] bg-[#070B12] text-slate-200'
                          : m.sender === 'agent'
                          ? 'bg-amber-500/15 border border-amber-500/40 text-amber-100'
                          : 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-100'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={sendAgentReply}
                className="flex items-center gap-2 border-t border-[#1D293D] p-3"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type a live agent reply (auto-switches chat to Agent Takeover)..."
                  className="flex-1 rounded-lg border border-[#1D293D] bg-[#070B12] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-black text-[#070B12] hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Reply</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-xs text-slate-500">
              Select a conversation on the left to view messages or reply live.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
