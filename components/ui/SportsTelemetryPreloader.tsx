'use client';

import React, { useState, useEffect } from 'react';
import { Scissors, Layers, ShieldCheck } from 'lucide-react';

interface SportsTelemetryPreloaderProps {
  variant?: 'fullscreen' | 'compact';
  message?: string;
  className?: string;
}

const DEFAULT_MESSAGES = [
  'Initializing SabiRemix Slip Engine...',
  'Syncing SportyBet, 1xBet & Bet9ja Markets...',
  'Calibrating Odds Filters & Splitters...',
  'Ready to Remix Your Ticket...',
];

export default function SportsTelemetryPreloader({
  variant = 'fullscreen',
  message,
  className = '',
}: SportsTelemetryPreloaderProps) {
  const [msgIndex, setMsgIndex] = useState(0);
  const [progress, setProgress] = useState(22);

  useEffect(() => {
    const msgInterval = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % DEFAULT_MESSAGES.length);
    }, 1500);

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 94) return 24;
        return prev + 9;
      });
    }, 320);

    return () => {
      clearInterval(msgInterval);
      clearInterval(progressInterval);
    };
  }, []);

  const activeMessage = message || DEFAULT_MESSAGES[msgIndex];
  const clamped = Math.min(99, progress);

  if (variant === 'compact') {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#0B132B]/95 p-4 text-xs shadow-xl backdrop-blur-md ${className}`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-[#111C38]">
              <Scissors className="h-4 w-4 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  SABIREMIX ENGINE
                </span>
              </div>
              <p className="font-bold text-white text-xs mt-0.5">{activeMessage}</p>
            </div>
          </div>
          <div className="font-mono text-[11px] font-bold text-emerald-400">{clamped}%</div>
        </div>

        <div className="relative mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1C2541]">
          <div
            className="h-full w-full origin-left rounded-full bg-linear-to-r from-emerald-400 to-[#48CAE4] transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${clamped / 100})` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B132B] p-6 text-center select-none overflow-hidden ${className}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(#1C2541_1px,transparent_1px)] [background-size:28px_28px] opacity-35 pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center max-w-sm w-full space-y-6">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <div className="absolute inset-0 rounded-2xl border border-emerald-400/30 animate-radar-sweep" />
          <div className="absolute inset-2 rounded-xl border border-[#48CAE4]/30" />
          <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-linear-to-tr from-emerald-500 to-[#48CAE4] text-[#0B132B] shadow-lg">
            <Scissors className="h-6 w-6 stroke-[2.5]" />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xl font-black tracking-tight text-white">
            SabiRemix <span className="text-emerald-400">PRO</span>
          </div>
          <p className="text-xs font-medium text-slate-300">{activeMessage}</p>
        </div>

        <div className="w-full space-y-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C2541]">
            <div
              className="h-full w-full origin-left rounded-full bg-linear-to-r from-emerald-400 via-[#48CAE4] to-emerald-400 transition-transform duration-300 ease-out"
              style={{ transform: `scaleX(${clamped / 100})` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3 w-3 text-emerald-400" />
              5 BOOKMAKERS
            </span>
            <span className="text-emerald-400 font-bold">{clamped}%</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-[#48CAE4]" />
              LIVE ODDS
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
