import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getCurrentUserProfile } from '@/lib/db';
import {
  classifyTrafficSource,
  memoryVisitorEvents,
  parseUserAgent,
  type VisitorEventRecord,
} from '@/lib/visitor-analytics';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const path = typeof body?.path === 'string' ? body.path.slice(0, 300) : '/';
    const referrer = typeof body?.referrer === 'string' ? body.referrer.slice(0, 500) : null;
    const sessionId =
      typeof body?.sessionId === 'string' && body.sessionId.trim()
        ? body.sessionId.trim().slice(0, 120)
        : `sess_${Date.now()}`;
    const utmSource = typeof body?.utmSource === 'string' ? body.utmSource.slice(0, 100) : null;
    const utmMedium = typeof body?.utmMedium === 'string' ? body.utmMedium.slice(0, 100) : null;
    const utmCampaign = typeof body?.utmCampaign === 'string' ? body.utmCampaign.slice(0, 120) : null;

    const ua = req.headers.get('user-agent') || '';
    const { device_type, browser, os } = parseUserAgent(ua);

    const forwardedFor = req.headers.get('x-forwarded-for');
    const ipAddress =
      (forwardedFor ? forwardedFor.split(',')[0]?.trim() : null) ||
      req.headers.get('x-real-ip') ||
      '127.0.0.1';

    const country = req.headers.get('x-vercel-ip-country') || 'Unknown';
    const region = req.headers.get('x-vercel-ip-country-region') || null;
    const rawCity = req.headers.get('x-vercel-ip-city');
    const city = rawCity ? decodeURIComponent(rawCity) : null;

    const trafficSource = classifyTrafficSource(referrer, utmSource);
    const profile = await getCurrentUserProfile().catch(() => null);

    const record: VisitorEventRecord = {
      id: crypto.randomUUID(),
      session_id: sessionId,
      user_id: profile?.id || null,
      path,
      referrer,
      traffic_source: trafficSource,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      ip_address: ipAddress,
      country,
      region,
      city,
      device_type,
      browser,
      os,
      user_agent: ua.slice(0, 350),
      created_at: new Date().toISOString(),
    };

    memoryVisitorEvents.unshift(record);
    if (memoryVisitorEvents.length > 500) {
      memoryVisitorEvents.length = 500;
    }

    try {
      const admin = createAdminClient();
      await admin.from('visitor_events').insert({
        id: record.id,
        session_id: record.session_id,
        user_id: record.user_id,
        path: record.path,
        referrer: record.referrer,
        traffic_source: record.traffic_source,
        utm_source: record.utm_source,
        utm_medium: record.utm_medium,
        utm_campaign: record.utm_campaign,
        ip_address: record.ip_address,
        country: record.country,
        region: record.region,
        city: record.city,
        device_type: record.device_type,
        browser: record.browser,
        os: record.os,
        user_agent: record.user_agent,
        created_at: record.created_at,
      });
    } catch {
      // Fallback already captured in memoryVisitorEvents
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
