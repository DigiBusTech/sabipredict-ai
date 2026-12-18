import type {
  PlanEntitlements,
  PlanFeatureFlags,
  PlanFeatureKey,
  SubscriptionPlan,
  UserProfile,
  VipPlanTier,
} from '@/lib/types';
import type { Locale } from '@/lib/i18n/types';

type DefaultsKind = 'visitor' | 'free' | 'paid' | 'admin';

export const PLAN_FEATURES: Array<{
  key: PlanFeatureKey;
  labels: Record<Locale, string>;
  page: string;
}> = [
  {
    key: 'remix_studio',
    labels: {
      en: 'Remix Studio and slip splitting',
      fr: 'Studio Remix et répartition des tickets',
      es: 'Estudio Remix y división de boletos',
      pt: 'Estúdio Remix e divisão de bilhetes',
    },
    page: '/ and /remix',
  },
  {
    key: 'screenshot_ocr',
    labels: {
      en: 'Screenshot OCR',
      fr: 'OCR de captures d’écran',
      es: 'OCR de capturas de pantalla',
      pt: 'OCR de capturas de ecrã',
    },
    page: '/remix',
  },
  {
    key: 'predictions',
    labels: {
      en: 'Predictions feed and free picks',
      fr: 'Flux de pronostics et sélections gratuites',
      es: 'Pronósticos y selecciones gratuitas',
      pt: 'Feed de previsões e palpites gratuitos',
    },
    page: '/ and /predictions',
  },
  {
    key: 'vip_lounge',
    labels: {
      en: 'VIP Lounge, VIP picks, and Banker of the Day',
      fr: 'Salon VIP, pronostics VIP et banquier du jour',
      es: 'Sala VIP, pronósticos VIP y banquero del día',
      pt: 'Sala VIP, palpites VIP e Banqueiro do Dia',
    },
    page: '/vip',
  },
  {
    key: 'match_analytics',
    labels: {
      en: 'Match analytics',
      fr: 'Analyses de match',
      es: 'Análisis de partidos',
      pt: 'Análises de jogos',
    },
    page: '/predictions and /vip',
  },
  {
    key: 'affiliate_dashboard',
    labels: {
      en: 'Affiliate dashboard',
      fr: 'Tableau de bord affilié',
      es: 'Panel de afiliados',
      pt: 'Painel de afiliados',
    },
    page: '/vip/affiliate',
  },
  {
    key: 'ad_free',
    labels: {
      en: 'Ad-free experience',
      fr: 'Expérience sans publicité',
      es: 'Experiencia sin anuncios',
      pt: 'Experiência sem anúncios',
    },
    page: 'All pages',
  },
];

const FREE_FEATURES: PlanFeatureFlags = {
  remix_studio: true,
  screenshot_ocr: true,
  predictions: true,
  vip_lounge: false,
  match_analytics: false,
  affiliate_dashboard: false,
  ad_free: false,
};

const PAID_FEATURES: PlanFeatureFlags = {
  remix_studio: true,
  screenshot_ocr: true,
  predictions: true,
  vip_lounge: true,
  match_analytics: true,
  affiliate_dashboard: true,
  ad_free: true,
};

export function getDefaultPlanEntitlements(kind: DefaultsKind): PlanEntitlements {
  if (kind === 'visitor') {
    return {
      features: { ...FREE_FEATURES, screenshot_ocr: false },
      limits: { dailyRemixes: 3, dailyOcr: 0, maxLegs: 12, maxSplits: 2 },
    };
  }

  if (kind === 'free') {
    return {
      features: { ...FREE_FEATURES },
      limits: { dailyRemixes: 10, dailyOcr: 1, maxLegs: 25, maxSplits: 3 },
    };
  }

  return {
    features: { ...PAID_FEATURES },
    limits: { dailyRemixes: null, dailyOcr: null, maxLegs: null, maxSplits: 3 },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeQuota(value: unknown, fallback: number | null): number | null {
  if (value === null) return null;
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : fallback;
}

function isMaxSplits(value: unknown): value is 1 | 2 | 3 {
  return value === 1 || value === 2 || value === 3;
}

export function normalizePlanEntitlements(
  value: unknown,
  defaultsKind: DefaultsKind = 'paid'
): PlanEntitlements {
  const defaults = getDefaultPlanEntitlements(defaultsKind);
  if (!isRecord(value)) return defaults;

  const featureInput = isRecord(value.features) ? value.features : {};
  const features = { ...defaults.features };
  for (const { key } of PLAN_FEATURES) {
    if (typeof featureInput[key] === 'boolean') {
      features[key] = featureInput[key];
    }
  }

  const limitInput = isRecord(value.limits) ? value.limits : {};
  return {
    features,
    limits: {
      dailyRemixes: normalizeQuota(limitInput.dailyRemixes, defaults.limits.dailyRemixes),
      dailyOcr: normalizeQuota(limitInput.dailyOcr, defaults.limits.dailyOcr),
      maxLegs: normalizeQuota(limitInput.maxLegs, defaults.limits.maxLegs),
      maxSplits: isMaxSplits(limitInput.maxSplits)
        ? limitInput.maxSplits
        : defaults.limits.maxSplits,
    },
  };
}

export function isValidPlanEntitlements(value: unknown): value is PlanEntitlements {
  if (!isRecord(value) || !isRecord(value.features) || !isRecord(value.limits)) return false;
  const features = value.features;
  const limits = value.limits;
  if (!PLAN_FEATURES.every(({ key }) => typeof features[key] === 'boolean')) return false;
  return (
    [limits.dailyRemixes, limits.dailyOcr, limits.maxLegs].every(
      (limit) =>
        limit === null ||
        (typeof limit === 'number' && Number.isSafeInteger(limit) && limit >= 0)
    ) && isMaxSplits(limits.maxSplits)
  );
}

function getLimitLabels(locale: Locale) {
  const labels = {
    en: {
      unlimitedRemixes: 'Unlimited daily ticket remixes',
      remixes: (count: number) => `${count} daily ticket remixes`,
      unlimitedOcr: 'Unlimited Screenshot OCR scans',
      ocr: (count: number) => `${count} Screenshot OCR scans per day`,
      unlimitedLegs: 'Unlimited legs per slip',
      legs: (count: number) => `Up to ${count} legs per slip`,
      splits: (count: number) => `Split into up to ${count} slips`,
    },
    fr: {
      unlimitedRemixes: 'Remix de tickets illimités par jour',
      remixes: (count: number) => `${count} remix de tickets par jour`,
      unlimitedOcr: 'Scans OCR illimités',
      ocr: (count: number) => `${count} scans OCR par jour`,
      unlimitedLegs: 'Sélections illimitées par ticket',
      legs: (count: number) => `Jusqu’à ${count} sélections par ticket`,
      splits: (count: number) => `Jusqu’à ${count} tickets`,
    },
    es: {
      unlimitedRemixes: 'Remixes de boletos diarios ilimitados',
      remixes: (count: number) => `${count} remixes de boletos diarios`,
      unlimitedOcr: 'Escaneos OCR ilimitados',
      ocr: (count: number) => `${count} escaneos OCR por día`,
      unlimitedLegs: 'Selecciones ilimitadas por boleto',
      legs: (count: number) => `Hasta ${count} selecciones por boleto`,
      splits: (count: number) => `División en hasta ${count} boletos`,
    },
    pt: {
      unlimitedRemixes: 'Remixes diários de bilhetes ilimitados',
      remixes: (count: number) => `${count} remixes diários de bilhetes`,
      unlimitedOcr: 'Digitalizações OCR ilimitadas',
      ocr: (count: number) => `${count} digitalizações OCR por dia`,
      unlimitedLegs: 'Seleções ilimitadas por bilhete',
      legs: (count: number) => `Até ${count} seleções por bilhete`,
      splits: (count: number) => `Dividir em até ${count} bilhetes`,
    },
  };
  return labels[locale];
}

export function getPlanFeatureLabels(
  entitlements: PlanEntitlements,
  locale: Locale = 'en'
): string[] {
  const enabledFeatures = PLAN_FEATURES.filter(({ key }) => entitlements.features[key]).map(
    ({ labels }) => labels[locale] || labels.en
  );
  const { dailyRemixes, dailyOcr, maxLegs, maxSplits } = entitlements.limits;
  const labels = getLimitLabels(locale);

  if (entitlements.features.remix_studio) {
    enabledFeatures.push(
      dailyRemixes === null ? labels.unlimitedRemixes : labels.remixes(dailyRemixes)
    );
    enabledFeatures.push(maxLegs === null ? labels.unlimitedLegs : labels.legs(maxLegs));
    enabledFeatures.push(labels.splits(maxSplits));
  }
  if (entitlements.features.screenshot_ocr) {
    enabledFeatures.push(dailyOcr === null ? labels.unlimitedOcr : labels.ocr(dailyOcr));
  }

  return enabledFeatures;
}

export function getPlanDefaultsKind(tier?: VipPlanTier): DefaultsKind {
  return tier === 'free' ? 'free' : 'paid';
}

export function hasActiveVipSubscription(profile?: UserProfile | null): boolean {
  return Boolean(
    profile?.role === 'vip_user' &&
      profile.subscription_status === 'active' &&
      (!profile.vip_until || new Date(profile.vip_until).getTime() > Date.now())
  );
}

export function getUserPlanEntitlements(
  profile?: UserProfile | null
): PlanEntitlements {
  if (!profile) return getDefaultPlanEntitlements('visitor');
  if (profile.role === 'admin') return getDefaultPlanEntitlements('admin');

  const activeVip = hasActiveVipSubscription(profile);
  return normalizePlanEntitlements(profile.plan_entitlements, activeVip ? 'paid' : 'free');
}

export function getPlanEntitlements(plan?: SubscriptionPlan | null): PlanEntitlements {
  return normalizePlanEntitlements(
    plan?.entitlements,
    getPlanDefaultsKind(plan?.tier)
  );
}
