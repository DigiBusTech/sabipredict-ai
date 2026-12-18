import { NextRequest, NextResponse } from 'next/server';
import { BOOKMAKERS, getSampleSlipLegs } from '@/lib/bookmakers';
import { parseSlipText } from '@/lib/remix-engine';
import type { BetLeg, BookmakerId, ExtractionResult } from '@/lib/remix-types';
import { getCurrentUserProfile, getPredictions } from '@/lib/db';
import { getUsageSnapshot } from '@/lib/usage-limits';

async function tryExtractSportyBet(code: string): Promise<{ legs: BetLeg[]; warnings: string[] } | null> {
  const cleanCode = code.trim().toUpperCase();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(`https://www.sportybet.com/api/ng/orders/share/${encodeURIComponent(cleanCode)}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; SabiRemix/1.0)',
      },
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!res.ok) {
      return null;
    }

    const json = await res.json();
    const outcomes = json?.data?.outcomes;
    if (!Array.isArray(outcomes) || outcomes.length === 0) {
      return null;
    }

    const legs: BetLeg[] = outcomes.map((item: any, idx: number) => {
      const home = item?.homeTeamName || item?.homeTeam || 'Home';
      const away = item?.awayTeamName || item?.awayTeam || 'Away';
      const oddsVal = Number(item?.markets?.[0]?.outcomes?.[0]?.odds || item?.odds || 1.5);
      const marketDesc = item?.markets?.[0]?.desc || item?.market || 'Match Market';
      const selectionDesc = item?.markets?.[0]?.outcomes?.[0]?.desc || item?.selection || 'Selection';
      const kickoff = item?.estimateStartTime
        ? new Date(Number(item.estimateStartTime)).toISOString()
        : new Date().toISOString();

      return {
        id: `sp-${cleanCode}-${idx + 1}`,
        match: `${home} vs ${away}`,
        homeTeam: home,
        awayTeam: away,
        league: item?.sport?.category?.tournament?.name || item?.tournament || undefined,
        market: String(marketDesc),
        selection: String(selectionDesc),
        odds: Number.isFinite(oddsVal) && oddsVal >= 1.01 ? oddsVal : 1.5,
        kickoffTime: kickoff,
        sourceBookmaker: 'sportybet',
        enabled: true,
        meta: {
          eventId: item?.eventId ? String(item.eventId) : undefined,
          marketId: item?.markets?.[0]?.id ? String(item.markets[0].id) : undefined,
          specifier: item?.markets?.[0]?.specifier ? String(item.markets[0].specifier) : undefined,
          outcomeId: item?.markets?.[0]?.outcomes?.[0]?.id
            ? String(item.markets[0].outcomes[0].id)
            : undefined,
          sportId: item?.sport?.id ? String(item.sport.id) : 'sr:sport:1',
        },
      };
    });

    return { legs, warnings: [] };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode = body?.mode as 'code' | 'paste' | 'sample' | 'ai-predictions';
    const bookmaker = (body?.bookmaker as BookmakerId) || 'sportybet';
    const bookingCode = typeof body?.bookingCode === 'string' ? body.bookingCode.trim() : '';
    const rawText = typeof body?.rawText === 'string' ? body.rawText : '';

    if (!BOOKMAKERS[bookmaker]) {
      return NextResponse.json({ error: 'Unsupported bookmaker.' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const profile = await getCurrentUserProfile();
    const usage = await getUsageSnapshot(profile);

    if (!usage.limits.features.remix_studio) {
      return NextResponse.json(
        { error: 'Your current plan does not include Remix Studio.', upgradeRequired: true, usage },
        { status: 403 }
      );
    }

    if (mode === 'ai-predictions' && !usage.limits.features.predictions) {
      return NextResponse.json(
        { error: 'Your current plan does not include predictions.', upgradeRequired: true, usage },
        { status: 403 }
      );
    }

    if (mode !== 'sample' && usage.remixesRemaining !== null && usage.remixesRemaining <= 0) {
      return NextResponse.json(
        {
          error: `${usage.limits.label} daily remix limit reached. Upgrade your plan for a higher limit.`,
          upgradeRequired: true,
          usage,
        },
        { status: 429 }
      );
    }

    const respondWithUsage = (payload: ExtractionResult) => {
      const trimmedLegs =
        usage.limits.maxLegs !== null && payload.legs.length > usage.limits.maxLegs
          ? payload.legs.slice(0, usage.limits.maxLegs)
          : payload.legs;

      const extraWarnings =
        usage.limits.maxLegs !== null && payload.legs.length > usage.limits.maxLegs
          ? [
              ...payload.warnings,
              `Your ${usage.limits.label} plan supports up to ${usage.limits.maxLegs} legs per slip (truncated from ${payload.legs.length}).`,
            ]
          : payload.warnings;

      const res = NextResponse.json({
        ...payload,
        legs: trimmedLegs,
        warnings: extraWarnings,
        usage,
      });

      return res;
    };

    if (mode === 'sample') {
      return respondWithUsage({
          success: true,
          method: 'sample',
          sourceBookmaker: bookmaker,
          bookingCode: BOOKMAKERS[bookmaker].codeExample,
          legs: getSampleSlipLegs(bookmaker),
          warnings: ['Loaded 10-leg sample ticket for instant testing.'],
          extractedAt: nowIso,
        }
      );
    }

    if (mode === 'ai-predictions') {
      const todayStr = new Date().toISOString().split('T')[0];
      const approved = await getPredictions({ date: todayStr, status: 'approved', limit: 12 });
      const legs: BetLeg[] = approved.map((p, idx) => ({
        id: `ai-${p.id || idx}`,
        match: `${p.home_team} vs ${p.away_team}`,
        homeTeam: p.home_team,
        awayTeam: p.away_team,
        league: p.league,
        market: p.market,
        selection: p.market,
        odds: Number(p.odds) > 1 ? Number(p.odds) : 1.5,
        kickoffTime: p.match_time || nowIso,
        sourceBookmaker: bookmaker,
        enabled: true,
      }));

      if (legs.length === 0) {
        return NextResponse.json(
          {
            success: false,
            method: 'ai-predictions',
            sourceBookmaker: bookmaker,
            legs: [],
            warnings: ['No approved AI predictions found for today yet. Try loading the sample slip or pasting games.'],
            extractedAt: nowIso,
            fallbackRequired: true,
          } satisfies ExtractionResult,
          { status: 200 }
        );
      }

      return respondWithUsage({
          success: true,
          method: 'ai-predictions',
          sourceBookmaker: bookmaker,
          legs,
          warnings: [`Imported ${legs.length} approved AI picks from today's feed.`],
          extractedAt: nowIso,
        }
      );
    }

    if (mode === 'paste') {
      const legs = parseSlipText(rawText, bookmaker);
      if (legs.length === 0) {
        return NextResponse.json(
          {
            success: false,
            method: 'paste-parser',
            sourceBookmaker: bookmaker,
            legs: [],
            warnings: [
              'Could not detect match lines. Use one match per line, e.g. "Arsenal vs Chelsea | 1X2 | Home (1) @ 1.72".',
            ],
            extractedAt: nowIso,
            fallbackRequired: true,
          } satisfies ExtractionResult,
          { status: 200 }
        );
      }

      return respondWithUsage({
          success: true,
          method: 'paste-parser',
          sourceBookmaker: bookmaker,
          legs,
          warnings: [],
          extractedAt: nowIso,
        }
      );
    }

    // mode === 'code'
    if (!bookingCode) {
      return NextResponse.json({ error: 'Please enter a booking code.' }, { status: 400 });
    }

    if (bookmaker === 'sportybet') {
      const sportyResult = await tryExtractSportyBet(bookingCode);
      if (sportyResult && sportyResult.legs.length > 0) {
        return respondWithUsage({
            success: true,
            method: 'bookmaker-api',
            sourceBookmaker: 'sportybet',
            bookingCode: bookingCode.toUpperCase(),
            legs: sportyResult.legs,
            warnings: sportyResult.warnings,
            extractedAt: nowIso,
          }
        );
      }
    }

    // Graceful, honest fallback when bookmaker blocks automated lookup or has no public endpoint
    return NextResponse.json({
      success: false,
      method: 'bookmaker-api',
      sourceBookmaker: bookmaker,
      bookingCode: bookingCode.toUpperCase(),
      legs: [],
      warnings: [
        `${BOOKMAKERS[bookmaker].name} blocked or did not return public slip JSON for code "${bookingCode.toUpperCase()}".`,
        'Use the "Paste Slip Text" tab to paste copied matches from your betslip or Telegram/X, or click "Load Sample 10-Leg Slip" to test the remix engine.',
      ],
      extractedAt: nowIso,
      fallbackRequired: true,
    } satisfies ExtractionResult);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to extract slip.' },
      { status: 500 }
    );
  }
}
