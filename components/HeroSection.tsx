'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Scissors,
  Layers,
  ArrowRight,
  Crown,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n/LanguageContext';
import { HomepageContent } from '@/lib/types';
import BouncingParticlesBg from '@/components/ui/BouncingParticlesBg';

const TYPED_PHRASES = [
  'Cut One-Game Losses.',
  'Filter Risky Odds.',
  'Play on Any Bookie.',
  'Win More Consistently.',
];

export default function HeroSection({ content }: { content: HomepageContent }) {
  const { locale } = useTranslation();
  const localized = content.translations[locale] || content.translations.en || {};

  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charCount, setCharCount] = useState(TYPED_PHRASES[0].length);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const current = TYPED_PHRASES[phraseIdx];
    const speed = isDeleting ? 34 : 58;

    const timer = setTimeout(() => {
      if (!isDeleting && charCount < current.length) {
        setCharCount((c) => c + 1);
      } else if (!isDeleting && charCount === current.length) {
        setTimeout(() => setIsDeleting(true), 1400);
      } else if (isDeleting && charCount > 0) {
        setCharCount((c) => c - 1);
      } else {
        setIsDeleting(false);
        setPhraseIdx((i) => (i + 1) % TYPED_PHRASES.length);
      }
    }, speed);

    return () => clearTimeout(timer);
  }, [charCount, isDeleting, phraseIdx]);

  const typedText = TYPED_PHRASES[phraseIdx].slice(0, charCount);

  return (
    <section className="relative isolate overflow-hidden border-b border-slate-200 bg-[#F8FAFC] py-14 sm:py-20">
      {/* Vivid Soft Mesh Backdrop for Frosted Glass */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-112 w-240 -translate-x-1/2 rounded-full bg-linear-to-tr from-emerald-200/45 via-sky-200/35 to-amber-200/35 blur-3xl"
      />
      <BouncingParticlesBg />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-5">
          <div className="glass-surface inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold text-emerald-800">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              {localized.eyebrow ||
                "Africa's Smart Slip Studio • SportyBet • Bet9ja • 1xBet • BetKing • MSport"}
            </span>
          </div>

          <h1
            aria-label="Split Big Tickets. Cut One-Game Losses."
            className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.025em] text-slate-900 leading-[1.1]"
          >
            {localized.headline || 'Split Big Tickets.'}
            <br />
            <span className="inline-block text-emerald-600" aria-hidden="true">
              {typedText}
              <span className="ml-0.5 inline-block h-[0.88em] w-[3px] align-middle bg-emerald-600 animate-blink-cursor" />
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl mx-auto font-medium">
            {localized.description ||
              'Paste any booking code, slip text, or screenshot. Divide long slips into 2 or 3 safer tickets, drop risky games in one tap, and play smarter.'}
          </p>

          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#workbench"
              className="group inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition-all duration-150 active:scale-[0.96]"
            >
              <span>Remix a Slip Free</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </a>
            <Link
              href="/pricing"
              className="glass-surface inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-slate-800 hover:text-slate-950 active:scale-[0.96]"
            >
              <Crown className="h-4 w-4 text-amber-500" />
              <span>Unlock VIP Plans</span>
            </Link>
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              3 Free Guest Remixes Daily
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              10/day Free With Account
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-amber-500" />
              Unlimited + VIP Picks on Pro
            </span>
          </div>
        </div>

        {/* Frosted Glass Bento Workflow Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-5xl mx-auto">
          <div className="glass-surface group rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-xs font-bold">
                01
              </span>
              <Scissors className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 group-hover:-rotate-12 transition-transform duration-200" />
            </div>
            <h2 className="mt-4 text-sm font-bold text-slate-900">Load Any Booking Code</h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Enter a SportyBet code, paste Telegram/WhatsApp slips, or scan a slip screenshot.
            </p>
          </div>

          <div className="glass-surface group rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 border border-sky-200 text-sky-700 font-mono text-xs font-bold">
                02
              </span>
              <Layers className="h-4 w-4 text-slate-400 group-hover:text-sky-600 group-hover:scale-110 transition-transform duration-200" />
            </div>
            <h2 className="mt-4 text-sm font-bold text-slate-900">Split &amp; Drop Risky Legs</h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Divide into 2–3 balanced tickets, trim top/middle/bottom games, or cap high odds.
            </p>
          </div>

          <div className="glass-surface group rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-700 font-mono text-xs font-bold">
                03
              </span>
              <ShieldCheck className="h-4 w-4 text-slate-400 group-hover:text-amber-600 group-hover:scale-110 transition-transform duration-200" />
            </div>
            <h2 className="mt-4 text-sm font-bold text-slate-900">Play on Your Bookmaker</h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Mint SportyBet codes when supported, copy translated slips, or use our Bookmaker Overlay.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
