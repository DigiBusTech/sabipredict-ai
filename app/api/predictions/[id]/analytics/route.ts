import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserProfile, getPredictionById, getSystemSettings } from '@/lib/db';
import { fetchMatchAnalytics, getEmptyAnalytics } from '@/lib/analytics-service';
import { DataProviderSettings } from '@/lib/types';
import { getUserPlanEntitlements } from '@/lib/plan-entitlements';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const profile = await getCurrentUserProfile();
    if (!getUserPlanEntitlements(profile).features.match_analytics) {
      return NextResponse.json(
        { success: false, error: 'Your current plan does not include match analytics.', upgradeRequired: true },
        { status: 403 }
      );
    }

    const prediction = await getPredictionById(id);

    if (!prediction) {
      return NextResponse.json(
        { success: false, error: 'Prediction not found' },
        { status: 404 }
      );
    }

    const providerSettings = await getSystemSettings<DataProviderSettings>('data_provider_settings');
    const apiKey =
      providerSettings?.sportsmonks_api_key?.trim() ||
      process.env.SPORTSMONKS_API_KEY?.trim();

    const analytics = await fetchMatchAnalytics(prediction, apiKey);

    return NextResponse.json({
      success: true,
      data: analytics,
    });
  } catch (error: any) {
    console.error(`[VIP Analytics API Error]:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to resolve match analytics',
        data: getEmptyAnalytics(),
      },
      { status: 500 }
    );
  }
}
