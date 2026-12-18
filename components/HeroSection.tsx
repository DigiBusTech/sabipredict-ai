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
  'SportyBet Slips',
  'Bet9ja Tickets',
  '1xBet Accumulators',
  'BetKing & MSport Codes',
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
    const speed = isDeleting ? 36 : 62;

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
    <section className="relative isolate overflow-hidden border-b border-slate-200 bg-white py-14 sm:py-20">
      <BouncingParticlesBg />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-linear-to-b from-emerald-50/70 via-slate-50/40 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10 space-y-12">
        {/* Hero Header */}
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            <span>{localized.eyebrow || 'SportyBet • 1xBet • Bet9ja • BetKing • MSport'}</span>
          </div>

          <h1
            aria-label="Turn 20-Leg SportyBet, Bet9ja, 1xBet, BetKing & MSport Slips Into Clean, Winnable Tickets."
            className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.025em] text-slate-900 leading-[1.1]"
          >
            {localized.headline || 'Turn Risky 20-Leg'}{' '}
            <span className="inline-block text-emerald-600" aria-hidden="true">
              {typedText}
              <span className="ml-0.5 inline-block h-[0.9em] w-[3px] align-middle bg-emerald-600 animate-blink-cursor" />
            </span>
            <br />
            <span className="text-slate-900">
              {localized.headline_highlight || 'Into Clean, Winnable Tickets.'}
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
            {localized.description ||
              'Paste any booking code, slip text, or screenshot. Split long accumulators into 2 or 3 balanced tickets, drop risky legs in one click, and export across Nigeria’s top bookmakers.'}
          </p>

          {/* Primary CTAs */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#workbench"
              className="group inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition-all duration-150 active:scale-[0.96]"
            >
              <span>Start Remixing Free</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </a>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-800 shadow-2xs hover:border-slate-300 hover:bg-slate-50 transition-all duration-150 active:scale-[0.96]"
            >
              <Crown className="h-4 w-4 text-amber-500" />
              <span>View VIP &amp; Unlimited Plans</span>
            </Link>
          </div>

          {/* Trust Signals */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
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

        {/* Webflow UI-Kit Style Enterprise Bento Workflow Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-5xl mx-auto">
          <div className="group rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-xs p-5 shadow-2xs hover:border-emerald-300 hover:shadow-md transition-all duration-200">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-xs font-bold">
                01
              </span>
              <Scissors className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 group-hover:-rotate-12 transition-transform duration-200" />
            </div>
            <h2 className="mt-4 text-sm font-bold text-slate-900">Load Any Bet Slip</h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Enter a SportyBet code, paste Telegram/WhatsApp picks, or scan a slip screenshot with OCR.
            </p>
          </div>

          <div className="group rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-xs p-5 shadow-2xs hover:border-sky-300 hover:shadow-md transition-all duration-200">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 border border-sky-200 text-sky-700 font-mono text-xs font-bold">
                02
              </span>
              <Layers className="h-4 w-4 text-slate-400 group-hover:text-sky-600 group-hover:scale-110 transition-transform duration-200" />
            </div>
            <h2 className="mt-4 text-sm font-bold text-slate-900">Split &amp; Trim Risk</h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Divide into 2–3 balanced tickets, remove top/middle/bottom legs, or cap high-risk odds.
            </p>
          </div>

          <div className="group rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-xs p-5 shadow-2xs hover:border-amber-300 hover:shadow-md transition-all duration-200">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-700 font-mono text-xs font-bold">
                03
              </span>
              <ShieldCheck className="h-4 w-4 text-slate-400 group-hover:text-amber-600 group-hover:scale-110 transition-transform duration-200" />
            </div>
            <h2 className="mt-4 text-sm font-bold text-slate-900">Export &amp; Play Live</h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Mint SportyBet codes when available, copy translated slips, or use our Bookmaker Overlay.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
