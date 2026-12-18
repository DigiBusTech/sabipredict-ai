import { NextRequest, NextResponse } from 'next/server';
import type { BetLeg, BookmakerId, ExtractionResult } from '@/lib/remix-types';
import { BOOKMAKERS } from '@/lib/bookmakers';
import { getCurrentUserProfile } from '@/lib/db';
import { buildUsageCookieHeader, getUsageSnapshot } from '@/lib/usage-limits';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64 : '';
    const mimeType = typeof body?.mimeType === 'string' ? body.mimeType : 'image/png';
    const bookmaker = (body?.bookmaker as BookmakerId) || 'sportybet';

    if (!BOOKMAKERS[bookmaker]) {
      return NextResponse.json({ error: 'Unsupported bookmaker.' }, { status: 400 });
    }
    if (!imageBase64) {
      return NextResponse.json({ error: 'No image data provided.' }, { status: 400 });
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    const nowIso = new Date().toISOString();
    const profile = await getCurrentUserProfile();
    const usage = await getUsageSnapshot(profile);

    if (!usage.limits.features.screenshot_ocr) {
      return NextResponse.json(
        { error: 'Your current plan does not include Screenshot OCR.', upgradeRequired: true, usage },
        { status: 403 }
      );
    }

    if (usage.ocrRemaining !== null && usage.ocrRemaining <= 0) {
      return NextResponse.json(
        {
          error: `${usage.limits.label} daily Screenshot OCR limit reached. Upgrade your plan for a higher limit.`,
          upgradeRequired: true,
          usage,
        },
        { status: 429 }
      );
    }

    if (!geminiKey) {
      return NextResponse.json(
        {
          success: false,
          method: 'paste-parser',
          sourceBookmaker: bookmaker,
          legs: [],
          warnings: [
            'Screenshot OCR requires GEMINI_API_KEY in your .env.local environment.',
            'Add GEMINI_API_KEY=your_key to enable instant slip screenshot parsing, or use "Paste Slip Text" right now.',
          ],
          extractedAt: nowIso,
          fallbackRequired: true,
        } satisfies ExtractionResult,
        { status: 200 }
      );
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const prompt = `Extract every football/sports bet leg from this ${BOOKMAKERS[bookmaker].name} bet slip screenshot.
Return ONLY a valid JSON array of objects with these exact keys:
- "homeTeam": string
- "awayTeam": string
- "market": string (e.g. "1X2", "Over/Under", "GG/NG", "Double Chance", "Draw No Bet")
- "selection": string (e.g. "Home (1)", "Over 2.5", "GG", "1X")
- "odds": number (decimal odds, e.g. 1.72)

Do not include markdown fences or extra commentary.`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        {
          success: false,
          method: 'paste-parser',
          sourceBookmaker: bookmaker,
          legs: [],
          warnings: ['Vision OCR request failed. Try a clearer screenshot or paste the slip text.'],
          extractedAt: nowIso,
          fallbackRequired: true,
        } satisfies ExtractionResult,
        { status: 200 }
      );
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    const parsed = JSON.parse(rawText);

    if (!Array.isArray(parsed) || parsed.length === 0) {
      return NextResponse.json(
        {
          success: false,
          method: 'paste-parser',
          sourceBookmaker: bookmaker,
          legs: [],
          warnings: ['No bet legs detected in the uploaded image. Try cropping closer to the match list.'],
          extractedAt: nowIso,
          fallbackRequired: true,
        } satisfies ExtractionResult,
        { status: 200 }
      );
    }

    const legs: BetLeg[] = parsed.map((item: any, idx: number) => {
      const home = String(item?.homeTeam || 'Home').trim();
      const away = String(item?.awayTeam || 'Away').trim();
      const oddsVal = Number(item?.odds);
      return {
        id: `ocr-${Date.now()}-${idx + 1}`,
        match: `${home} vs ${away}`,
        homeTeam: home,
        awayTeam: away,
        market: String(item?.market || 'Match Market'),
        selection: String(item?.selection || 'Selection'),
        odds: Number.isFinite(oddsVal) && oddsVal >= 1.01 ? oddsVal : 1.5,
        kickoffTime: nowIso,
        sourceBookmaker: bookmaker,
        enabled: true,
      };
    });

    const allowedLegs =
      usage.limits.maxLegs !== null ? legs.slice(0, usage.limits.maxLegs) : legs;
    const warnings = [
      `Extracted ${allowedLegs.length} legs from screenshot.`,
      ...(allowedLegs.length < legs.length
        ? [`Your ${usage.limits.label} plan supports up to ${usage.limits.maxLegs} legs per slip. Extra legs were removed.`]
        : []),
    ];

    const nextUsage = {
      ...usage,
      ocrUsed: usage.ocrUsed + 1,
      ocrRemaining:
        usage.limits.dailyOcr === null
          ? null
          : Math.max(0, usage.limits.dailyOcr - (usage.ocrUsed + 1)),
    };

    const resOut = NextResponse.json({
      success: true,
      method: 'paste-parser',
      sourceBookmaker: bookmaker,
      legs: allowedLegs,
      warnings,
      extractedAt: nowIso,
      usage: nextUsage,
    });

    const cookie = buildUsageCookieHeader(nextUsage);
    resOut.cookies.set(cookie.name, cookie.value, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: cookie.maxAge,
    });
    return resOut;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to parse screenshot.' },
      { status: 500 }
    );
  }
}
