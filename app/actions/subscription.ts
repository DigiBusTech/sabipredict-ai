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
  const provider = providerOverride || paymentSettings?.active_provider || 'manual';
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
    const baseUrl = (paymentSettings?.bachs_base_url?.trim() || 'https://api.bachs.io').replace(/\/$/, '');
    if (!apiKey) {
      return { error: 'Bachs API key is not configured yet in Admin → API Management.' };
    }

    try {
      const payload = {
        amount: Number(plan.price),
        currency: plan.currency || 'USD',
        billing: 'subscription',
        billing_interval: plan.interval,
        product_name: plan.name,
        customer_email: user.email,
        success_url: `${siteUrl}/account/billing?checkout=success&plan=${encodeURIComponent(plan.id)}`,
        cancel_url: `${siteUrl}/account/billing?checkout=canceled`,
        metadata: {
          user_id: user.id,
          email: user.email,
          plan_id: plan.id,
          interval: plan.interval,
        },
      };

      const res = await fetch(`${baseUrl}/v1/checkout/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
        cache: 'no-store',
      });

      const data = await res.json().catch(() => ({}));
      const checkoutUrl = data?.url || data?.checkout_url || data?.data?.url || data?.data?.checkout_url;
      if (!res.ok || !checkoutUrl) {
        return {
          error: data?.message || data?.error || `Bachs checkout failed (${res.status}). Check your Bachs API key & URL.`,
        };
      }

      return {
        provider: 'bachs',
        checkoutUrl,
        sessionId: data?.id || data?.data?.id,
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

  const success = await upsertSubscriptionPlan(plan);
  revalidatePath('/admin');
  revalidatePath('/pricing');
  return { success };
}

export async function deleteSubscriptionPlanAction(id: string) {
  const { profile } = await getCurrentUser();
  if (!profile || profile.role !== 'admin') {
    throw new Error('Admin privileges required.');
  }

  const success = await deleteSubscriptionPlan(id);
  revalidatePath('/admin');
  revalidatePath('/pricing');
  return { success };
}
