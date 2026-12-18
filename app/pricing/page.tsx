import React from 'react';
import { Crown, Check, X as XIcon, HelpCircle } from 'lucide-react';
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

export async function generateMetadata() {
  return getPageMetadata('/pricing', await getRequestLocale(), {
    title: 'Pricing & VIP Plans | SabiRemix',
    description:
      'Compare Guest Visitor, Free Member, and VIP Pro plans—covering daily bet-slip remixes, screenshot OCR, SportyBet/Bet9ja/1xBet/BetKing/MSport exports, and VIP football predictions.',
  });
}

const TIER_MATRIX = [
  { feature: 'Daily Ticket Remixes', visitor: '3 / day', free: '10 / day', vip: 'Unlimited' },
  { feature: 'Max Legs Per Slip', visitor: 'Up to 12 legs', free: 'Up to 25 legs', vip: 'Unlimited' },
  { feature: 'Split Ticket Modes', visitor: 'Up to 2 slips', free: 'Up to 3 slips', vip: 'Up to 3+ slips' },
  { feature: 'Screenshot OCR Scans', visitor: false, free: '1 / day', vip: 'Unlimited' },
  { feature: '5-Bookmaker Market Translation', visitor: true, free: true, vip: true },
  { feature: 'Free Daily AI Predictions', visitor: true, free: true, vip: true },
  { feature: 'VIP Lounge & Banker of the Day', visitor: false, free: false, vip: true },
  { feature: '1-Click Import AI Picks to Remix', visitor: true, free: true, vip: true },
];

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
    a: 'You can pay via Paystack, Stripe, or direct bank transfer depending on the active gateway—and your VIP access activates immediately upon approval.',
  },
];

export default async function PricingPage() {
  const locale = await getRequestLocale();
  const [plans, profile, paymentSettings, manualMethods, promos] = await Promise.all([
    getSubscriptionPlans(locale),
    getCurrentUserProfile(),
    getSystemSettings<PaymentGatewaySettings>('payment_gateways'),
    getManualPaymentMethods(true),
    getActivePromoSlots('pricing-banner'),
  ]);

  const activeGateway = paymentSettings?.active_provider || 'manual';

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-14">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1 text-xs font-bold text-amber-300">
          <Crown className="h-3.5 w-3.5" />
          <span>ONE PLAN • TICKET REMIX + VIP PREDICTIONS</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
          Simple Plans for Every Bettor
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Start free as a visitor, unlock higher remix caps with a free account, or go VIP Pro for
          unlimited ticket remixing, unlimited screenshot OCR, and full VIP Lounge predictions.
        </p>
      </div>

      {/* Dynamic Checkout Plan Cards */}
      <PricingClient
        plans={plans}
        userProfile={profile}
        activeGateway={activeGateway}
        initialManualMethods={manualMethods}
      />

      {/* Visitor vs Free vs VIP Comparison Matrix */}
      <section className="rounded-2xl border border-[#1C2541] bg-[#111C38]/80 p-5 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-2xl font-black text-white">
            Compare Remix Caps &amp; VIP Features
          </h2>
          <p className="text-xs text-slate-400">
            Clear daily limits across Guest Visitors, Free Members, and Paid VIP Pro.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#1C2541] text-slate-400">
                <th className="py-3 pr-4 font-bold">Feature</th>
                <th className="py-3 px-4 font-bold">Guest Visitor</th>
                <th className="py-3 px-4 font-bold text-emerald-300">Free Account</th>
                <th className="py-3 pl-4 font-bold text-amber-300">VIP Pro (Paid)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C2541]/70">
              {TIER_MATRIX.map((row) => {
                const renderCell = (val: string | boolean) => {
                  if (val === true) return <Check className="h-4 w-4 text-emerald-400" />;
                  if (val === false) return <XIcon className="h-4 w-4 text-slate-600" />;
                  return <span className="font-mono font-semibold text-slate-200">{val}</span>;
                };
                return (
                  <tr key={row.feature}>
                    <td className="py-3 pr-4 font-medium text-white">{row.feature}</td>
                    <td className="py-3 px-4">{renderCell(row.visitor)}</td>
                    <td className="py-3 px-4">{renderCell(row.free)}</td>
                    <td className="py-3 pl-4">{renderCell(row.vip)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ Section for Conversion & SEO */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <HelpCircle className="h-4 w-4 text-[#48CAE4]" />
          <h2>Frequently Asked Questions</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PRICING_FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-[#1C2541] bg-[#0B132B] p-5 space-y-2"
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
