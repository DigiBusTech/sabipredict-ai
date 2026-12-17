import { NextRequest, NextResponse } from 'next/server';
import { getRemixedTicketByCode } from '@/lib/remix-db';
import { BOOKMAKERS } from '@/lib/bookmakers';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const ticket = await getRemixedTicketByCode(code);

  if (!ticket) {
    return NextResponse.json(
      { error: `No SabiRemix ticket found for code "${code.toUpperCase()}".` },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    ticket: {
      ...ticket,
      bookmakerUrl: ticket.bookmakerUrl || BOOKMAKERS[ticket.targetBookmaker]?.baseUrl || '',
    },
  });
}
