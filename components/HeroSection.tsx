'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Scissors, ShieldCheck, Layers, ArrowRight, Crown, CheckCircle2 } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/LanguageContext';
import { HomepageContent } from '@/lib/types';

export default function HeroSection({ content }: { content: HomepageContent }) {
  const { locale } = useTranslation();
  const localized = content.translations[locale] || content.translations.en || {};

  return (
    <section className="relative isolate overflow-hidden border-b border-[#1D293D] bg-[#070B12] py-10 sm:py-16">
      {content.hero_image_url && (
        <Image
          src={content.hero_image_url}
          alt={content.hero_image_alt[locale] || content.hero_image_alt.en || 'SabiRemix bet slip studio'}
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover opacity-30"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-b from-[#070B12]/90 via-[#070B12]/95 to-[#070B12]"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10 space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-300">
            <Scissors className="h-3.5 w-3.5" />
            <span>{localized.eyebrow || 'SportyBet • 1xBet • Bet9ja • BetKing • MSport'}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.08]">
            {localized.headline || 'Turn Risky 20-Leg Slips Into'}{' '}
            <span className="bg-linear-to-r from-emerald-400 via-emerald-300 to-amber-400 bg-clip-text text-transparent">
              {localized.headline_highlight || 'Clean, Winnable Tickets.'}
            </span>
          </h1>

          <p className="text-xs sm:text-base text-slate-300 leading-relaxed max-w-2xl mx-auto">
            {localized.description ||
              'Paste any booking code, slip text, or screenshot. Split long accumulators into 2 or 3 balanced tickets, drop risky legs in one click, and play across Nigeria’s top bookmakers.'}
          </p>

          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#workbench"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-xs sm:text-sm font-black text-[#0B132B] hover:bg-emerald-400 transition shadow-lg shadow-emerald-500/15"
            >
              Start Remixing Free
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-5 py-3 text-xs sm:text-sm font-bold text-amber-300 hover:bg-amber-500/20 transition"
            >
              <Crown className="h-4 w-4" />
              View VIP &amp; Unlimited Plans
            </Link>
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-medium text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              3 Free Guest Remixes Daily
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              10/day Free With Account
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-amber-400" />
              Unlimited + VIP Picks on Pro
            </span>
          </div>
        </div>

        {/* Simple 3-Step Value Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-5xl mx-auto">
          <div className="rounded-2xl border border-[#1C2541] bg-[#111C38]/70 p-4 flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 font-mono text-xs font-black">
              01
            </div>
            <div>
              <h2 className="text-xs font-bold text-white">Load Any Slip</h2>
              <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                Enter a SportyBet code, paste Telegram/WhatsApp picks, or scan a slip screenshot.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#1C2541] bg-[#111C38]/70 p-4 flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#48CAE4]/15 text-[#48CAE4] font-mono text-xs font-black">
              02
            </div>
            <div>
              <h2 className="text-xs font-bold text-white">Split &amp; Trim Risk</h2>
              <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                Divide into 2–3 balanced tickets, remove top/middle/bottom legs, or cap high odds.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#1C2541] bg-[#111C38]/70 p-4 flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400 font-mono text-xs font-black">
              03
            </div>
            <div>
              <h2 className="text-xs font-bold text-white">Export &amp; Play</h2>
              <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                Mint SportyBet codes when available, copy translated slips, or use our Bookmaker Overlay.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
