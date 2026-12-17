'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Scissors, ShieldCheck, Layers, ArrowRight } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/LanguageContext';
import { HomepageContent } from '@/lib/types';

export default function HeroSection({ content }: { content: HomepageContent }) {
  const { t, locale } = useTranslation();
  const localized = content.translations[locale] || content.translations.en || {};

  return (
    <section className="relative isolate overflow-hidden border-b border-[#1C2541] bg-[#0B132B] py-12 sm:py-16">
      {content.hero_image_url && <Image src={content.hero_image_url} alt={content.hero_image_alt[locale] || content.hero_image_alt.en || ''} fill priority sizes="100vw" className="-z-20 object-cover" />}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-[#0B132B]/95 via-[#0B132B]/75 to-[#0B132B]/35" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
            <Scissors className="h-3.5 w-3.5" />
            <span>{localized.eyebrow || 'SabiRemix • Multi-Bookmaker Slip Studio'}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight">
            {localized.headline || 'Remix Any Bet Slip.'}{' '}
            <span className="bg-linear-to-r from-emerald-400 to-[#48CAE4] bg-clip-text text-transparent">
              {localized.headline_highlight || 'Split, Trim & Play Smarter.'}
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl mx-auto">
            {localized.description ||
              'Import booking codes or paste slips from SportyBet, 1xBet, Bet9ja, BetKing, and MSport. Divide long tickets into 2 or 3 balanced slips, drop risky legs, cap odds, and export native checklists in seconds.'}
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/remix"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs sm:text-sm font-black text-[#0B132B] hover:bg-emerald-400 transition"
            >
              Open Ticket Remix Studio
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/predictions"
              className="inline-flex items-center gap-2 rounded-xl border border-[#3A506B] bg-[#1C2541] px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-200 hover:border-[#48CAE4] transition"
            >
              Today&apos;s AI Picks
            </Link>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-slate-300">
            <span className="flex items-center gap-1.5 rounded-xl bg-[#0B132B] px-3 py-1.5 border border-[#223156]">
              <Layers className="h-3.5 w-3.5 text-emerald-400" />
              <span>Split into 2 or 3 Slips</span>
            </span>
            <span className="flex items-center gap-1.5 rounded-xl bg-[#0B132B] px-3 py-1.5 border border-[#223156]">
              <Scissors className="h-3.5 w-3.5 text-[#48CAE4]" />
              <span>Drop Top / Middle / Bottom</span>
            </span>
            <span className="flex items-center gap-1.5 rounded-xl bg-[#0B132B] px-3 py-1.5 border border-[#223156]">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
              <span>5 Community Bookmakers</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
