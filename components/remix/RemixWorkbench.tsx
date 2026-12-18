'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Scissors,
  Shuffle,
  SlidersHorizontal,
  Copy,
  Check,
  ExternalLink,
  AlertTriangle,
  Sparkles,
  Trash2,
  RotateCcw,
  Layers,
  ArrowRight,
  ClipboardPaste,
  Ticket,
  ImagePlus,
  Share2,
  Crown,
} from 'lucide-react';
import { BOOKMAKERS, BOOKMAKER_LIST, translateLegForBookmaker } from '@/lib/bookmakers';
import { splitLegsIntoTickets, trimAndFilterLegs } from '@/lib/remix-engine';
import BookmakerBridgeModal from '@/components/remix/BookmakerBridgeModal';
import type { UsageSnapshot } from '@/lib/usage-limits';
import type {
  BetLeg,
  BookmakerId,
  ExtractionResult,
  GeneratedBookmakerTicket,
  SplitStrategy,
  TrimFilterOptions,
} from '@/lib/remix-types';

const DEFAULT_PASTE_EXAMPLE = `Arsenal vs Chelsea | 1X2 | Home (1) @ 1.72
Real Madrid vs Sevilla | Over/Under | Over 2.5 @ 1.58
Inter Milan vs AC Milan | GG/NG | GG @ 1.68
Bayern Munich vs Dortmund | Over/Under | Over 2.5 @ 1.44
PSG vs Marseille | 1X2 | Home (1) @ 1.52
Napoli vs Lazio | 1X2 | Away (2) @ 3.15`;

export default function RemixWorkbench({
  initialSharedCode,
}: {
  initialSharedCode?: string;
} = {}) {
  // Source & Extraction state
  const [inputMode, setInputMode] = useState<'code' | 'paste' | 'ocr'>('code');
  const [sourceBookmaker, setSourceBookmaker] = useState<BookmakerId>('sportybet');
  const [bookingCode, setBookingCode] = useState('');
  const [pasteText, setPasteText] = useState(DEFAULT_PASTE_EXAMPLE);
  const [loadingExtract, setLoadingExtract] = useState(false);
  const [extractWarnings, setExtractWarnings] = useState<string[]>([]);
  const [extractedAt, setExtractedAt] = useState<string | null>(null);

  // Normalized legs state
  const [baseLegs, setBaseLegs] = useState<BetLeg[]>([]);

  // Remix & Filter state
  const [requestedSplitCount, setRequestedSplitCount] = useState<1 | 2 | 3>(2);
  const [splitStrategy, setSplitStrategy] = useState<SplitStrategy>('balanced-odds');
  const [stakePerTicket, setStakePerTicket] = useState<number>(1000);
  const [trimOptions, setTrimOptions] = useState<TrimFilterOptions>({});
  const [randomSeedCounter, setRandomSeedCounter] = useState(0);

  // Target bookmaker & export state
  const [targetBookmaker, setTargetBookmaker] = useState<BookmakerId>('sportybet');
  const [generatedTickets, setGeneratedTickets] = useState<GeneratedBookmakerTicket[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bridgeTicket, setBridgeTicket] = useState<GeneratedBookmakerTicket | null>(null);
  const [usage, setUsage] = useState<UsageSnapshot | null>(null);
  const remixUnavailable = usage !== null && !usage.limits.features.remix_studio;
  const ocrUnavailable = usage !== null && !usage.limits.features.screenshot_ocr;
  const splitCount =
    usage && requestedSplitCount > usage.limits.maxSplits
      ? usage.limits.maxSplits
      : requestedSplitCount;

  useEffect(() => {
    fetch('/api/remix/usage')
      .then((r) => r.json())
      .then((d) => {
        if (d?.usage) setUsage(d.usage);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!initialSharedCode) return;
    let cancelled = false;
    (async () => {
      setLoadingExtract(true);
      try {
        const res = await fetch(`/api/remix/tickets/${encodeURIComponent(initialSharedCode)}`);
        const data = await res.json();
        if (!cancelled && res.ok && data?.ticket) {
          const t: GeneratedBookmakerTicket = data.ticket;
          setSourceBookmaker(t.targetBookmaker);
          setTargetBookmaker(t.targetBookmaker);
          setBaseLegs(t.legs);
          setRequestedSplitCount(1);
          setGeneratedTickets([t]);
          setExtractedAt(t.generatedAt);
          setExtractWarnings([`Loaded shared SabiRemix ticket ${t.sabiremixCode}.`]);
        }
      } finally {
        if (!cancelled) setLoadingExtract(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialSharedCode]);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoadingExtract(true);
    setExtractWarnings([]);
    setGeneratedTickets(null);

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/remix/parse-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type || 'image/png',
          bookmaker: sourceBookmaker,
        }),
      });
      const data: ExtractionResult & { error?: string; usage?: UsageSnapshot } = await res.json();
      if (data.usage) setUsage(data.usage);
      setExtractWarnings(data.warnings || (data.error ? [data.error] : []));
      setExtractedAt(data.extractedAt || new Date().toISOString());
      if (data.legs && data.legs.length > 0) {
        setBaseLegs(data.legs);
        setTrimOptions({});
      }
    } catch {
      setExtractWarnings(['Failed to process screenshot. Try Paste Slip Text instead.']);
    } finally {
      setLoadingExtract(false);
    }
  }

  async function handleExtract(mode: 'code' | 'paste' | 'sample' | 'ai-predictions') {
    setLoadingExtract(true);
    setExtractWarnings([]);
    setGeneratedTickets(null);
    try {
      const res = await fetch('/api/remix/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          bookmaker: sourceBookmaker,
          bookingCode,
          rawText: pasteText,
        }),
      });
      const data: ExtractionResult & { error?: string; usage?: UsageSnapshot } = await res.json();
      if (data.usage) setUsage(data.usage);
      if (!res.ok) {
        setExtractWarnings([data.error || 'Extraction failed.']);
        return;
      }
      setExtractWarnings(data.warnings || []);
      setExtractedAt(data.extractedAt || new Date().toISOString());
      if (data.legs && data.legs.length > 0) {
        setBaseLegs(data.legs);
        setTrimOptions({});
      } else if (data.fallbackRequired && mode === 'code') {
        setInputMode('paste');
      }
    } catch {
      setExtractWarnings(['Network error while extracting slip. Please try Paste Slip Text.']);
    } finally {
      setLoadingExtract(false);
    }
  }

  // Compute filtered legs and split tickets reactively
  const filteredLegs = useMemo(() => {
    void randomSeedCounter;
    return trimAndFilterLegs(baseLegs, trimOptions);
  }, [baseLegs, trimOptions, randomSeedCounter]);

  const remixedTickets = useMemo(() => {
    return splitLegsIntoTickets(filteredLegs, splitCount, splitStrategy, stakePerTicket);
  }, [filteredLegs, splitCount, splitStrategy, stakePerTicket]);

  function toggleLeg(id: string) {
    setGeneratedTickets(null);
    setBaseLegs((prev) =>
      prev.map((l) => (l.id === id ? { ...l, enabled: l.enabled === false ? true : false } : l))
    );
  }

  function removeLeg(id: string) {
    setGeneratedTickets(null);
    setBaseLegs((prev) => prev.filter((l) => l.id !== id));
  }

  function applyPreset(preset: Partial<TrimFilterOptions>, triggerRandom = false) {
    setGeneratedTickets(null);
    setTrimOptions((prev) => ({ ...prev, ...preset }));
    if (triggerRandom) setRandomSeedCounter((c) => c + 1);
  }

  function resetFilters() {
    setGeneratedTickets(null);
    setTrimOptions({});
    setBaseLegs((prev) => prev.map((l) => ({ ...l, enabled: true })));
  }

  async function handleGenerateTarget() {
    if (remixedTickets.length === 0) return;
    setGenerating(true);
    try {
      const res = await fetch('/api/remix/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetBookmaker,
          stakePerTicket,
          tickets: remixedTickets.map((t) => ({
            id: t.id,
            label: t.label,
            legs: t.legs,
          })),
        }),
      });
      const data = await res.json();
      if (data.usage) setUsage(data.usage);
      if (res.ok && data.tickets) {
        setGeneratedTickets(data.tickets);
      } else {
        setExtractWarnings([data.error || 'Ticket generation failed.']);
      }
    } catch {
      setExtractWarnings(['Network error while generating tickets. Please try again.']);
    } finally {
      setGenerating(false);
    }
  }

  async function copyToClipboard(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div id="workbench" className="space-y-8">
      {/* Plan & Daily Quota Banner */}
      {usage && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-2xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 font-bold text-emerald-700">
              {usage.limits.label}
            </span>
            <span className="text-slate-600">
              Daily Remixes:{' '}
              <strong className="text-slate-900 font-mono">
                {usage.limits.dailyRemixes === null
                  ? 'Unlimited'
                  : `${usage.remixesUsed} / ${usage.limits.dailyRemixes}`}
              </strong>
            </span>
            <span className="text-slate-500">
              Max Legs:{' '}
              <strong className="text-slate-800 font-mono">
                {usage.limits.maxLegs === null ? 'Unlimited' : usage.limits.maxLegs}
              </strong>
            </span>
            <span className="text-slate-500">
              OCR:{' '}
              <strong className="text-slate-800 font-mono">
                {usage.limits.dailyOcr === null
                  ? 'Unlimited'
                  : `${usage.ocrUsed}/${usage.limits.dailyOcr}`}
              </strong>
            </span>
            <span className="text-slate-500">
              Max Splits: <strong className="text-slate-800 font-mono">{usage.limits.maxSplits}</strong>
            </span>
          </div>
          {(usage.tier !== 'vip' && usage.tier !== 'admin' || remixUnavailable) && (
            <div className="flex items-center gap-2 shrink-0">
              {usage.tier === 'visitor' && (
                <Link
                  href="/signup"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-700 hover:border-emerald-400 hover:text-slate-900 transition"
                >
                  Free Sign Up (10/day)
                </Link>
              )}
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-white hover:bg-amber-600 transition"
              >
                <Crown className="h-3.5 w-3.5" />
                Go VIP Unlimited
              </Link>
            </div>
          )}
        </div>
      )}
      {remixUnavailable && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          Remix Studio is locked on your current plan. Choose a plan with Remix Studio access to use these tools.
        </div>
      )}

      {/* Step 1: Import Slip */}
      <section className="glass-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <Ticket className="h-4 w-4" />
              <span>Step 1 • Load Any Bet Slip</span>
            </div>
            <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-slate-900">
              Import by Booking Code, Paste List, or AI Picks
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExtract('sample')}
              disabled={loadingExtract || remixUnavailable}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              Load Sample Slip
            </button>
            <button
              type="button"
              onClick={() => handleExtract('ai-predictions')}
              disabled={loadingExtract || remixUnavailable || (usage !== null && !usage.limits.features.predictions)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-sky-700 hover:border-sky-300 hover:bg-sky-50 transition cursor-pointer"
            >
              Import Today&apos;s AI Picks
            </button>
          </div>
        </div>

        {/* Bookmaker Selector Pills */}
        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-600 mb-2">
            Source Bookmaker
          </label>
          <div className="flex flex-wrap gap-2">
            {BOOKMAKER_LIST.map((b) => {
              const active = sourceBookmaker === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSourceBookmaker(b.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-2xs'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {b.name}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            {BOOKMAKERS[sourceBookmaker].notes}
          </p>
        </div>

        {/* Input Mode Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setInputMode('code')}
            disabled={remixUnavailable}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              inputMode === 'code'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Booking Code Lookup
          </button>
          <button
            type="button"
            onClick={() => setInputMode('paste')}
            disabled={remixUnavailable}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              inputMode === 'paste'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            Paste Slip Text (Universal Fallback)
          </button>
          <button
            type="button"
            onClick={() => setInputMode('ocr')}
            disabled={remixUnavailable || ocrUnavailable}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              inputMode === 'ocr'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Screenshot OCR
          </button>
        </div>

        {inputMode === 'code' ? (
          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value)}
              placeholder={`Enter ${BOOKMAKERS[sourceBookmaker].name} code (e.g. ${BOOKMAKERS[sourceBookmaker].codeExample})`}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleExtract('code')}
              disabled={loadingExtract || !bookingCode.trim()}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer active:scale-[0.98]"
            >
              {loadingExtract ? 'Extracting...' : 'Extract Games'}
            </button>
          </div>
        ) : inputMode === 'paste' ? (
          <div className="mt-4 space-y-3">
            <textarea
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste matches one per line: Home vs Away | Market | Selection @ Odds"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Supports formats from WhatsApp, Telegram, X, SportyBet, Bet9ja, 1xBet, BetKing &amp; MSport.
              </span>
              <button
                type="button"
                onClick={() => handleExtract('paste')}
                disabled={loadingExtract || !pasteText.trim()}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer active:scale-[0.98]"
              >
                {loadingExtract ? 'Parsing...' : 'Parse Pasted Slip'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-3">
            <ImagePlus className="h-8 w-8 text-emerald-600 mx-auto" />
            <div className="text-xs sm:text-sm font-bold text-slate-900">
              Upload a {BOOKMAKERS[sourceBookmaker].name} Bet Slip Screenshot
            </div>
            <p className="text-[11px] text-slate-400 max-w-md mx-auto">
              Extracts match names, markets, selections, and odds using Gemini Vision (requires{' '}
              <code className="text-emerald-300">GEMINI_API_KEY</code> in <code>.env.local</code>).
            </p>
            <label className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-[#0B132B] hover:bg-emerald-400 transition cursor-pointer">
              <span>{loadingExtract ? 'Scanning Screenshot...' : 'Choose Screenshot'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                disabled={loadingExtract || remixUnavailable || ocrUnavailable}
                className="hidden"
              />
            </label>
          </div>
        )}

        {extractWarnings.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
            {extractWarnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Step 2 & 3: Workbench Grid */}
      {baseLegs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Extracted Legs + Trimming Controls */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-[#1C2541] bg-[#111C38]/90 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#48CAE4]">
                    Step 2 • Trim, Filter &amp; Split
                  </span>
                  <h3 className="text-base font-bold text-white">
                    {filteredLegs.length} of {baseLegs.length} Legs Active
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A506B] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset All
                </button>
              </div>

              {/* 1-Click Preset Actions */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Quick Position &amp; Odds Presets
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyPreset({ dropTop: (trimOptions.dropTop || 0) + 2 })}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B132B] border border-[#223156] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-400 cursor-pointer"
                  >
                    <Scissors className="h-3 w-3 text-emerald-400" />
                    Remove 2 Up
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset({ dropMiddle: (trimOptions.dropMiddle || 0) + 2 })}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B132B] border border-[#223156] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-400 cursor-pointer"
                  >
                    <Scissors className="h-3 w-3 text-emerald-400" />
                    Remove 2 Middle
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset({ dropBottom: (trimOptions.dropBottom || 0) + 2 })}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B132B] border border-[#223156] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-400 cursor-pointer"
                  >
                    <Scissors className="h-3 w-3 text-emerald-400" />
                    Remove 2 Down
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset({ randomDropCount: 2, weightedRandom: 'prefer-low-odds' }, true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B132B] border border-[#223156] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#48CAE4] cursor-pointer"
                  >
                    <Shuffle className="h-3 w-3 text-[#48CAE4]" />
                    Random Drop 2 (Safe Bias)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset({ maxOddsCap: 2.5 })}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B132B] border border-[#223156] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400 cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3 w-3 text-amber-400" />
                    Cap Odds ≤ 2.50
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset({ minOddsFloor: 1.2 })}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B132B] border border-[#223156] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400 cursor-pointer"
                  >
                    Drop &lt; 1.20
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset({ keepSafestK: 5 })}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B132B] border border-[#223156] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-400 cursor-pointer"
                  >
                    Safest 5 Legs
                  </button>
                </div>
              </div>

              {/* Split & Stake Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#1C2541]">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Split Into Slips
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {([1, 2, 3] as const).map((n) => {
                      const lockedByTier = usage !== null && n > usage.limits.maxSplits;
                      return (
                        <button
                          key={n}
                          type="button"
                          disabled={lockedByTier}
                          title={lockedByTier ? `Your plan supports up to ${usage?.limits.maxSplits} slip${usage?.limits.maxSplits === 1 ? '' : 's'}` : undefined}
                          onClick={() => {
                            setRequestedSplitCount(n);
                            setGeneratedTickets(null);
                          }}
                          className={`rounded-lg py-1.5 text-xs font-bold border transition ${
                            lockedByTier
                              ? 'border-[#1C2541] bg-[#0B132B]/50 text-slate-600 cursor-not-allowed'
                              : splitCount === n
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 cursor-pointer'
                              : 'border-[#1C2541] bg-[#0B132B] text-slate-300 cursor-pointer'
                          }`}
                        >
                          {n === 1 ? '1 Slip' : `${n} Slips`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Split Strategy
                  </label>
                  <select
                    value={splitStrategy}
                    onChange={(e) => {
                      setSplitStrategy(e.target.value as SplitStrategy);
                      setGeneratedTickets(null);
                    }}
                    className="w-full rounded-lg border border-[#3A506B] bg-[#0B132B] px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  >
                    <option value="balanced-odds">Balanced Odds</option>
                    <option value="alternating">Alternating (1,2,3)</option>
                    <option value="sequential">Sequential Blocks</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Stake / Slip (₦)
                  </label>
                  <input
                    type="number"
                    min={50}
                    step={100}
                    value={stakePerTicket}
                    onChange={(e) => setStakePerTicket(Math.max(50, Number(e.target.value) || 1000))}
                    className="w-full rounded-lg border border-[#3A506B] bg-[#0B132B] px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Legs List */}
              <div className="divide-y divide-[#1C2541] rounded-xl border border-[#1C2541] bg-[#0B132B]/70 max-h-96 overflow-y-auto custom-scrollbar">
                {baseLegs.map((leg, idx) => {
                  const isIncluded = filteredLegs.some((fl) => fl.id === leg.id);
                  return (
                    <div
                      key={leg.id}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition ${
                        isIncluded ? 'opacity-100' : 'opacity-40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={leg.enabled !== false}
                          onChange={() => toggleLeg(leg.id)}
                          className="h-3.5 w-3.5 accent-emerald-400 cursor-pointer"
                        />
                        <span className="text-[11px] font-mono text-slate-500 w-4">{idx + 1}.</span>
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{leg.match}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {leg.market} • <span className="text-emerald-300">{leg.selection}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="rounded-md bg-[#1C2541] px-2 py-0.5 font-mono font-bold text-[#48CAE4]">
                          {leg.odds.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeLeg(leg.id)}
                          className="text-slate-500 hover:text-rose-400 transition cursor-pointer"
                          title="Remove leg"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Remixed Output & Target Bookmaker Code Generator */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-[#1C2541] bg-[#111C38]/90 p-5 space-y-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Step 3 • Export to Bookmaker
                </span>
                <h3 className="text-base font-bold text-white">
                  Generate Remixed Code &amp; Translated Slips
                </h3>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">
                  Target Bookmaker (Play Here)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {BOOKMAKER_LIST.map((b) => {
                    const active = targetBookmaker === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setTargetBookmaker(b.id);
                          setGeneratedTickets(null);
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                          active
                            ? 'border-[#48CAE4] bg-[#48CAE4]/15 text-[#48CAE4]'
                            : 'border-[#1C2541] bg-[#0B132B] text-slate-300 hover:border-[#3A506B]'
                        }`}
                      >
                        {b.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleGenerateTarget}
                disabled={generating || remixedTickets.length === 0 || remixUnavailable}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-emerald-500 to-[#48CAE4] px-4 py-3 text-sm font-black text-[#0B132B] hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
              >
                <Layers className="h-4 w-4" />
                {generating
                  ? 'Generating Slips...'
                  : `Generate ${remixedTickets.length} ${BOOKMAKERS[targetBookmaker].name} Slip${remixedTickets.length > 1 ? 's' : ''}`}
                <ArrowRight className="h-4 w-4" />
              </button>

              {/* Live Preview of Remixed Slips */}
              <div className="space-y-3">
                {(generatedTickets || remixedTickets).map((item) => {
                  const isGenerated = 'sabiremixCode' in item;
                  const gen = isGenerated ? (item as GeneratedBookmakerTicket) : null;
                  const preview = !isGenerated ? item : null;
                  const ticketId = gen ? gen.ticketId : preview!.id;
                  const combinedOdds = gen ? gen.combinedOdds : preview!.combinedOdds;
                  const estPayout = gen ? gen.estimatedPayout : preview!.estimatedPayout;
                  const legs = gen ? gen.legs : preview!.legs;

                  return (
                    <div
                      key={ticketId}
                      className="rounded-xl border border-[#223156] bg-[#0B132B] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-white">
                            {gen ? gen.label : preview!.label}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {legs.length} legs • Est. Payout: ₦{estPayout.toLocaleString()}
                          </div>
                        </div>
                        <div className="text-right space-y-1">
                          <div className="text-sm font-mono font-black text-emerald-400">
                            {combinedOdds.toFixed(2)}x
                          </div>
                          {gen && gen.nativeBookmakerCode ? (
                            <button
                              type="button"
                              onClick={() => copyToClipboard(gen.nativeBookmakerCode!, `native-${gen.ticketId}`)}
                              className="inline-flex items-center gap-1 rounded bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                              title={`Copy native ${BOOKMAKERS[targetBookmaker].name} booking code`}
                            >
                              {copiedId === `native-${gen.ticketId}` ? 'Copied!' : `${BOOKMAKERS[targetBookmaker].shortName} Code: ${gen.nativeBookmakerCode}`}
                            </button>
                          ) : gen ? (
                            <span
                              className="inline-block rounded bg-[#1C2541] px-2 py-0.5 text-[10px] font-mono font-bold text-slate-300"
                              title="SabiRemix share ID (use Copy Slip or Overlay to load on bookmaker)"
                            >
                              Share ID: {gen.sabiremixCode}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {gen && !gen.nativeBookmakerCode && (
                        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-amber-200 leading-snug">
                          <strong>{gen.sabiremixCode}</strong> is a SabiRemix Share Link ID—not a {BOOKMAKERS[targetBookmaker].name} booking code. Use <strong>Copy Slip</strong> or <strong>Overlay</strong> to place these games on {BOOKMAKERS[targetBookmaker].name}.
                        </div>
                      )}

                      <div className="space-y-1.5 border-t border-[#1C2541] pt-2.5">
                        {legs.map((leg, i) => {
                          const translated = translateLegForBookmaker(leg, targetBookmaker);
                          return (
                            <div key={leg.id} className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-300 truncate pr-2">
                                {i + 1}. {leg.match}{' '}
                                <span className="text-emerald-300">
                                  ({translated.translatedMarket}: {translated.translatedSelection})
                                </span>
                              </span>
                              <span className="font-mono text-slate-200 shrink-0">{leg.odds.toFixed(2)}</span>
                            </div>
                          );
                        })}
                      </div>

                      {gen && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1C2541]">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(gen.shareText, gen.ticketId)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1C2541] px-3 py-2 text-xs font-bold text-white hover:bg-[#273558] transition cursor-pointer"
                          >
                            {copiedId === gen.ticketId ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                Copied Slip!
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 text-[#48CAE4]" />
                                Copy Slip
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard(
                                `${window.location.origin}/remix?code=${gen.sabiremixCode}`,
                                `share-${gen.ticketId}`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#3A506B] bg-[#0B132B] px-2.5 py-2 text-xs font-bold text-slate-200 hover:border-[#48CAE4] transition cursor-pointer"
                            title="Copy shareable SabiRemix URL"
                          >
                            {copiedId === `share-${gen.ticketId}` ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Share2 className="h-3.5 w-3.5 text-[#48CAE4]" />
                            )}
                            Share
                          </button>
                          <button
                            type="button"
                            onClick={() => setBridgeTicket(gen)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
                          >
                            Overlay
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {extractedAt && (
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span>
                    Verify live odds on {BOOKMAKERS[targetBookmaker].name} before placing. Extracted at{' '}
                    {new Date(extractedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
      {bridgeTicket && (
        <BookmakerBridgeModal
          ticket={bridgeTicket}
          onClose={() => setBridgeTicket(null)}
        />
      )}
    </div>
  );
}
