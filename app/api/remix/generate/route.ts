import { NextRequest, NextResponse } from 'next/server';
import { BOOKMAKERS, translateLegForBookmaker } from '@/lib/bookmakers';
import { calculateCombinedOdds, generateSabiRemixCode } from '@/lib/remix-engine';
import { saveRemixedTicket } from '@/lib/remix-db';
import type { BetLeg, BookmakerId, GeneratedBookmakerTicket } from '@/lib/remix-types';

interface IncomingTicket {
  id: string;
  label: string;
  legs: BetLeg[];
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const targetBookmaker = (body?.targetBookmaker as BookmakerId) || 'sportybet';
    const stake = Number(body?.stakePerTicket) > 0 ? Number(body.stakePerTicket) : 1000;
    const tickets = (body?.tickets as IncomingTicket[]) || [];

    if (!BOOKMAKERS[targetBookmaker]) {
      return NextResponse.json({ error: 'Invalid target bookmaker.' }, { status: 400 });
    }
    if (!Array.isArray(tickets) || tickets.length === 0) {
      return NextResponse.json({ error: 'No tickets provided to generate.' }, { status: 400 });
    }

    const bookie = BOOKMAKERS[targetBookmaker];
    const generatedAt = new Date().toISOString();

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

        const shareText = [
          `[${bookie.name} Remix • ${sabiremixCode}] ${ticket.label}`,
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
          nativeBookmakerCode: null,
          nativeCodeStatus: 'manual-checklist',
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

    return NextResponse.json({
      success: true,
      targetBookmaker,
      generatedAt,
      tickets: results,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate remixed tickets.' },
      { status: 500 }
    );
  }
}
