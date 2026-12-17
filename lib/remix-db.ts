import { createAdminClient } from '@/utils/supabase/admin';
import type { GeneratedBookmakerTicket } from './remix-types';

// In-memory fallback cache so SRX-XXXX share codes work even before running remix_schema.sql
const globalForRemix = globalThis as unknown as {
  __sabiremixTickets?: Map<string, GeneratedBookmakerTicket>;
};

const memoryStore = globalForRemix.__sabiremixTickets ?? new Map<string, GeneratedBookmakerTicket>();
globalForRemix.__sabiremixTickets = memoryStore;

export async function saveRemixedTicket(
  ticket: GeneratedBookmakerTicket,
  stake = 1000
): Promise<void> {
  const code = ticket.sabiremixCode.toUpperCase();
  memoryStore.set(code, ticket);

  try {
    const supabase = createAdminClient();
    await supabase.from('remixed_tickets').upsert(
      {
        sabiremix_code: code,
        label: ticket.label,
        target_bookmaker: ticket.targetBookmaker,
        combined_odds: ticket.combinedOdds,
        estimated_payout: ticket.estimatedPayout,
        stake,
        legs: ticket.legs,
        share_text: ticket.shareText,
      },
      { onConflict: 'sabiremix_code' }
    );
  } catch {
    // Graceful fallback: memoryStore already holds the ticket for this server instance
  }
}

export async function getRemixedTicketByCode(
  code: string
): Promise<GeneratedBookmakerTicket | null> {
  const clean = code.trim().toUpperCase();
  if (!clean) return null;

  const cached = memoryStore.get(clean);
  if (cached) return cached;

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('remixed_tickets')
      .select('*')
      .eq('sabiremix_code', clean)
      .single();

    if (error || !data) return null;

    const ticket: GeneratedBookmakerTicket = {
      ticketId: data.id,
      label: data.label,
      targetBookmaker: data.target_bookmaker,
      sabiremixCode: data.sabiremix_code,
      nativeBookmakerCode: null,
      nativeCodeStatus: 'manual-checklist',
      combinedOdds: Number(data.combined_odds),
      estimatedPayout: Number(data.estimated_payout),
      legs: Array.isArray(data.legs) ? data.legs : [],
      shareText: data.share_text || '',
      bookmakerUrl: '',
      generatedAt: data.created_at,
    };

    memoryStore.set(clean, ticket);
    return ticket;
  } catch {
    return null;
  }
}
