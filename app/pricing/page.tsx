import React from 'react';
import { Crown, HelpCircle } from 'lucide-react';
import {
  getSubscriptionPlans,
  getCurrentUserProfile,
  getSystemSettings,
  getManualPaymentMethods,
} from '@/lib/db';
import { PaymentGatewaySettings } from '@/lib/types';
import PricingClient from '@/components/PricingClient';
import { getRequestLocale } from '@/lib/i18n/server';
import { getPageMetadata } from '@/lib/site-content';
import { getActivePromoSlots } from '@/lib/site-content';
import PromoSlotCard from '@/components/PromoSlotCard';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return getPageMetadata('/pricing', await getRequestLocale(), {
    title: 'Pricing & VIP Plans | SabiRemix',
    description:
      'Compare dynamic SabiRemix plans—covering daily bet-slip remixes, screenshot OCR, SportyBet/Bet9ja/1xBet/BetKing/MSport exports, and VIP football predictions.',
  });
}

const PRICING_FAQS = [
  {
    q: 'What is included in a VIP Pro membership?',
    a: 'VIP Pro unlocks Unlimited daily ticket remixes, Unlimited slip legs, Unlimited Gemini Vision Screenshot OCR scans, AND full access to the VIP Lounge, Banker of the Day, and high-confidence AI football predictions.',
  },
  {
    q: 'Can I use SabiRemix without paying or signing up?',
    a: 'Yes. Guest Visitors get 3 free remixes per day (up to 12 legs, split into 2 slips). Creating a free account bumps you to 10 remixes per day, 25 legs, 3-way splits, and 1 Screenshot OCR scan per day.',
  },
  {
    q: 'Which bookmakers are supported?',
    a: 'SabiRemix supports SportyBet, 1xBet, Bet9ja, BetKing, and MSport with native market translation, shareable SRX- links, and our Bookmaker Overlay Bridge.',
  },
  {
    q: 'How do I pay for VIP Pro?',
    a: 'You can pay via Bachs Pay, Paystack, Stripe, or direct bank transfer depending on the active gateway. Paid plans are one-time purchases; the selected interval determines your VIP access duration, and Bachs payments do not auto-renew.',
  },
];

export default async function PricingPage() {
  const locale = await getRequestLocale();
  const [plans, profile, paymentSettings, manualMethods, promos] = await Promise.all([
    getSubscriptionPlans(locale, true),
    getCurrentUserProfile(),
    getSystemSettings<PaymentGatewaySettings>('payment_gateways'),
    getManualPaymentMethods(true),
    getActivePromoSlots('pricing-banner'),
  ]);

  const activeGateway = paymentSettings?.active_provider || 'bachs';
  const enabledProviders = paymentSettings?.enabled_providers
    ? (['bachs', 'paystack', 'stripe', 'manual'] as const).filter(
        (p) => Boolean(paymentSettings.enabled_providers?.[p])
      )
    : [activeGateway];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-14">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-700">
          <Crown className="h-3.5 w-3.5" />
          <span>ONE PLAN • TICKET REMIX + VIP PREDICTIONS</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
          Simple Plans for Every Bettor
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Start free as a visitor (3 remixes/day), unlock higher caps with a free account, or go VIP Pro
          for unlimited ticket remixing, unlimited screenshot OCR, and full VIP Lounge predictions.
        </p>
      </div>

      {/* Dynamic Admin-Managed Plan Cards */}
      <PricingClient
        plans={plans}
        userProfile={profile}
        activeGateway={activeGateway}
        enabledProviders={enabledProviders}
        initialManualMethods={manualMethods}
      />

      {/* FAQ Section for Conversion & SEO */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <HelpCircle className="h-4 w-4 text-emerald-400" />
          <h2>Frequently Asked Questions</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PRICING_FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-5 space-y-2"
            >
              <h3 className="text-xs sm:text-sm font-bold text-white">{item.q}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {promos.map((promo) => (
        <PromoSlotCard key={promo.id} slot={promo} locale={locale} />
      ))}
    </div>
  );
}
