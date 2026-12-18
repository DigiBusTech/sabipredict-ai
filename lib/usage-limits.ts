import { cookies } from 'next/headers';
import type { UserProfile } from '@/lib/types';

export type UsageTier = 'visitor' | 'free' | 'vip' | 'admin';

export interface TierLimits {
  tier: UsageTier;
  label: string;
  dailyRemixes: number | null; // null = unlimited
  dailyOcr: number | null;     // null = unlimited
  maxLegs: number | null;      // null = unlimited
  maxSplits: 2 | 3;
  vipPredictions: boolean;
}

export interface UsageSnapshot {
  tier: UsageTier;
  limits: TierLimits;
  remixesUsed: number;
  ocrUsed: number;
  remixesRemaining: number | null;
  ocrRemaining: number | null;
  date: string;
}

const COOKIE_NAME = 'sabiremix_usage';

export function resolveUserTier(profile?: UserProfile | null): UsageTier {
  if (!profile) return 'visitor';
  if (profile.role === 'admin') return 'admin';
  if (profile.role === 'vip_user' && profile.subscription_status === 'active') {
    return 'vip';
  }
  return 'free';
}

export function getTierLimits(tier: UsageTier): TierLimits {
  switch (tier) {
    case 'admin':
      return {
        tier: 'admin',
        label: 'Admin Unlimited',
        dailyRemixes: null,
        dailyOcr: null,
        maxLegs: null,
        maxSplits: 3,
        vipPredictions: true,
      };
    case 'vip':
      return {
        tier: 'vip',
        label: 'VIP Pro',
        dailyRemixes: null,
        dailyOcr: null,
        maxLegs: null,
        maxSplits: 3,
        vipPredictions: true,
      };
    case 'free':
      return {
        tier: 'free',
        label: 'Free Member',
        dailyRemixes: 10,
        dailyOcr: 1,
        maxLegs: 25,
        maxSplits: 3,
        vipPredictions: false,
      };
    default:
      return {
        tier: 'visitor',
        label: 'Guest Visitor',
        dailyRemixes: 3,
        dailyOcr: 0,
        maxLegs: 12,
        maxSplits: 2,
        vipPredictions: false,
      };
  }
}

export async function getUsageSnapshot(profile?: UserProfile | null): Promise<UsageSnapshot> {
  const tier = resolveUserTier(profile);
  const limits = getTierLimits(tier);
  const today = new Date().toISOString().split('T')[0];

  let remixesUsed = 0;
  let ocrUsed = 0;

  try {
    const store = await cookies();
    const raw = store.get(COOKIE_NAME)?.value || '';
    const [datePart, rPart, oPart] = raw.split(':');
    if (datePart === today) {
      remixesUsed = Math.max(0, Number.parseInt(rPart || '0', 10) || 0);
      ocrUsed = Math.max(0, Number.parseInt(oPart || '0', 10) || 0);
    }
  } catch {
    // ignore cookie read errors
  }

  return {
    tier,
    limits,
    remixesUsed,
    ocrUsed,
    remixesRemaining:
      limits.dailyRemixes === null ? null : Math.max(0, limits.dailyRemixes - remixesUsed),
    ocrRemaining: limits.dailyOcr === null ? null : Math.max(0, limits.dailyOcr - ocrUsed),
    date: today,
  };
}

export function buildUsageCookieHeader(snapshot: UsageSnapshot): {
  name: string;
  value: string;
  maxAge: number;
} {
  return {
    name: COOKIE_NAME,
    value: `${snapshot.date}:${snapshot.remixesUsed}:${snapshot.ocrUsed}`,
    maxAge: 60 * 60 * 24,
  };
}
