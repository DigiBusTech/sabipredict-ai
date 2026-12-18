import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserProfile, getPredictions, insertPredictions } from '@/lib/db';
import { PredictionStatus, PredictionTier } from '@/lib/types';
import { getRequestLocale } from '@/lib/i18n/server';
import { getUserPlanEntitlements } from '@/lib/plan-entitlements';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || undefined;
    const status = (searchParams.get('status') as PredictionStatus | 'all') || 'approved';
    const tier = (searchParams.get('tier') as PredictionTier | 'all') || 'all';
    const profile = await getCurrentUserProfile();
    const entitlements = getUserPlanEntitlements(profile);
    const canViewFree = entitlements.features.predictions;
    const canViewVip = entitlements.features.vip_lounge;

    if (!canViewFree && !canViewVip) {
      return NextResponse.json(
        { success: false, error: 'Your current plan does not include predictions.', upgradeRequired: true },
        { status: 403 }
      );
    }

    if (tier === 'vip' && !canViewVip) {
      return NextResponse.json(
        { success: false, error: 'Your current plan does not include VIP Lounge access.', upgradeRequired: true },
        { status: 403 }
      );
    }
    if (tier === 'free' && !canViewFree) {
      return NextResponse.json(
        { success: false, error: 'Your current plan does not include free predictions.', upgradeRequired: true },
        { status: 403 }
      );
    }

    const allowedTier =
      tier === 'all'
        ? canViewFree && canViewVip
          ? 'all'
          : canViewVip
            ? 'vip'
            : 'free'
        : tier;

    const predictions = await getPredictions({
      date,
      status,
      tier: allowedTier,
      locale: await getRequestLocale(),
    });

    return NextResponse.json({
      success: true,
      count: predictions.length,
      data: predictions,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch predictions' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.home_team || !body.away_team || !body.market) {
      return NextResponse.json(
        { success: false, error: 'home_team, away_team, and market are required' },
        { status: 400 }
      );
    }

    const prediction = {
      id: crypto.randomUUID(),
      fixture_id: body.fixture_id || `fixture-${Date.now()}`,
      home_team: body.home_team,
      away_team: body.away_team,
      league: body.league || 'International',
      country: body.country || 'International',
      market: body.market,
      odds: Number(body.odds || 1.8),
      confidence_score: Number(body.confidence_score || 75),
      ai_analysis: body.ai_analysis || 'AI evaluation pending.',
      tier: body.tier || 'free',
      status: body.status || 'pending',
      prediction_outcome: 'Pending' as const,
      match_date: body.match_date || new Date().toISOString().split('T')[0],
      match_time: body.match_time || new Date().toISOString(),
    };

    await insertPredictions([prediction]);

    return NextResponse.json({
      success: true,
      message: 'Prediction created successfully',
      data: prediction,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create prediction' },
      { status: 500 }
    );
  }
}

