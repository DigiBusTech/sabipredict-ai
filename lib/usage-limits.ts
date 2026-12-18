import { cookies } from 'next/headers';
import type { PlanFeatureFlags, UserProfile } from '@/lib/types';
import {
  getDefaultPlanEntitlements,
  getUserPlanEntitlements,
} from '@/lib/plan-entitlements';

export type UsageTier = 'visitor' | 'free' | 'vip' | 'admin';

export interface TierLimits {
  tier: UsageTier;
  label: string;
  dailyRemixes: number | null; // null = unlimited
  dailyOcr: number | null;     // null = unlimited
  maxLegs: number | null;      // null = unlimited
  maxSplits: 1 | 2 | 3;
  vipPredictions: boolean;
  features: PlanFeatureFlags;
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
  if (
    (profile.role === 'vip_user' || profile.subscription_tier === 'vip') &&
    profile.subscription_status === 'active' &&
    (!profile.vip_until || new Date(profile.vip_until).getTime() > Date.now())
  ) {
    return 'vip';
  }
  return 'free';
}

export function getTierLimits(tier: UsageTier, profile?: UserProfile | null): TierLimits {
  const defaultKind = tier === 'visitor' ? 'visitor' : tier === 'free' ? 'free' : 'paid';
  const entitlements = profile
    ? getUserPlanEntitlements(profile)
    : getDefaultPlanEntitlements(defaultKind);
  const label = {
    visitor: 'Guest Visitor',
    free: 'Free Member',
    vip: 'VIP Pro',
    admin: 'Admin Unlimited',
  }[tier];

  return {
    tier,
    label,
    ...entitlements.limits,
    vipPredictions: entitlements.features.vip_lounge,
    features: entitlements.features,
  };
}

export async function getUsageSnapshot(profile?: UserProfile | null): Promise<UsageSnapshot> {
  const tier = resolveUserTier(profile);
  const limits = getTierLimits(tier, profile);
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
