import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdminClient } from '@/utils/supabase/admin';
import { getSystemSettings } from '@/lib/db';
import type { BillingInterval, PaymentGatewaySettings } from '@/lib/types';

function computeVipUntil(interval: BillingInterval = 'monthly'): string {
  const now = new Date();
  if (interval === 'weekly') now.setDate(now.getDate() + 7);
  else if (interval === 'yearly') now.setFullYear(now.getFullYear() + 1);
  else if (interval === 'lifetime') now.setFullYear(now.getFullYear() + 99);
  else now.setMonth(now.getMonth() + 1);
  return now.toISOString();
}

function verifySignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!secret) return true; // If admin hasn't set a webhook secret yet, allow payload processing
  if (!signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const cleanSig = signatureHeader.replace(/^sha256=/i, '').trim();
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(cleanSig));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const paymentSettings = await getSystemSettings<PaymentGatewaySettings>('payment_gateways');
    const webhookSecret = paymentSettings?.bachs_webhook_secret?.trim() || '';

    const sigHeader =
      req.headers.get('x-bachs-signature') ||
      req.headers.get('bachs-signature') ||
      req.headers.get('x-webhook-signature');

    if (!verifySignature(rawBody, sigHeader, webhookSecret)) {
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const eventType = String(payload?.event || payload?.type || '').toLowerCase();
    const data = payload?.data || payload;
    const metadata = data?.metadata || payload?.metadata || {};
    const userId = metadata?.user_id as string | undefined;
    const customerEmail = (data?.customer_email || data?.email || metadata?.email) as string | undefined;
    const planId = (metadata?.plan_id || data?.plan_id) as string | undefined;
    const interval = ((metadata?.interval || data?.billing_interval || 'monthly') as BillingInterval);

    const admin = createAdminClient();

    if (
      eventType.includes('succeeded') ||
      eventType.includes('completed') ||
      eventType.includes('paid') ||
      eventType.includes('activated')
    ) {
      const updatePayload = {
        role: 'vip_user',
        subscription_status: 'active',
        subscription_tier: 'vip',
        current_plan_id: planId || null,
        vip_until: computeVipUntil(interval),
        updated_at: new Date().toISOString(),
      };

      if (userId) {
        await admin.from('profiles').update(updatePayload).eq('id', userId);
      } else if (customerEmail) {
        await admin.from('profiles').update(updatePayload).eq('email', customerEmail);
      }
    } else if (eventType.includes('canceled') || eventType.includes('cancelled')) {
      if (userId) {
        await admin
          .from('profiles')
          .update({ subscription_status: 'canceled', updated_at: new Date().toISOString() })
          .eq('id', userId);
      } else if (customerEmail) {
        await admin
          .from('profiles')
          .update({ subscription_status: 'canceled', updated_at: new Date().toISOString() })
          .eq('email', customerEmail);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Webhook processing error.' },
      { status: 400 }
    );
  }
}
