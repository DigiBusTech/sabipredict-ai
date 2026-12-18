import React from 'react';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Disclaimer & Responsible Gaming | SabiRemix',
  description:
    'Important legal, financial risk, live odds verification, and advertising disclosures for SabiRemix.',
};

export default function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#48CAE4] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <div className="rounded-2xl border border-[#1C2541] bg-[#111C38]/90 p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 border-b border-[#1C2541] pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Disclaimer &amp; Responsible Gaming
            </h1>
            <p className="text-xs text-slate-400">Last updated: December 2026 • SabiRemix</p>
          </div>
        </div>

        <div className="space-y-5 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">1. Statistical &amp; Slip-Editing Tool Only</h2>
            <p>
              SabiRemix is an independent sports analytics and bet-slip formatting tool. We do not accept
              wagers, hold user funds, or operate as a licensed bookmaker or gambling operator.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">2. No Guaranteed Outcomes</h2>
            <p>
              All AI predictions, probability estimates, and remixed slip combinations are provided strictly
              for informational and entertainment purposes. Sports outcomes are inherently uncertain and past
              accuracy does not guarantee future results. Never stake money you cannot afford to lose.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">3. Live Odds &amp; Market Verification</h2>
            <p>
              Bookmaker odds, market availability, and kickoff times change rapidly. Always verify the final
              selections, translated market names, and live odds directly on SportyBet, 1xBet, Bet9ja,
              BetKing, or MSport before placing any bet.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">4. Bookmaker Independence</h2>
            <p>
              SportyBet, 1xBet, Bet9ja, BetKing, and MSport are trademarks of their respective owners.
              SabiRemix is not officially affiliated with, endorsed by, or partnered with these sportsbooks
              unless explicitly stated.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">5. Adverts &amp; Affiliate Disclosure</h2>
            <p>
              SabiRemix may display third-party advertisements (including Google AdSense) and sponsored
              promotions to support free tier usage. Paid VIP Pro members may enjoy reduced or ad-free
              experiences as configured.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-white">6. Age Restriction (18+)</h2>
            <p>
              You must be at least 18 years old (or the legal gambling age in your jurisdiction) to use
              SabiRemix. Please gamble responsibly and seek help if gambling stops being fun.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
