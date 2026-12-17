import type {
  BetLeg,
  BookmakerId,
  RemixedTicket,
  SplitStrategy,
  TrimFilterOptions,
} from './remix-types';

export function calculateCombinedOdds(legs: BetLeg[]): number {
  if (legs.length === 0) return 0;
  const prod = legs.reduce((acc, leg) => acc * (Number(leg.odds) > 0 ? Number(leg.odds) : 1), 1);
  return Number(prod.toFixed(2));
}

export function classifyRiskTier(combinedOdds: number): RemixedTicket['riskTier'] {
  if (combinedOdds <= 3.5) return 'Low Risk';
  if (combinedOdds <= 12) return 'Balanced';
  if (combinedOdds <= 45) return 'High Risk';
  return 'Longshot';
}

export function buildRemixedTicket(
  id: string,
  label: string,
  legs: BetLeg[],
  stake = 1000
): RemixedTicket {
  const combinedOdds = calculateCombinedOdds(legs);
  const impliedProbability = combinedOdds > 0 ? Number(((1 / combinedOdds) * 100).toFixed(2)) : 0;
  const estimatedPayout = Number((combinedOdds * stake).toFixed(2));
  return {
    id,
    label,
    legs,
    combinedOdds,
    impliedProbability,
    estimatedPayout,
    riskTier: classifyRiskTier(combinedOdds),
  };
}

/**
 * Apply position-based, odds-based, and random trimming rules to an ordered list of legs.
 */
export function trimAndFilterLegs(legs: BetLeg[], options: TrimFilterOptions): BetLeg[] {
  let result = legs.filter((l) => l.enabled !== false);

  // 1. Odds floor & cap
  if (options.minOddsFloor != null && options.minOddsFloor > 1) {
    result = result.filter((l) => l.odds >= options.minOddsFloor!);
  }
  if (options.maxOddsCap != null && options.maxOddsCap > 1) {
    result = result.filter((l) => l.odds <= options.maxOddsCap!);
  }

  // 2. Position-based trimming
  if (options.dropTop && options.dropTop > 0 && result.length > options.dropTop) {
    result = result.slice(options.dropTop);
  }
  if (options.dropBottom && options.dropBottom > 0 && result.length > options.dropBottom) {
    result = result.slice(0, result.length - options.dropBottom);
  }
  if (options.dropMiddle && options.dropMiddle > 0 && result.length > options.dropMiddle) {
    const start = Math.floor((result.length - options.dropMiddle) / 2);
    result = [...result.slice(0, start), ...result.slice(start + options.dropMiddle)];
  }

  // 3. Keep safest K or highest K
  if (options.keepSafestK && options.keepSafestK > 0 && result.length > options.keepSafestK) {
    result = [...result].sort((a, b) => a.odds - b.odds).slice(0, options.keepSafestK);
  }
  if (options.keepHighestK && options.keepHighestK > 0 && result.length > options.keepHighestK) {
    result = [...result].sort((a, b) => b.odds - a.odds).slice(0, options.keepHighestK);
  }

  // 4. Random reduction (drop N or keep target K)
  const targetKeep =
    options.randomKeepCount && options.randomKeepCount > 0
      ? Math.min(options.randomKeepCount, result.length)
      : options.randomDropCount && options.randomDropCount > 0
      ? Math.max(1, result.length - options.randomDropCount)
      : null;

  if (targetKeep !== null && targetKeep < result.length) {
    result = weightedSampleWithoutReplacement(result, targetKeep, options.weightedRandom ?? 'none');
  }

  return result;
}

function weightedSampleWithoutReplacement(
  items: BetLeg[],
  count: number,
  mode: 'none' | 'prefer-low-odds' | 'prefer-high-odds'
): BetLeg[] {
  const pool = [...items];
  const chosen: BetLeg[] = [];

  while (chosen.length < count && pool.length > 0) {
    const weights = pool.map((leg) => {
      if (mode === 'prefer-low-odds') return 1 / Math.max(leg.odds, 1.01);
      if (mode === 'prefer-high-odds') return Math.max(leg.odds, 1.01);
      return 1;
    });

    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * totalWeight;
    let idx = 0;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    chosen.push(pool.splice(idx, 1)[0]);
  }

  return chosen;
}

/**
 * Split an array of legs into 2 or 3 separate tickets using sequential, alternating, or odds-balanced strategies.
 */
export function splitLegsIntoTickets(
  legs: BetLeg[],
  ticketCount: 1 | 2 | 3,
  strategy: SplitStrategy,
  stakePerTicket = 1000
): RemixedTicket[] {
  const active = legs.filter((l) => l.enabled !== false);
  if (active.length === 0) return [];
  if (ticketCount === 1 || active.length === 1) {
    return [buildRemixedTicket('ticket-1', 'Remixed Ticket #1', active, stakePerTicket)];
  }

  const actualBuckets = Math.min(ticketCount, active.length);
  const buckets: BetLeg[][] = Array.from({ length: actualBuckets }, () => []);

  if (strategy === 'sequential') {
    const baseSize = Math.floor(active.length / actualBuckets);
    const remainder = active.length % actualBuckets;
    let cursor = 0;
    for (let i = 0; i < actualBuckets; i++) {
      const size = baseSize + (i < remainder ? 1 : 0);
      buckets[i] = active.slice(cursor, cursor + size);
      cursor += size;
    }
  } else if (strategy === 'alternating') {
    active.forEach((leg, idx) => {
      buckets[idx % actualBuckets].push(leg);
    });
  } else {
    // 'balanced-odds': greedy log-odds bin packing (assign highest odds first to bucket with lowest current product)
    const sorted = [...active].sort((a, b) => b.odds - a.odds);
    const bucketOdds = Array.from({ length: actualBuckets }, () => 1);
    for (const leg of sorted) {
      let minIdx = 0;
      for (let i = 1; i < actualBuckets; i++) {
        if (bucketOdds[i] < bucketOdds[minIdx]) {
          minIdx = i;
        }
      }
      buckets[minIdx].push(leg);
      bucketOdds[minIdx] *= leg.odds;
    }
  }

  return buckets.map((bucketLegs, idx) =>
    buildRemixedTicket(`ticket-${idx + 1}`, `Remixed Slip #${idx + 1}`, bucketLegs, stakePerTicket)
  );
}

/**
 * Deterministic fallback parser for pasted slip text from WhatsApp, Telegram, or copied bookmaker slips.
 * Handles formats like:
 * - "Arsenal vs Chelsea | 1X2 | Home (1) @ 1.72"
 * - "Real Madrid - Sevilla - Over 2.5 - 1.58"
 * - "Inter Milan v AC Milan: GG (1.68)"
 */
export function parseSlipText(rawText: string, sourceBookmaker: BookmakerId = 'sportybet'): BetLeg[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 4);

  const legs: BetLeg[] = [];
  const nowIso = new Date().toISOString();

  lines.forEach((line, index) => {
    // Extract odds (e.g. @ 1.72, (1.72), or trailing decimal like 1.72)
    const oddsMatch =
      line.match(/@\s*(\d+(?:\.\d+)?)/) ||
      line.match(/\((\d+\.\d+)\)/) ||
      line.match(/\b(\d+\.\d{2,3})\b(?=\s*$)/);
    const odds = oddsMatch ? parseFloat(oddsMatch[1]) : 1.5;

    // Clean odds token out to parse match & market
    const withoutOdds = line
      .replace(/@\s*\d+(?:\.\d+)?/, '')
      .replace(/\(\d+\.\d+\)/, '')
      .replace(/\b\d+\.\d{2,3}\s*$/, '')
      .trim();

    // Split by pipe, tab, or " - " / " : "
    const parts = withoutOdds
      .split(/\s*\|\s*|\t+|\s+-\s+|\s*:\s+/)
      .map((p) => p.trim())
      .filter(Boolean);

    const matchPart = parts[0] || withoutOdds;
    const vsSplit = matchPart.split(/\s+(?:vs?\.?|versus)\s+/i);
    const homeTeam = vsSplit[0]?.trim() || matchPart;
    const awayTeam = vsSplit[1]?.trim() || 'Opponent';
    const match = vsSplit.length >= 2 ? `${homeTeam} vs ${awayTeam}` : matchPart;

    let market = 'Match Market';
    let selection = 'Selection';

    if (parts.length >= 3) {
      market = parts[1];
      selection = parts[2];
    } else if (parts.length === 2) {
      selection = parts[1];
      if (/gg|ng|btts/i.test(selection)) market = 'GG/NG';
      else if (/over|under/i.test(selection)) market = 'Over/Under';
      else if (/1x|x2|12|double/i.test(selection)) market = 'Double Chance';
      else if (/home|away|draw|\b1\b|\b2\b|\bx\b/i.test(selection)) market = '1X2';
    }

    if (match.length >= 3) {
      legs.push({
        id: `parsed-${Date.now()}-${index + 1}`,
        match,
        homeTeam,
        awayTeam,
        market,
        selection,
        odds: Number.isFinite(odds) && odds >= 1.01 ? odds : 1.5,
        kickoffTime: nowIso,
        sourceBookmaker,
        enabled: true,
      });
    }
  });

  return legs;
}

export function generateSabiRemixCode(targetBookmaker: BookmakerId): string {
  const prefixMap: Record<BookmakerId, string> = {
    sportybet: 'SRX-SP',
    '1xbet': 'SRX-1X',
    bet9ja: 'SRX-B9',
    betking: 'SRX-BK',
    msport: 'SRX-MS',
  };
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefixMap[targetBookmaker]}-${rand}`;
}
