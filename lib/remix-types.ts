export type BookmakerId = 'sportybet' | '1xbet' | 'bet9ja' | 'betking' | 'msport';

export interface BookmakerConfig {
  id: BookmakerId;
  name: string;
  shortName: string;
  accentColor: string;
  badgeBg: string;
  baseUrl: string;
  codeExample: string;
  supportsDirectExtract: boolean;
  supportsDirectCodeMint: boolean;
  notes: string;
}

export interface BetLeg {
  id: string;
  match: string;
  homeTeam: string;
  awayTeam: string;
  league?: string;
  market: string;
  selection: string;
  odds: number;
  kickoffTime: string;
  sourceBookmaker?: BookmakerId;
  enabled?: boolean;
  meta?: {
    eventId?: string;
    marketId?: string;
    specifier?: string;
    outcomeId?: string;
    sportId?: string;
  };
}

export type SplitStrategy = 'sequential' | 'alternating' | 'balanced-odds';

export interface TrimFilterOptions {
  dropTop?: number;
  dropMiddle?: number;
  dropBottom?: number;
  randomDropCount?: number;
  randomKeepCount?: number;
  weightedRandom?: 'none' | 'prefer-low-odds' | 'prefer-high-odds';
  maxOddsCap?: number | null;
  minOddsFloor?: number | null;
  keepSafestK?: number | null;
  keepHighestK?: number | null;
}

export interface RemixedTicket {
  id: string;
  label: string;
  legs: BetLeg[];
  combinedOdds: number;
  impliedProbability: number;
  estimatedPayout: number;
  riskTier: 'Low Risk' | 'Balanced' | 'High Risk' | 'Longshot';
}

export interface ExtractionResult {
  success: boolean;
  method: 'bookmaker-api' | 'paste-parser' | 'sample' | 'ai-predictions';
  sourceBookmaker: BookmakerId;
  bookingCode?: string;
  legs: BetLeg[];
  warnings: string[];
  extractedAt: string;
  fallbackRequired?: boolean;
}

export interface GeneratedBookmakerTicket {
  ticketId: string;
  label: string;
  targetBookmaker: BookmakerId;
  sabiremixCode: string;
  nativeBookmakerCode: string | null;
  nativeCodeStatus: 'minted' | 'manual-checklist';
  combinedOdds: number;
  estimatedPayout: number;
  legs: Array<BetLeg & { translatedMarket: string; translatedSelection: string }>;
  shareText: string;
  bookmakerUrl: string;
  generatedAt: string;
}
