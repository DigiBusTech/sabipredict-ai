'use client';

import React, { useEffect } from 'react';
import type { AdSettings, UserProfile } from '@/lib/types';
import { getUserPlanEntitlements, hasActiveVipSubscription } from '@/lib/plan-entitlements';

type SlotKey =
  | 'home_top'
  | 'home_bottom'
  | 'remix_bottom'
  | 'predictions_feed'
  | 'footer_banner';

export default function AdSlotBanner({
  slotKey,
  adSettings,
  userProfile,
  className = '',
}: {
  slotKey: SlotKey;
  adSettings?: AdSettings | null;
  userProfile?: UserProfile | null;
  className?: string;
}) {
  const isVip =
    userProfile?.role === 'admin' ||
    hasActiveVipSubscription(userProfile);

  const adFree = getUserPlanEntitlements(userProfile).features.ad_free;
  const hideForVip = Boolean((adSettings?.hide_for_vip && isVip) || adFree);
  const slotId = adSettings?.slots?.[slotKey]?.trim();
  const hasAdSense = Boolean(adSettings?.adsense_enabled && adSettings.adsense_client_id?.trim() && slotId);
  const hasCustomBanner = Boolean(
    slotKey === 'footer_banner' &&
      adSettings?.custom_banner_title?.trim() &&
      adSettings?.custom_banner_url?.trim()
  );

  useEffect(() => {
    if (!hasAdSense || hideForVip) return;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // ignore adblock or duplicate push
    }
  }, [hasAdSense, hideForVip, slotId]);

  if (hideForVip || (!hasAdSense && !hasCustomBanner)) {
    return null;
  }

  return (
    <aside
      aria-label="Sponsored Advertisement"
      className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}
    >
      {hasAdSense ? (
        <div className="overflow-hidden rounded-xl border border-[#1C2541] bg-[#0D172F]/60 p-2 text-center">
          <div className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-1">
            Advertisement
          </div>
          <ins
            className="adsbygoogle block"
            style={{ display: 'block' }}
            data-ad-client={adSettings!.adsense_client_id.trim()}
            data-ad-slot={slotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      ) : hasCustomBanner ? (
        <a
          href={adSettings!.custom_banner_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#223156] bg-[#111C38]/90 px-4 py-3 hover:border-[#48CAE4] transition"
        >
          <div>
            <span className="text-[9px] font-black uppercase tracking-wider text-amber-400">
              Sponsored Partner
            </span>
            <p className="text-xs sm:text-sm font-bold text-white">
              {adSettings!.custom_banner_title}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#48CAE4] px-3.5 py-1.5 text-xs font-black text-[#0B132B]">
            {adSettings!.custom_banner_cta || 'Learn More'}
          </span>
        </a>
      ) : null}
    </aside>
  );
}
