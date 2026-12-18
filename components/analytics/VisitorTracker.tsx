'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function getOrCreateSessionId(): string {
  try {
    const existing = localStorage.getItem('srx_visitor_sid');
    if (existing) return existing;
    const sid = `v_${crypto.randomUUID()}`;
    localStorage.setItem('srx_visitor_sid', sid);
    return sid;
  } catch {
    return `v_${Date.now()}`;
  }
}

export default function VisitorTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;

    const sessionId = getOrCreateSessionId();
    const payload = {
      path: pathname,
      referrer: typeof document !== 'undefined' ? document.referrer || null : null,
      sessionId,
      utmSource: searchParams?.get('utm_source') || null,
      utmMedium: searchParams?.get('utm_medium') || null,
      utmCampaign: searchParams?.get('utm_campaign') || null,
    };

    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  }, [pathname, searchParams]);

  return null;
}
