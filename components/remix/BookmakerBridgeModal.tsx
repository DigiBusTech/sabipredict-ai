'use client';

import React, { useState } from 'react';
import { X, Copy, Check, ExternalLink, Layers } from 'lucide-react';
import { BOOKMAKERS } from '@/lib/bookmakers';
import type { GeneratedBookmakerTicket } from '@/lib/remix-types';

export default function BookmakerBridgeModal({
  ticket,
  onClose,
}: {
  ticket: GeneratedBookmakerTicket;
  onClose: () => void;
}) {
  const [copiedBookmarklet, setCopiedBookmarklet] = useState(false);
  const bookie = BOOKMAKERS[ticket.targetBookmaker];

  // Self-contained bookmarklet that opens a floating SabiRemix checklist overlay on the bookmaker page
  const compactLegs = ticket.legs.map((l) => ({
    m: l.match,
    k: l.translatedMarket,
    s: l.translatedSelection,
    o: l.odds,
  }));

  const bookmarkletCode = `javascript:(function(){var id='sabiremix-overlay';var ex=document.getElementById(id);if(ex){ex.remove();return;}var legs=${JSON.stringify(
    compactLegs
  )};var d=document.createElement('div');d.id=id;d.style.cssText='position:fixed;top:16px;right:16px;z-index:2147483647;width:320px;max-height:80vh;overflow:auto;background:#0B132B;color:#F8FAFC;border:1px solid #34D399;border-radius:14px;padding:14px;font-family:system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.6);font-size:12px;';d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1px solid #1C2541;padding-bottom:8px;"><strong style="color:#34D399;">SabiRemix • ${ticket.sabiremixCode}</strong><button id="srx-close" style="background:#1C2541;color:#fff;border:none;border-radius:6px;padding:2px 8px;cursor:pointer;">✕</button></div>';legs.forEach(function(l,i){var row=document.createElement('label');row.style.cssText='display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-bottom:1px solid #1C2541;cursor:pointer;';row.innerHTML='<input type="checkbox" style="margin-top:3px;" /><div><div style="font-weight:700;">'+(i+1)+'. '+l.m+'</div><div style="color:#94A3B8;font-size:11px;">'+l.k+': <span style="color:#48CAE4;">'+l.s+'</span> @ '+l.o+'</div></div>';d.appendChild(row);});document.body.appendChild(d);document.getElementById('srx-close').onclick=function(){d.remove();};})();`;

  async function copyBookmarklet() {
    try {
      await navigator.clipboard.writeText(bookmarkletCode);
      setCopiedBookmarklet(true);
      setTimeout(() => setCopiedBookmarklet(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#3A506B] bg-[#0B132B] p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <Layers className="h-4 w-4" />
              <span>Bookmaker Overlay Bridge</span>
            </div>
            <h3 className="mt-1 text-lg font-bold text-white">
              Play {ticket.sabiremixCode} on {bookie.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#1C2541] p-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Because {bookie.name} blocks automated server-side betslip creation, this bookmarklet opens a floating{' '}
          <strong className="text-emerald-300">SabiRemix Checklist Overlay</strong> right inside your own{' '}
          {bookie.name} tab—zero anti-bot friction.
        </p>

        <div className="rounded-xl border border-[#1C2541] bg-[#111C38] p-4 space-y-3 text-xs text-slate-300">
          <div className="font-bold text-white">How to use in 10 seconds:</div>
          <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-300">
            <li>Click <strong>Copy Overlay Script</strong> below (or drag the button to your bookmarks bar).</li>
            <li>Open <strong>{bookie.name}</strong> and create a new bookmark (or paste into browser address bar/console).</li>
            <li>Tap it while on {bookie.name} to see all {ticket.legs.length} translated legs as a checkable overlay.</li>
          </ol>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={copyBookmarklet}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-[#0B132B] hover:bg-emerald-400 transition cursor-pointer"
            >
              {copiedBookmarklet ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedBookmarklet ? 'Copied Overlay Script!' : 'Copy Overlay Script'}
            </button>
            <a
              href={bookie.baseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A506B] bg-[#1C2541] px-3.5 py-2 text-xs font-bold text-white hover:border-[#48CAE4] transition"
            >
              Open {bookie.name}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
