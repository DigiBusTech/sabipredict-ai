'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import DateSelectorBar from './DateSelectorBar';
import PredictionCard from './PredictionCard';
import StatsSummary from './StatsSummary';
import WinningTicketsSection from './WinningTicketsSection';
import { Prediction, UserProfile } from '@/lib/types';
import { Sparkles, RefreshCw } from 'lucide-react';
import { getUserPlanEntitlements } from '@/lib/plan-entitlements';

interface PredictionsFeedProps {
  initialDate: string;
  yesterdayStr: string;
  todayStr: string;
  tomorrowStr: string;
  userProfile?: UserProfile | null;
}

export default function PredictionsFeed({
  initialDate,
  yesterdayStr,
  todayStr,
  tomorrowStr,
  userProfile,
}: PredictionsFeedProps) {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'vip'>('all');
  const [leagueFilter, setLeagueFilter] = useState<string>('all');

  const entitlements = getUserPlanEntitlements(userProfile);
  const isVip = entitlements.features.vip_lounge;
  const canAccessPredictions =
    entitlements.features.predictions || entitlements.features.vip_lounge;

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (!canAccessPredictions) {
        setPredictions([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(`/api/predictions?date=${selectedDate}&status=approved`);
        const json = await res.json();
        if (isMounted) {
          setPredictions(res.ok && json.success ? json.data : []);
        }
      } catch (err) {
        console.error('Failed to load predictions:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => { isMounted = false; };
  }, [selectedDate, canAccessPredictions]);

  const leagues = Array.from(
    new Set(predictions.map((p) => p.league).filter(Boolean))
  ) as string[];

  const filtered = predictions.filter((p) => {
    if (tierFilter !== 'all' && p.tier !== tierFilter) return false;
    if (leagueFilter !== 'all' && p.league !== leagueFilter) return false;
    return true;
  });

  const dateLabel =
    selectedDate === yesterdayStr ? 'yesterday' : selectedDate === todayStr ? 'today' : selectedDate === tomorrowStr ? 'tomorrow' : selectedDate;

  return (
    <div className="w-full space-y-5">
      <DateSelectorBar
        selectedDate={selectedDate}
        onSelectDate={(newDate) => {
          setSelectedDate(newDate);
          setLeagueFilter('all');
        }}
        yesterdayStr={yesterdayStr}
        todayStr={todayStr}
        tomorrowStr={tomorrowStr}
        predictionsCount={filtered.length}
      />

      <WinningTicketsSection selectedDate={selectedDate} yesterdayStr={yesterdayStr} userProfile={userProfile} />

      {!canAccessPredictions && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-center text-sm text-amber-200">
          Predictions are locked on your current plan. Choose a plan with Predictions or VIP Lounge access to view them.
          <div className="mt-3"><Link href="/pricing" className="font-bold underline">View plans</Link></div>
        </div>
      )}

      {canAccessPredictions && tierFilter === 'vip' && !isVip && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-center text-xs text-amber-200">
          VIP predictions require a plan with VIP Lounge access. <Link href="/pricing" className="font-bold underline">View plans</Link>
        </div>
      )}

      <StatsSummary predictions={filtered} dateLabel={dateLabel} />

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl bg-[#111C38] p-3 border border-[#1C2541]">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1 bg-[#0B132B] p-1 rounded-xl border border-[#223156]">
            <button
              onClick={() => setTierFilter('all')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                tierFilter === 'all' ? 'bg-[#48CAE4] text-[#0B132B] font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              All Tips
            </button>
            <button
              onClick={() => setTierFilter('free')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                tierFilter === 'free' ? 'bg-[#48CAE4] text-[#0B132B] font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Free
            </button>
            <button
              onClick={() => setTierFilter('vip')}
              className={`flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold ${
                tierFilter === 'vip' ? 'bg-linear-to-r from-amber-500 to-yellow-500 text-[#0B132B] font-bold' : 'text-amber-400'
              }`}
            >
              <Sparkles className="h-3 w-3" /> VIP
            </button>
          </div>

          {leagues.length > 0 && (
            <select
              value={leagueFilter}
              onChange={(e) => setLeagueFilter(e.target.value)}
              className="rounded-xl border border-[#223156] bg-[#0B132B] px-3 py-1.5 text-xs text-slate-300 focus:border-[#48CAE4] focus:outline-none"
            >
              <option value="all">All Leagues ({leagues.length})</option>
              {leagues.map((lg) => (
                <option key={lg} value={lg}>{lg}</option>
              ))}
            </select>
          )}
        </div>

        <div className="text-xs text-slate-400 font-medium">
          Access: <span className={isVip ? 'text-amber-400 font-bold' : 'text-slate-300'}>{isVip ? 'VIP Member' : 'Free Tier'}</span>
        </div>
      </div>

      {!canAccessPredictions ? null : loading ? (
        <div className="py-20 text-center">
          <RefreshCw className="h-7 w-7 animate-spin mx-auto text-[#48CAE4] mb-2" />
          <p className="text-xs text-slate-400">Fetching live database predictions for {selectedDate}...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1C2541] bg-[#111C38]/50 p-12 text-center">
          <p className="text-sm font-bold text-white">No Approved Predictions Staged for {selectedDate}</p>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Matches for this date may still be undergoing AI calculation or administrative moderation.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((p) => (
            <PredictionCard
              key={p.id}
              prediction={p}
              isVipMember={isVip}
              canViewAnalytics={entitlements.features.match_analytics}
            />
          ))}
        </div>
      )}
    </div>
  );
}
