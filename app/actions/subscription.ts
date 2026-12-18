'use server';

import { revalidatePath } from 'next/cache';
import { 
  getSystemSettings, 
  upsertSubscriptionPlan, 
  deleteSubscriptionPlan,
  getManualPaymentMethods
} from '@/lib/db';
import { getCurrentUser } from './auth';
import { createAdminClient } from '@/utils/supabase/admin';
import { SubscriptionPlan, PaymentGatewaySettings } from '@/lib/types';
import {
  getPlanDefaultsKind,
  isValidPlanEntitlements,
  normalizePlanEntitlements,
} from '@/lib/plan-entitlements';

export async function createCheckoutSessionAction(planId: string, providerOverride?: string) {
  const { user } = await getCurrentUser();
  if (!user) {
    return { error: 'Please log in to upgrade to VIP Lounge.', redirect: '/login' };
  }

  const planClient = createAdminClient();
  const { data: plan } = await planClient
    .from('subscription_plans')
    .select('id, name, tier, price, currency, interval, is_active')
    .eq('id', planId)
    .maybeSingle();

  if (!plan || !plan.is_active || plan.tier === 'free' || Number(plan.price) <= 0) {
    return { error: 'This membership plan is not available for checkout.' };
  }

  const paymentSettings = await getSystemSettings<PaymentGatewaySettings>('payment_gateways');
  const allProviders = ['bachs', 'paystack', 'stripe', 'manual'] as const;
  const enabledMap = paymentSettings?.enabled_providers;
  const enabledList = enabledMap
    ? allProviders.filter((p) => Boolean(enabledMap[p]))
    : [paymentSettings?.active_provider || 'bachs'];

  if (enabledList.length === 0) {
    return { error: 'No payment methods are currently enabled. Enable one in Admin → API Management.' };
  }

  let provider = (providerOverride as (typeof allProviders)[number] | undefined) || paymentSettings?.active_provider || enabledList[0];
  if (!enabledList.includes(provider)) {
    provider = enabledList[0];
  }
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

  if (provider === 'manual') {
    const manualMethods = await getManualPaymentMethods(true);
    return {
      provider: 'manual',
      manualMethods,
      instructions: paymentSettings?.manual_bank_details || 'Manual payment methods available.',
    };
  }

  if (provider === 'bachs') {
    const apiKey = paymentSettings?.bachs_api_key?.trim();
    if (!apiKey || !paymentSettings?.bachs_webhook_secret?.trim()) {
      return { error: 'Configure the Bachs API key and webhook signing secret in Admin → API Management.' };
    }
    const apiBaseUrl = apiKey.startsWith('sk_sandbox_')
      ? 'https://sandbox-api.bachs.io'
      : apiKey.startsWith('sk_live_')
        ? 'https://api.bachs.io'
        : null;
    if (!apiBaseUrl) return { error: 'The Bachs API key must start with sk_live_ or sk_sandbox_.' };
    const expectedCheckoutHost = apiKey.startsWith('sk_sandbox_')
      ? 'sandbox-checkout.bachs.io'
      : 'checkout.bachs.io';
    if (!user.email) return { error: 'A valid email address is required for Bachs checkout.' };

    const configuredSiteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '');
    let returnUrls: { success_url: string; cancel_url: string } | undefined;
    if (configuredSiteUrl) {
      let siteOrigin: URL;
      try {
        siteOrigin = new URL(configuredSiteUrl);
      } catch {
        return { error: 'NEXT_PUBLIC_SITE_URL must be a valid public HTTPS URL.' };
      }
      if (siteOrigin.protocol !== 'https:' || siteOrigin.hostname === 'localhost') {
        return { error: 'NEXT_PUBLIC_SITE_URL must be a public HTTPS URL for Bachs checkout returns.' };
      }
      returnUrls = {
        success_url: new URL('/account/billing?checkout=success', siteOrigin).toString(),
        cancel_url: new URL('/account/billing?checkout=canceled', siteOrigin).toString(),
      };
    }

    try {
      const payload = {
        pricing: {
          amount: Number(plan.price).toFixed(2),
          currency: plan.currency || 'USD',
        },
        customer: { email: user.email },
        ...returnUrls,
        metadata: {
          integration: 'sabiremix',
          user_id: user.id,
          plan_id: plan.id,
          interval: plan.interval,
        },
      };

      const res = await fetch(`${apiBaseUrl}/v1/checkout-sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
        cache: 'no-store',
      });

      const data = await res.json().catch(() => ({}));
      const checkoutUrl = data?.checkout_url;
      if (!res.ok || !checkoutUrl) {
        return {
          error: data?.detail || data?.message || data?.error || `Bachs checkout failed (${res.status}).`,
        };
      }
      let parsedCheckoutUrl: URL;
      try {
        parsedCheckoutUrl = new URL(checkoutUrl);
      } catch {
        return { error: 'Bachs returned an invalid checkout URL.' };
      }
      if (
        parsedCheckoutUrl.protocol !== 'https:' ||
        parsedCheckoutUrl.hostname !== expectedCheckoutHost
      ) {
        return { error: 'Bachs returned an unexpected checkout URL host.' };
      }

      return {
        provider: 'bachs',
        checkoutUrl: parsedCheckoutUrl.toString(),
        sessionId: data?.checkout_id,
        message: 'Redirecting to Bachs live checkout...',
      };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : 'Unable to reach Bachs API.',
      };
    }
  }

  if (provider === 'paystack') {
    const secretKey = paymentSettings?.paystack_secret_key?.trim();
    if (!secretKey) {
      return { error: 'Paystack Secret Key is not configured in Admin → API Management.' };
    }

    try {
      const res = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${secretKey}`,
        },
        body: JSON.stringify({
          email: user.email,
          amount: Math.round(Number(plan.price) * 100),
          callback_url: `${siteUrl}/account/billing?checkout=success&plan=${encodeURIComponent(plan.id)}`,
          metadata: {
            user_id: user.id,
            plan_id: plan.id,
            interval: plan.interval,
          },
        }),
        cache: 'no-store',
      });

      const data = await res.json().catch(() => ({}));
      const checkoutUrl = data?.data?.authorization_url;
      if (!res.ok || !checkoutUrl) {
        return { error: data?.message || 'Paystack initialization failed.' };
      }

      return {
        provider: 'paystack',
        checkoutUrl,
        message: 'Redirecting to Paystack checkout...',
      };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unable to reach Paystack.' };
    }
  }

  return {
    provider: 'stripe',
    publicKey: paymentSettings?.stripe_public_key || '',
    email: user.email,
    planId,
    message: 'Stripe checkout initialized.',
  };
}

export async function cancelSubscriptionAction() {
  const { user } = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'Authentication required.' };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({
      subscription_status: 'canceled',
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id);

  revalidatePath('/account');
  revalidatePath('/account/billing');
  revalidatePath('/pricing');
  return { success: !error, error: error?.message };
}

export async function upgradeUserVipAction(userId: string) {
  const { profile: currentAdmin } = await getCurrentUser();
  if (!currentAdmin || currentAdmin.role !== 'admin') {
    throw new Error('Admin privileges required.');
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from('profiles')
    .update({
      role: 'vip_user',
      subscription_status: 'active',
      subscription_tier: 'vip',
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  revalidatePath('/admin');
  revalidatePath('/predictions');
  return { success: !error };
}

export async function saveSubscriptionPlanAction(plan: SubscriptionPlan) {
  const { profile } = await getCurrentUser();
  if (!profile || profile.role !== 'admin') {
    throw new Error('Admin privileges required.');
  }

  if (!plan.id?.trim() || plan.id.length > 100 || !plan.name?.trim() || plan.name.length > 120 ||
      !Number.isFinite(Number(plan.price)) || Number(plan.price) < 0 ||
      !['weekly', 'monthly', 'yearly', 'lifetime'].includes(plan.interval) ||
      !['free', 'standard', 'gold', 'platinum'].includes(plan.tier || 'standard')) {
    return { success: false, error: 'Plan details are invalid.' };
  }

  const entitlements = normalizePlanEntitlements(
    plan.entitlements,
    getPlanDefaultsKind(plan.tier)
  );
  if (!isValidPlanEntitlements(entitlements)) {
    return { success: false, error: 'Plan features or usage limits are invalid.' };
  }

  const success = await upsertSubscriptionPlan({ ...plan, entitlements });
  if (!success) {
    return {
      success: false,
      error: 'Plan could not be saved. Check the subscription plan migration and database logs.',
    };
  }
  revalidatePath('/admin');
  revalidatePath('/pricing');
  revalidatePath('/');
  revalidatePath('/account');
  revalidatePath('/account/billing');
  revalidatePath('/remix');
  revalidatePath('/predictions');
  revalidatePath('/vip');
  revalidatePath('/vip/affiliate');
  return { success: true };
}

export async function deleteSubscriptionPlanAction(id: string) {
  const { profile } = await getCurrentUser();
  if (!profile || profile.role !== 'admin') {
    throw new Error('Admin privileges required.');
  }

  const success = await deleteSubscriptionPlan(id);
  revalidatePath('/admin');
  revalidatePath('/pricing');
  revalidatePath('/');
  revalidatePath('/account');
  revalidatePath('/account/billing');
  revalidatePath('/remix');
  revalidatePath('/predictions');
  revalidatePath('/vip');
  revalidatePath('/vip/affiliate');
  return { success };
}
