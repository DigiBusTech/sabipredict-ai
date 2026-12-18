import React from 'react';
import Script from 'next/script';
import type { AdSettings, UserProfile } from '@/lib/types';
import { getUserPlanEntitlements, hasActiveVipSubscription } from '@/lib/plan-entitlements';

export default function AdSenseScript({
  adSettings,
  userProfile,
}: {
  adSettings?: AdSettings | null;
  userProfile?: UserProfile | null;
}) {
  if (!adSettings?.adsense_enabled || !adSettings.adsense_client_id?.trim()) {
    return null;
  }

  const isVip =
    userProfile?.role === 'admin' ||
    hasActiveVipSubscription(userProfile);

  const adFree = getUserPlanEntitlements(userProfile).features.ad_free;
  if ((adSettings.hide_for_vip && isVip) || adFree) {
    return null;
  }

  const client = adSettings.adsense_client_id.trim();

  return (
    <Script
      id="google-adsense-script"
      async
      strategy="afterInteractive"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`}
      crossOrigin="anonymous"
    />
  );
}
