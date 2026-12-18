import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  Crown,
  CreditCard,
  ArrowLeft,
  CheckCircle2,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import {
  getCurrentUserProfile,
  getSubscriptionPlans,
  getSystemSettings,
  getManualPaymentMethods,
} from '@/lib/db';
import type { PaymentGatewaySettings } from '@/lib/types';
import { getRequestLocale } from '@/lib/i18n/server';
import PricingClient from '@/components/PricingClient';
import BillingCancelButton from '@/components/BillingCancelButton';
import { hasActiveVipSubscription } from '@/lib/plan-entitlements';

export const metadata = {
  title: 'Billing & Subscription | SabiRemix',
  description: 'Manage your SabiRemix VIP billing interval, active plan, and subscription status.',
};

export default async function AccountBillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; plan?: string }>;
}) {
  const [profile, locale, params] = await Promise.all([
    getCurrentUserProfile(),
    getRequestLocale(),
    searchParams,
  ]);

  if (!profile) {
    redirect('/login?redirect=/account/billing');
  }

  const [plans, paymentSettings, manualMethods] = await Promise.all([
    getSubscriptionPlans(locale, true),
    getSystemSettings<PaymentGatewaySettings>('payment_gateways'),
    getManualPaymentMethods(true),
  ]);

  const activeGateway = paymentSettings?.active_provider || 'bachs';
  const enabledProviders = paymentSettings?.enabled_providers
    ? (['bachs', 'paystack', 'stripe', 'manual'] as const).filter(
        (p) => Boolean(paymentSettings.enabled_providers?.[p])
      )
    : [activeGateway];
  const isVipActive =
    profile.role === 'admin' || hasActiveVipSubscription(profile);
  const currentPlan = plans.find((p) => p.id === profile.current_plan_id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Member Dashboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Billing &amp; Subscription Management
          </h1>
          <p className="text-xs text-slate-400">
            Each paid plan is a one-time purchase. Its interval determines your VIP access duration; plans do not auto-renew.
          </p>
        </div>
      </div>

      {params?.checkout === 'success' && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Payment received! Your VIP Pro membership is updating—refresh in a few seconds if your badge hasn&apos;t updated yet.
          </span>
        </div>
      )}

      {params?.checkout === 'canceled' && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs font-semibold text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Checkout was canceled. No charges were made.</span>
        </div>
      )}

      {/* Current Subscription Summary Card */}
      <section className="rounded-2xl border border-[#1D293D] bg-[#0E1522] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Crown className={`h-4 w-4 ${isVipActive ? 'text-amber-400' : 'text-slate-500'}`} />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Current Plan
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                profile.subscription_status === 'active'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : profile.subscription_status === 'canceled'
                  ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
              }`}
            >
              {profile.subscription_status}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-black text-white">
            {profile.current_plan_name || currentPlan?.name || (isVipActive ? 'VIP Membership' : 'Free Member Tier')}
          </h2>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CreditCard className="h-3.5 w-3.5 text-emerald-400" />
              Active Gateway: <strong className="text-white uppercase">{activeGateway}</strong>
            </span>
            {profile.vip_until && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-400" />
                Valid until:{' '}
                <strong className="text-white">
                  {new Date(profile.vip_until).toLocaleDateString()}
                </strong>
              </span>
            )}
          </div>
        </div>

        {isVipActive && <BillingCancelButton />}
      </section>

      {/* Dynamic Plans Switcher (Weekly / Monthly / Yearly / Lifetime) */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-black text-white">Choose or Switch Plan</h2>
          <p className="text-xs text-slate-400">
            Plans are managed from the Admin dashboard and payments are processed securely via{' '}
            <span className="text-emerald-400 font-bold uppercase">{activeGateway}</span>.
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#1D293D] bg-[#0E1522] p-8 text-center text-xs text-slate-400">
            No active VIP plans found in the database yet. Admins can create weekly, monthly, yearly, or lifetime access plans in <strong>Admin → Subscription Plans</strong>.
          </div>
        ) : (
          <PricingClient
            plans={plans}
            userProfile={profile}
            activeGateway={activeGateway}
            enabledProviders={enabledProviders}
            initialManualMethods={manualMethods}
          />
        )}
      </section>
    </div>
  );
}
