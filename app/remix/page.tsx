import React from 'react';
import RemixWorkbench from '@/components/remix/RemixWorkbench';
import AdSlotBanner from '@/components/ads/AdSlotBanner';
import { getCurrentUserProfile, getSystemSettings } from '@/lib/db';
import type { AdSettings } from '@/lib/types';

export const metadata = {
  title: 'Ticket Remix Studio | SabiRemix',
  description:
    'Split, trim, filter odds, and translate booking codes across SportyBet, 1xBet, Bet9ja, BetKing, and MSport.',
};

export default async function RemixPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const params = await searchParams;
  const initialSharedCode = typeof params?.code === 'string' ? params.code : undefined;
  const [profile, adSettings] = await Promise.all([
    getCurrentUserProfile(),
    getSystemSettings<AdSettings>('ad_settings'),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="max-w-3xl space-y-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          SabiRemix Engine • Multi-Bookmaker Slip Studio
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
          Split, Trim &amp; Translate Any Bet Slip
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Load a booking code, paste copied games, or upload a slip screenshot—slice long accumulators
          into 2 or 3 balanced tickets, drop risky legs, and export native checklists for SportyBet,
          1xBet, Bet9ja, BetKing, and MSport.
        </p>
      </div>

      <RemixWorkbench initialSharedCode={initialSharedCode} />
      <AdSlotBanner slotKey="remix_bottom" adSettings={adSettings} userProfile={profile} />
    </div>
  );
}
