import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/utils/supabase/admin';
import { getSystemSettings } from '@/lib/db';
import type { PaymentGatewaySettings } from '@/lib/types';

const SIGNATURE_TOLERANCE_SECONDS = 300;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function matchesSignature(rawBody: string, timestamp: string, signature: string, secret: string): boolean {
  if (!/^\d+$/.test(timestamp) || !/^[a-f0-9]{64}$/i.test(signature)) return false;

  const timestampSeconds = Number(timestamp);
  if (
    !Number.isSafeInteger(timestampSeconds) ||
    Math.abs(Math.floor(Date.now() / 1000) - timestampSeconds) > SIGNATURE_TOLERANCE_SECONDS
  ) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest();
  const received = Buffer.from(signature, 'hex');
  return received.length === expected.length && crypto.timingSafeEqual(expected, received);
}

function verifySignature(headers: Headers, rawBody: string, secret: string): boolean {
  if (!secret) return false;

  const signatureV2 = headers.get('x-bachs-signature-v2');
  if (signatureV2) {
    const parts = signatureV2.split(',').map((part) => part.trim().split('=', 2));
    const timestamp = parts.find(([key]) => key === 't')?.[1];
    const signatures = parts
      .filter(([key]) => key === 'v1')
      .map(([, value]) => value)
      .filter((value): value is string => Boolean(value));

    return Boolean(
      timestamp && signatures.some((signature) => matchesSignature(rawBody, timestamp, signature, secret))
    );
  }

  const timestamp = headers.get('x-bachs-timestamp');
  const signature = headers.get('x-bachs-signature');
  return Boolean(
    timestamp &&
      signature &&
      matchesSignature(rawBody, timestamp, signature, secret)
  );
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const paymentSettings = await getSystemSettings<PaymentGatewaySettings>('payment_gateways');
  const webhookSecret = paymentSettings?.bachs_webhook_secret?.trim();

  if (!webhookSecret) {
    return NextResponse.json({ error: 'Bachs webhook signing secret is not configured.' }, { status: 503 });
  }
  if (!verifySignature(req.headers, rawBody, webhookSecret)) {
    return NextResponse.json({ error: 'Invalid or expired Bachs webhook signature.' }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid webhook JSON.' }, { status: 400 });
  }

  if (!isRecord(payload) || typeof payload.id !== 'string' || typeof payload.type !== 'string') {
    return NextResponse.json({ error: 'Invalid Bachs event payload.' }, { status: 400 });
  }
  if (payload.type !== 'checkout.completed') {
    return NextResponse.json({ received: true, ignored: true });
  }

  const data = isRecord(payload.data) ? payload.data : {};
  const metadata = isRecord(data.metadata) ? data.metadata : {};
  if (String(data.payment_status || '').toLowerCase() !== 'paid' || metadata.integration !== 'sabiremix') {
    return NextResponse.json({ received: true, ignored: true });
  }

  const userId = typeof metadata.user_id === 'string' ? metadata.user_id : '';
  const planId = typeof metadata.plan_id === 'string' ? metadata.plan_id : '';
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId) ||
    !planId
  ) {
    return NextResponse.json({ error: 'Bachs event is missing valid SabiRemix checkout metadata.' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: fulfilled, error } = await admin.rpc('fulfill_bachs_checkout_event', {
    p_event_id: payload.id,
    p_user_id: userId,
    p_plan_id: planId,
  });
  if (error) {
    console.error('Bachs checkout fulfillment failed:', error.message);
    return NextResponse.json({ error: 'Unable to fulfill Bachs checkout event.' }, { status: 500 });
  }

  if (fulfilled) {
    revalidatePath('/account');
    revalidatePath('/account/billing');
    revalidatePath('/pricing');
  }

  return NextResponse.json({ received: true, duplicate: !fulfilled });
}
