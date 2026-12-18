'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageSquare, X, Send, Bot, UserCheck, Loader2 } from 'lucide-react';
import type { SupportMessageRecord } from '@/lib/visitor-analytics';

const QUICK_PROMPTS = [
  'How do I split a SportyBet slip?',
  'Why is my daily remix limit capped?',
  'How does Bachs checkout work?',
];

function getSupportSessionId(): string {
  try {
    const existing = localStorage.getItem('srx_support_sid');
    if (existing) return existing;
    const sid = `sup_${crypto.randomUUID()}`;
    localStorage.setItem('srx_support_sid', sid);
    return sid;
  } catch {
    return `sup_${Date.now()}`;
  }
}

export default function LiveSupportWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<'ai_active' | 'agent_active' | 'resolved'>('ai_active');
  const [messages, setMessages] = useState<SupportMessageRecord[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isHidden = Boolean(pathname?.startsWith('/admin'));

  useEffect(() => {
    if (!open || isHidden) return;
    const sid = getSupportSessionId();

    const load = () => {
      fetch(`/api/support/chat?sessionId=${encodeURIComponent(sid)}`)
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d?.messages)) setMessages(d.messages);
          if (d?.conversation?.status) setStatus(d.conversation.status);
        })
        .catch(() => {});
    };

    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, [open, isHidden]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  if (isHidden) return null;

  async function sendMessage(textToSend?: string) {
    const text = (textToSend ?? input).trim();
    if (!text || sending) return;
    setSending(true);
    if (!textToSend) setInput('');

    const sid = getSupportSessionId();
    const optimistic: SupportMessageRecord = {
      id: `tmp-${Date.now()}`,
      conversation_id: 'tmp',
      sender: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const res = await fetch('/api/support/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sid,
          message: text,
          pagePath: pathname || '/',
        }),
      });
      const data = await res.json();
      if (Array.isArray(data?.messages)) {
        setMessages(data.messages);
      }
      if (data?.conversation?.status) {
        setStatus(data.conversation.status);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {/* Floating Support Trigger */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open SabiRemixPro Live Support"
          className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-[#0E1522] px-4 py-2.5 text-xs font-bold text-white shadow-xl hover:border-emerald-400 transition-all duration-150 active:scale-[0.96] cursor-pointer"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <MessageSquare strokeWidth={1.75} className="h-4 w-4 text-emerald-400" />
          <span className="hidden sm:inline">Live Support</span>
        </button>
      )}

      {/* Support Chat Drawer */}
      {open && (
        <div className="fixed bottom-20 right-4 left-4 sm:left-auto sm:w-96 md:bottom-6 md:right-6 z-50 flex flex-col overflow-hidden rounded-2xl border border-[#1D293D] bg-[#0E1522] shadow-2xl max-h-[75vh]">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#1D293D] bg-[#070B12] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                {status === 'agent_active' ? (
                  <UserCheck strokeWidth={1.75} className="h-4 w-4" />
                ) : (
                  <Bot strokeWidth={1.75} className="h-4 w-4" />
                )}
              </div>
              <div>
                <h3 className="text-xs font-black text-white">SabiRemixPro Support</h3>
                <p className="text-[10px] text-emerald-400 font-semibold">
                  {status === 'agent_active'
                    ? 'Live Agent Connected'
                    : 'Grounded Groq AI • Live Handoff'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-[#1D293D] hover:text-white transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 text-xs custom-scrollbar min-h-60"
          >
            {messages.length === 0 ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#1D293D] bg-[#070B12] p-3 text-slate-300 leading-relaxed">
                  Hi! Ask anything about splitting slips, SportyBet/Bet9ja/1xBet/BetKing/MSport
                  exports, VIP Pro plans, or Bachs billing.
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Quick Questions
                  </p>
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="block w-full text-left rounded-lg border border-[#1D293D] bg-[#070B12]/70 px-3 py-2 text-[11px] font-medium text-slate-200 hover:border-emerald-500/40 hover:text-white transition cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const isUser = m.sender === 'user';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    {!isUser && (
                      <span className="mb-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        {m.sender === 'agent' ? 'Live Support Agent' : 'SabiRemixPro AI'}
                      </span>
                    )}
                    <div
                      className={`max-w-[85%] rounded-xl px-3.5 py-2 leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-emerald-500 text-[#070B12] font-semibold'
                          : m.sender === 'agent'
                          ? 'border border-amber-500/40 bg-amber-500/10 text-amber-100'
                          : 'border border-[#1D293D] bg-[#070B12] text-slate-200'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                );
              })
            )}
            {sending && (
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                <span>Thinking...</span>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-[#1D293D] bg-[#070B12] p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask SabiRemixPro Support..."
              className="flex-1 rounded-lg border border-[#1D293D] bg-[#0E1522] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-[#070B12] hover:bg-emerald-400 disabled:opacity-40 transition active:scale-[0.96] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
