import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getCurrentUserProfile } from '@/lib/db';
import { memoryVisitorEvents, type VisitorEventRecord } from '@/lib/visitor-analytics';

type RangeType = 'hourly' | 'daily' | 'weekly' | 'yearly' | 'custom';

function getWindowBounds(range: RangeType, fromParam?: string | null, toParam?: string | null) {
  const now = new Date();
  let start = new Date(now);
  let end = new Date(now);

  if (range === 'hourly') {
    start.setHours(start.getHours() - 23, 0, 0, 0);
  } else if (range === 'daily') {
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
  } else if (range === 'weekly') {
    start.setDate(start.getDate() - 7 * 11);
    start.setHours(0, 0, 0, 0);
  } else if (range === 'yearly') {
    start.setMonth(start.getMonth() - 11, 1);
    start.setHours(0, 0, 0, 0);
  } else if (range === 'custom') {
    start = fromParam ? new Date(fromParam) : new Date(now.getTime() - 7 * 86400000);
    end = toParam ? new Date(`${toParam}T23:59:59.999Z`) : now;
    if (Number.isNaN(start.getTime())) start = new Date(now.getTime() - 7 * 86400000);
    if (Number.isNaN(end.getTime())) end = now;
  }

  return { start, end };
}

function getBucketKey(date: Date, range: RangeType): string {
  if (range === 'hourly') {
    return `${String(date.getHours()).padStart(2, '0')}:00`;
  }
  if (range === 'yearly') {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }
  if (range === 'weekly') {
    const d = new Date(date);
    const day = d.getDay();
    d.setDate(d.getDate() - day);
    return d.toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

function countBy(events: VisitorEventRecord[], getter: (e: VisitorEventRecord) => string) {
  const map = new Map<string, number>();
  for (const ev of events) {
    const key = getter(ev) || 'Unknown';
    map.set(key, (map.get(key) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export async function GET(req: NextRequest) {
  const profile = await getCurrentUserProfile();
  if (!profile || profile.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const range = (sp.get('range') as RangeType) || 'daily';
  const { start, end } = getWindowBounds(range, sp.get('from'), sp.get('to'));

  let events: VisitorEventRecord[] = [];
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('visitor_events')
      .select('*')
      .gte('created_at', start.toISOString())
      .lte('created_at', end.toISOString())
      .order('created_at', { ascending: false })
      .limit(5000);

    if (!error && Array.isArray(data)) {
      events = data as VisitorEventRecord[];
    }
  } catch {
    // fallback below
  }

  if (events.length === 0 && memoryVisitorEvents.length > 0) {
    const sMs = start.getTime();
    const eMs = end.getTime();
    events = memoryVisitorEvents.filter((ev) => {
      const t = new Date(ev.created_at).getTime();
      return t >= sMs && t <= eMs;
    });
  }

  const uniqueSessions = new Set(events.map((e) => e.session_id || e.ip_address));

  // Build ordered timeline buckets
  const bucketMap = new Map<string, { views: number; sessions: Set<string> }>();
  for (const ev of [...events].reverse()) {
    const key = getBucketKey(new Date(ev.created_at), range);
    if (!bucketMap.has(key)) {
      bucketMap.set(key, { views: 0, sessions: new Set() });
    }
    const b = bucketMap.get(key)!;
    b.views += 1;
    b.sessions.add(ev.session_id || ev.ip_address || ev.id);
  }

  const timeline = Array.from(bucketMap.entries()).map(([label, val]) => ({
    label,
    views: val.views,
    unique: val.sessions.size,
  }));

  const sources = countBy(events, (e) => e.traffic_source);
  const countries = countBy(events, (e) => e.country);
  const devices = countBy(events, (e) => e.device_type);
  const browsers = countBy(events, (e) => e.browser);
  const operatingSystems = countBy(events, (e) => e.os);
  const topPages = countBy(events, (e) => e.path).slice(0, 10);

  return NextResponse.json({
    range,
    start: start.toISOString(),
    end: end.toISOString(),
    summary: {
      totalViews: events.length,
      uniqueVisitors: uniqueSessions.size,
      topSource: sources[0]?.name || 'Direct',
      topCountry: countries[0]?.name || 'Unknown',
    },
    timeline,
    breakdowns: {
      sources,
      countries,
      devices,
      browsers,
      operatingSystems,
      topPages,
    },
    recent: events.slice(0, 100),
  });
}
