import type { BookmakerConfig, BookmakerId, BetLeg } from './remix-types';

export const BOOKMAKERS: Record<BookmakerId, BookmakerConfig> = {
  sportybet: {
    id: 'sportybet',
    name: 'SportyBet',
    shortName: 'Sporty',
    accentColor: '#E11D48',
    badgeBg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    baseUrl: 'https://www.sportybet.com/ng/',
    codeExample: 'BC7X9K2M',
    supportsDirectExtract: true,
    supportsDirectCodeMint: false,
    notes: 'Attempts public share-slip lookup; falls back to instant paste parser if rate-limited.',
  },
  '1xbet': {
    id: '1xbet',
    name: '1xBet',
    shortName: '1xBet',
    accentColor: '#0EA5E9',
    badgeBg: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    baseUrl: 'https://1xbet.ng/',
    codeExample: '9X4K2',
    supportsDirectExtract: true,
    supportsDirectCodeMint: false,
    notes: 'Attempts coupon lookup; supports native 1xBet market terminology.',
  },
  bet9ja: {
    id: 'bet9ja',
    name: 'Bet9ja',
    shortName: 'Bet9ja',
    accentColor: '#10B981',
    badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    baseUrl: 'https://web.bet9ja.com/',
    codeExample: 'Z69K4M2',
    supportsDirectExtract: true,
    supportsDirectCodeMint: false,
    notes: 'Supports Bet9ja coupon format and GG/NG + 1X2 market translation.',
  },
  betking: {
    id: 'betking',
    name: 'BetKing',
    shortName: 'BetKing',
    accentColor: '#F59E0B',
    badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    baseUrl: 'https://www.betking.com/',
    codeExample: 'BK8291X',
    supportsDirectExtract: false,
    supportsDirectCodeMint: false,
    notes: 'Protected by anti-bot; use Paste Slip Text or Screenshot OCR for instant import.',
  },
  msport: {
    id: 'msport',
    name: 'MSport',
    shortName: 'MSport',
    accentColor: '#FACC15',
    badgeBg: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
    baseUrl: 'https://www.msport.com/ng/',
    codeExample: 'MS48291',
    supportsDirectExtract: false,
    supportsDirectCodeMint: false,
    notes: 'Protected by anti-bot; use Paste Slip Text or Screenshot OCR for instant import.',
  },
};

export const BOOKMAKER_LIST: BookmakerConfig[] = [
  BOOKMAKERS.sportybet,
  BOOKMAKERS['1xbet'],
  BOOKMAKERS.bet9ja,
  BOOKMAKERS.betking,
  BOOKMAKERS.msport,
];

interface MarketTranslationRule {
  pattern: RegExp;
  translations: Record<BookmakerId, { market: string; selectionPrefix?: string }>;
}

const MARKET_RULES: MarketTranslationRule[] = [
  {
    pattern: /^(btts|gg|both teams to score)/i,
    translations: {
      sportybet: { market: 'GG/NG' },
      '1xbet': { market: 'Both Teams To Score' },
      bet9ja: { market: 'GG / NG' },
      betking: { market: 'Both Teams To Score (GG/NG)' },
      msport: { market: 'GG/NG' },
    },
  },
  {
    pattern: /^(1x2|match result|full time result|winner|straight win)/i,
    translations: {
      sportybet: { market: '1X2' },
      '1xbet': { market: '1X2 (Regular Time)' },
      bet9ja: { market: '1X2' },
      betking: { market: '1X2' },
      msport: { market: '1X2' },
    },
  },
  {
    pattern: /^(over\/under|total goals|o\/u|goals)/i,
    translations: {
      sportybet: { market: 'Over/Under' },
      '1xbet': { market: 'Total' },
      bet9ja: { market: 'Over / Under' },
      betking: { market: 'Total Goals O/U' },
      msport: { market: 'Over/Under' },
    },
  },
  {
    pattern: /^(double chance|dc)/i,
    translations: {
      sportybet: { market: 'Double Chance' },
      '1xbet': { market: 'Double Chance' },
      bet9ja: { market: 'Double Chance' },
      betking: { market: 'Double Chance' },
      msport: { market: 'Double Chance' },
    },
  },
  {
    pattern: /^(draw no bet|dnb)/i,
    translations: {
      sportybet: { market: 'Draw No Bet' },
      '1xbet': { market: 'Draw No Bet' },
      bet9ja: { market: 'DNB' },
      betking: { market: 'Draw No Bet' },
      msport: { market: 'Draw No Bet' },
    },
  },
];

export function translateLegForBookmaker(
  leg: BetLeg,
  target: BookmakerId
): { translatedMarket: string; translatedSelection: string } {
  let translatedMarket = leg.market;
  let translatedSelection = leg.selection;

  for (const rule of MARKET_RULES) {
    if (rule.pattern.test(leg.market)) {
      translatedMarket = rule.translations[target].market;
      break;
    }
  }

  // Normalize common selection aliases per bookmaker
  const sel = leg.selection.trim();
  if (/^(gg|btts\s*-?\s*yes|both teams to score\s*-?\s*yes)$/i.test(sel)) {
    translatedSelection = target === '1xbet' ? 'Yes' : 'GG (Yes)';
  } else if (/^(ng|btts\s*-?\s*no|both teams to score\s*-?\s*no)$/i.test(sel)) {
    translatedSelection = target === '1xbet' ? 'No' : 'NG (No)';
  } else if (/^over\s*(\d+(\.\d+)?)$/i.test(sel)) {
    const line = sel.match(/(\d+(\.\d+)?)/)?.[1] ?? '2.5';
    translatedSelection = target === '1xbet' ? `Total Over (${line})` : `Over ${line}`;
  } else if (/^under\s*(\d+(\.\d+)?)$/i.test(sel)) {
    const line = sel.match(/(\d+(\.\d+)?)/)?.[1] ?? '2.5';
    translatedSelection = target === '1xbet' ? `Total Under (${line})` : `Under ${line}`;
  }

  return { translatedMarket, translatedSelection };
}

export function getSampleSlipLegs(source: BookmakerId = 'sportybet'): BetLeg[] {
  const now = new Date();
  const fmt = (hrs: number) => {
    const d = new Date(now.getTime() + hrs * 3600 * 1000);
    return d.toISOString();
  };

  return [
    {
      id: 'leg-1',
      match: 'Arsenal vs Chelsea',
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
      league: 'Premier League',
      market: '1X2',
      selection: 'Home (1)',
      odds: 1.72,
      kickoffTime: fmt(2),
      sourceBookmaker: source,
      enabled: true,
    },
    {
      id: 'leg-2',
      match: 'Real Madrid vs Sevilla',
      homeTeam: 'Real Madrid',
      awayTeam: 'Sevilla',
      league: 'La Liga',
      market: 'Over/Under',
      selection: 'Over 2.5',
      odds: 1.58,
      kickoffTime: fmt(3),
      sourceBookmaker: source,
      enabled: true,
    },
    {
      id: 'leg-3',
      match: 'Inter Milan vs AC Milan',
      homeTeam: 'Inter Milan',
      awayTeam: 'AC Milan',
      league: 'Serie A',
      market: 'GG/NG',
      selection: 'GG',
      odds: 1.68,
      kickoffTime: fmt(4),
      sourceBookmaker: source,
      enabled: true,
    },
    {
      id: 'leg-4',
      match: 'Bayern Munich vs Dortmund',
      homeTeam: 'Bayern Munich',
      awayTeam: 'Dortmund',
      league: 'Bundesliga',
      market: 'Over/Under',
      selection: 'Over 2.5',
      odds: 1.44,
      kickoffTime: fmt(5),
      sourceBookmaker: source,
      enabled: true,
    },
    {
      id: 'leg-5',
      match: 'PSG vs Marseille',
      homeTeam: 'PSG',
      awayTeam: 'Marseille',
      league: 'Ligue 1',
      market: '1X2',
      selection: 'Home (1)',
      odds: 1.52,
      kickoffTime: fmt(6),
      sourceBookmaker: source,
      enabled: true,
    },
    {
      id: 'leg-6',
      match: 'Liverpool vs Newcastle',
      homeTeam: 'Liverpool',
      awayTeam: 'Newcastle',
      league: 'Premier League',
      market: 'Double Chance',
      selection: '1X',
      odds: 1.18,
      kickoffTime: fmt(7),
      sourceBookmaker: source,
      enabled: true,
    },
    {
      id: 'leg-7',
      match: 'Napoli vs Lazio',
      homeTeam: 'Napoli',
      awayTeam: 'Lazio',
      league: 'Serie A',
      market: '1X2',
      selection: 'Away (2)',
      odds: 3.15,
      kickoffTime: fmt(8),
      sourceBookmaker: source,
      enabled: true,
    },
    {
      id: 'leg-8',
      match: 'Ajax vs Feyenoord',
      homeTeam: 'Ajax',
      awayTeam: 'Feyenoord',
      league: 'Eredivisie',
      market: 'GG/NG',
      selection: 'GG',
      odds: 1.62,
      kickoffTime: fmt(9),
      sourceBookmaker: source,
      enabled: true,
    },
    {
      id: 'leg-9',
      match: 'Benfica vs Porto',
      homeTeam: 'Benfica',
      awayTeam: 'Porto',
      league: 'Primeira Liga',
      market: 'Double Chance',
      selection: '12',
      odds: 1.29,
      kickoffTime: fmt(10),
      sourceBookmaker: source,
      enabled: true,
    },
    {
      id: 'leg-10',
      match: 'Atletico Madrid vs Valencia',
      homeTeam: 'Atletico Madrid',
      awayTeam: 'Valencia',
      league: 'La Liga',
      market: '1X2',
      selection: 'Home (1)',
      odds: 1.48,
      kickoffTime: fmt(11),
      sourceBookmaker: source,
      enabled: true,
    },
  ];
}
