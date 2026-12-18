import { NextRequest, NextResponse } from 'next/server';
import { BOOKMAKERS, translateLegForBookmaker } from '@/lib/bookmakers';
import { calculateCombinedOdds, generateSabiRemixCode } from '@/lib/remix-engine';
import { saveRemixedTicket } from '@/lib/remix-db';
import type { BetLeg, BookmakerId, GeneratedBookmakerTicket } from '@/lib/remix-types';
import { getCurrentUserProfile } from '@/lib/db';
import { buildUsageCookieHeader, getUsageSnapshot } from '@/lib/usage-limits';

interface IncomingTicket {
  id: string;
  label: string;
  legs: BetLeg[];
}

async function tryMintSportyBetCode(legs: BetLeg[]): Promise<string | null> {
  const allHaveMeta =
    legs.length > 0 &&
    legs.every((l) => l.meta?.eventId && l.meta?.marketId && l.meta?.outcomeId);
  if (!allHaveMeta) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const selections = legs.map((l) => ({
      eventId: l.meta!.eventId,
      marketId: l.meta!.marketId,
      specifier: l.meta!.specifier || '',
      outcomeId: l.meta!.outcomeId,
      sportId: l.meta!.sportId || 'sr:sport:1',
    }));

    const res = await fetch('https://www.sportybet.com/api/ng/orders/share', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Client-Id': 'web',
        Platform: 'web',
        Operid: '2',
        Origin: 'https://www.sportybet.com',
        Referer: 'https://www.sportybet.com/ng/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      body: JSON.stringify({ selections }),
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!res.ok) return null;
    const json = await res.json();
    const code = json?.data?.shareCode;
    return typeof code === 'string' && code.trim().length > 0 ? code.trim().toUpperCase() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const targetBookmaker = (body?.targetBookmaker as BookmakerId) || 'sportybet';
    const stake = Number(body?.stakePerTicket) > 0 ? Number(body.stakePerTicket) : 1000;
    const tickets = (body?.tickets as IncomingTicket[]) || [];

    if (!Array.isArray(tickets) || tickets.length === 0 || tickets.some((ticket) => !ticket || !Array.isArray(ticket.legs))) {
      return NextResponse.json({ error: 'No valid tickets provided to generate.' }, { status: 400 });
    }

    if (!BOOKMAKERS[targetBookmaker]) {
      return NextResponse.json({ error: 'Invalid target bookmaker.' }, { status: 400 });
    }

    const profile = await getCurrentUserProfile();
    const usage = await getUsageSnapshot(profile);
    if (!usage.limits.features.remix_studio) {
      return NextResponse.json(
        { error: 'Your current plan does not include Remix Studio.', upgradeRequired: true },
        { status: 403 }
      );
    }
    if (usage.remixesRemaining !== null && usage.remixesRemaining <= 0) {
      return NextResponse.json(
        { error: `${usage.limits.label} daily remix limit reached.`, upgradeRequired: true, usage },
        { status: 429 }
      );
    }
    if (tickets.length > usage.limits.maxSplits) {
      return NextResponse.json(
        {
          error: `Your plan supports splitting into up to ${usage.limits.maxSplits} slips.`,
          upgradeRequired: true,
        },
        { status: 403 }
      );
    }
    const maxLegs = usage.limits.maxLegs;
    if (maxLegs !== null && tickets.some((ticket) => ticket.legs.length > maxLegs)) {
      return NextResponse.json(
        {
          error: `Your plan supports up to ${maxLegs} legs per slip.`,
          upgradeRequired: true,
        },
        { status: 403 }
      );
    }

    const bookie = BOOKMAKERS[targetBookmaker];
    const generatedAt = new Date().toISOString();
    const nextUsage = {
      ...usage,
      remixesUsed: usage.remixesUsed + 1,
      remixesRemaining:
        usage.limits.dailyRemixes === null
          ? null
          : Math.max(0, usage.limits.dailyRemixes - (usage.remixesUsed + 1)),
    };

    const results: GeneratedBookmakerTicket[] = await Promise.all(
      tickets.map(async (ticket) => {
        const translatedLegs = ticket.legs.map((leg) => {
          const { translatedMarket, translatedSelection } = translateLegForBookmaker(leg, targetBookmaker);
          return {
            ...leg,
            translatedMarket,
            translatedSelection,
          };
        });

        const combinedOdds = calculateCombinedOdds(translatedLegs);
        const estimatedPayout = Number((combinedOdds * stake).toFixed(2));
        const sabiremixCode = generateSabiRemixCode(targetBookmaker);

        const lines = translatedLegs.map(
          (l, idx) =>
            `${idx + 1}. ${l.match} — ${l.translatedMarket}: ${l.translatedSelection} @ ${l.odds.toFixed(2)}`
        );

        const nativeBookmakerCode =
          targetBookmaker === 'sportybet' ? await tryMintSportyBetCode(ticket.legs) : null;
        const nativeCodeStatus = nativeBookmakerCode ? 'minted' : 'manual-checklist';

        const shareText = [
          `[${bookie.name} Remix • ${nativeBookmakerCode ? `Code: ${nativeBookmakerCode}` : sabiremixCode}] ${ticket.label}`,
          `Legs: ${translatedLegs.length} | Combined Odds: ${combinedOdds.toFixed(2)}x | Est. Payout (₦${stake.toLocaleString()}): ₦${estimatedPayout.toLocaleString()}`,
          '---',
          ...lines,
          '---',
          `Verify live odds on ${bookie.name} before placing (${new Date(generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}).`,
        ].join('\n');

        const generated: GeneratedBookmakerTicket = {
          ticketId: ticket.id,
          label: ticket.label,
          targetBookmaker,
          sabiremixCode,
          nativeBookmakerCode,
          nativeCodeStatus,
          combinedOdds,
          estimatedPayout,
          legs: translatedLegs,
          shareText,
          bookmakerUrl: bookie.baseUrl,
          generatedAt,
        };

        await saveRemixedTicket(generated, stake);
        return generated;
      })
    );

    const response = NextResponse.json({
      success: true,
      targetBookmaker,
      generatedAt,
      tickets: results,
      usage: nextUsage,
    });
    const cookie = buildUsageCookieHeader(nextUsage);
    response.cookies.set(cookie.name, cookie.value, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: cookie.maxAge,
    });
    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate remixed tickets.' },
      { status: 500 }
    );
  }
}
