'use server';

import { revalidatePath } from 'next/cache';
import { updateSystemSettings } from '@/lib/db';
import { getCurrentUser } from './auth';
import {
  PaymentGatewaySettings,
  AILLMSettings,
  SportsmonksSettings,
  DataProviderSettings,
  SiteBrandingSettings,
  AdSettings,
} from '@/lib/types';
import { createAdminClient } from '@/utils/supabase/admin';

async function verifyAdmin() {
  const { profile } = await getCurrentUser();
  if (!profile || profile.role !== 'admin') {
    throw new Error('Unauthorized. Admin access required.');
  }
}

export async function saveDataProviderSettingsAction(settings: DataProviderSettings) {
  await verifyAdmin();
  await updateSystemSettings(
    'data_provider_settings',
    settings,
    'Active football data provider (Sportsmonks or The Odds API v4) and API keys'
  );
  if (settings.sportsmonks_api_key) {
    await updateSystemSettings('sportsmonks', { api_key: settings.sportsmonks_api_key });
  }
  revalidatePath('/admin');
  return { success: true, message: `Active provider updated to ${settings.active_provider === 'the-odds-api' ? 'The Odds API (v4)' : 'Sportsmonks'}.` };
}

export async function saveSportsmonksSettingsAction(apiKey: string) {
  await verifyAdmin();
  const success = await updateSystemSettings(
    'sportsmonks',
    { api_key: apiKey },
    'Sportsmonks Football API v3 credentials'
  );
  revalidatePath('/admin');
  return { success, message: 'Sportsmonks API key updated successfully.' };
}

export async function savePaymentSettingsAction(settings: PaymentGatewaySettings) {
  await verifyAdmin();
  const isBachsEnabled = settings.active_provider === 'bachs' || Boolean(settings.enabled_providers?.bachs);
  if (isBachsEnabled) {
    if (!/^sk_(live|sandbox)_/.test(settings.bachs_api_key?.trim() || '')) {
      return { success: false, message: 'Enter a valid Bachs API key starting with sk_live_ or sk_sandbox_.' };
    }
    if (!settings.bachs_webhook_secret?.trim()) {
      return { success: false, message: 'Enter your Bachs webhook signing secret.' };
    }
  }
  const payload = {
    key: 'payment_gateways',
    value: settings,
    description: 'Bachs, Stripe, Paystack, and manual payment configuration',
    updated_at: new Date().toISOString(),
  };

  const admin = createAdminClient();
  let { error } = await admin.from('system_settings').upsert(payload, { onConflict: 'key' });

  if (error) {
    const { createClient } = await import('@/utils/supabase/server');
    const supabase = await createClient();
    const fallback = await supabase.from('system_settings').upsert(payload, { onConflict: 'key' });
    if (!fallback.error) {
      error = null;
    } else {
      return {
        success: false,
        message: `Save failed: ${fallback.error.message} (Admin err: ${error.message})`,
      };
    }
  }

  revalidatePath('/admin');
  revalidatePath('/pricing');
  revalidatePath('/account/billing');
  return {
    success: !error,
    message: !error
      ? `Payment gateway configuration saved (Default: ${settings.active_provider.toUpperCase()}).`
      : 'Failed to save payment gateway configuration.',
  };
}

export async function saveAILLMSettingsAction(settings: AILLMSettings) {
  await verifyAdmin();
  const success = await updateSystemSettings(
    'ai_llm_settings',
    settings,
    'Active LLM provider, model, and system prompt template'
  );
  revalidatePath('/admin');
  return { success, message: 'AI & LLM engine settings updated.' };
}

export async function saveSiteBrandingAction(settings: SiteBrandingSettings) {
  await verifyAdmin();
  const success = await updateSystemSettings(
    'site_branding',
    settings,
    'Site branding configuration including logo and favicon'
  );
  revalidatePath('/admin');
  revalidatePath('/');
  return { success, message: 'Global site branding saved successfully.' };
}

export async function uploadBrandingAssetAction(formData: FormData) {
  await verifyAdmin();
  const file = formData.get('file') as File;
  const assetType = (formData.get('type') as 'logo' | 'favicon') || 'logo';

  if (!file || file.size === 0) {
    return { success: false, error: 'No file provided.' };
  }

  try {
    const supabase = createAdminClient();
    const bucket = 'branding';

    // Ensure bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.find((b) => b.name === bucket)) {
      await supabase.storage.createBucket(bucket, { public: true });
    }

    const ext = file.name.split('.').pop() || 'png';
    const filename = `${assetType}-${Date.now()}.${ext}`;

    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filename, buffer, {
        contentType: file.type || (assetType === 'favicon' ? 'image/x-icon' : 'image/png'),
        upsert: true,
      });

    if (uploadError) {
      console.warn('Storage upload warning, fallback to base64 data url:', uploadError.message);
      // Fallback: Return base64 data url for seamless offline / zero-storage config environments
      const dataUrl = `data:${file.type};base64,${buffer.toString('base64')}`;
      return { success: true, url: dataUrl, message: `${assetType} uploaded.` };
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(filename);

    return {
      success: true,
      url: publicUrlData.publicUrl,
      message: `${assetType === 'logo' ? 'Logo' : 'Favicon'} uploaded successfully.`,
    };
  } catch (err: any) {
    console.error('uploadBrandingAssetAction exception:', err);
    return { success: false, error: err.message || 'Asset upload failed.' };
  }
}

export async function saveAdSettingsAction(settings: AdSettings) {
  await verifyAdmin();
  const publisherId = settings.adsense_client_id?.trim() || '';
  if (settings.adsense_enabled && !publisherId) {
    return { success: false, message: 'Enter your Google AdSense publisher ID before enabling AdSense.' };
  }
  if (publisherId && !/^ca-pub-\d+$/.test(publisherId)) {
    return { success: false, message: 'Publisher ID must use the format ca-pub- followed by digits.' };
  }
  if (
    Object.values(settings.slots || {}).some(
      (slotId) => slotId?.trim() && !/^\d+$/.test(slotId.trim())
    )
  ) {
    return { success: false, message: 'Ad slot IDs must contain digits only.' };
  }
  const normalizedSettings: AdSettings = {
    adsense_enabled: settings.adsense_enabled,
    adsense_client_id: publisherId,
    hide_for_vip: settings.hide_for_vip,
    slots: settings.slots || {},
    custom_banner_title: settings.custom_banner_title,
    custom_banner_url: settings.custom_banner_url,
    custom_banner_cta: settings.custom_banner_cta,
  };
  const success = await updateSystemSettings(
    'ad_settings',
    normalizedSettings,
    'Google AdSense publisher ID, ad slot IDs, and custom sponsor banner configuration'
  );
  revalidatePath('/');
  revalidatePath('/remix');
  revalidatePath('/predictions');
  revalidatePath('/pricing');
  revalidatePath('/admin');
  return { success, message: 'Adverts & AdSense settings saved.' };
}

