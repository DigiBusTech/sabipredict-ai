'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Download, RefreshCw, Globe, Monitor, Activity, Users } from 'lucide-react';
import type { VisitorEventRecord } from '@/lib/visitor-analytics';

type RangeType = 'hourly' | 'daily' | 'weekly' | 'yearly' | 'custom';

interface AnalyticsPayload {
  range: RangeType;
  summary: {
    totalViews: number;
    uniqueVisitors: number;
    topSource: string;
    topCountry: string;
  };
  timeline: Array<{ label: string; views: number; unique: number }>;
  breakdowns: {
    sources: Array<{ name: string; count: number }>;
    countries: Array<{ name: string; count: number }>;
    devices: Array<{ name: string; count: number }>;
    browsers: Array<{ name: string; count: number }>;
    operatingSystems: Array<{ name: string; count: number }>;
    topPages: Array<{ name: string; count: number }>;
  };
  recent: VisitorEventRecord[];
}

export default function TrafficAuditTab() {
  const [range, setRange] = useState<RangeType>('daily');
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AnalyticsPayload | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ range });
      if (range === 'custom') {
        qs.set('from', fromDate);
        qs.set('to', toDate);
      }
      const res = await fetch(`/api/admin/analytics?${qs.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [range, fromDate, toDate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  function exportCsv() {
    if (!data?.recent?.length) return;
    const headers = [
      'Timestamp',
      'Path',
      'Traffic Source',
      'Country',
      'City',
      'IP Address',
      'Device',
      'Browser',
      'OS',
      'Referrer',
    ];
    const rows = data.recent.map((r) => [
      r.created_at,
      r.path,
      r.traffic_source,
      r.country,
      r.city || '',
      r.ip_address || '',
      r.device_type,
      r.browser,
      r.os,
      r.referrer || '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sabiremix-traffic-audit-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border border-[#1D293D] bg-[#0E1522] p-5">
        <div>
          <h2 className="text-base font-black text-white">Enterprise Traffic &amp; Visitor Audit</h2>
          <p className="text-xs text-slate-400">
            Track pageviews, unique visitors, traffic sources, demographics, IPs, devices, browsers, and OS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['hourly', 'daily', 'weekly', 'yearly', 'custom'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition cursor-pointer ${
                range === r
                  ? 'bg-emerald-500 text-[#070B12]'
                  : 'border border-[#1D293D] bg-[#070B12] text-slate-300 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}

          <button
            type="button"
            onClick={fetchAnalytics}
            className="inline-flex items-center gap-1 rounded-lg border border-[#1D293D] bg-[#070B12] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            disabled={!data?.recent?.length}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#48CAE4] px-3 py-1.5 text-xs font-black text-[#070B12] hover:bg-cyan-300 disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#1D293D] bg-[#0E1522] p-4 text-xs">
          <label className="text-slate-400 font-semibold">From:</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-lg border border-[#1D293D] bg-[#070B12] px-3 py-1.5 text-white"
          />
          <label className="text-slate-400 font-semibold">To:</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-lg border border-[#1D293D] bg-[#070B12] px-3 py-1.5 text-white"
          />
          <button
            type="button"
            onClick={fetchAnalytics}
            className="rounded-lg bg-emerald-500 px-3.5 py-1.5 font-bold text-[#070B12] cursor-pointer"
          >
            Apply Range
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-4">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-semibold">
            <span>Total Pageviews</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-1.5 text-xl font-black font-mono tabular-nums text-white">
            {data?.summary.totalViews ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-4">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-semibold">
            <span>Unique Visitors</span>
            <Users className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-1.5 text-xl font-black font-mono tabular-nums text-white">
            {data?.summary.uniqueVisitors ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-4">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-semibold">
            <span>Top Source</span>
            <Globe className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-1.5 text-base font-black text-white truncate">
            {data?.summary.topSource || 'Direct'}
          </p>
        </div>
        <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-4">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-semibold">
            <span>Top Location</span>
            <Monitor className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-1.5 text-base font-black text-white truncate">
            {data?.summary.topCountry || 'Unknown'}
          </p>
        </div>
      </div>

      {/* Traffic Flow Chart */}
      <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-5 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Traffic Flow ({range})
        </h3>
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.timeline || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1D293D" />
              <XAxis dataKey="label" stroke="#64748B" fontSize={11} />
              <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#070B12',
                  borderColor: '#1D293D',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#F8FAFC',
                }}
              />
              <Area
                type="monotone"
                dataKey="views"
                name="Pageviews"
                stroke="#10B981"
                fill="#10B981"
                fillOpacity={0.18}
              />
              <Area
                type="monotone"
                dataKey="unique"
                name="Unique Visitors"
                stroke="#38BDF8"
                fill="#38BDF8"
                fillOpacity={0.12}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Breakdowns: Sources & Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Traffic Sources
          </h3>
          <div className="h-52 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(data?.breakdowns.sources || []).slice(0, 6)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1D293D" />
                <XAxis type="number" stroke="#64748B" fontSize={11} allowDecimals={false} />
                <YAxis type="category" dataKey="name" stroke="#94A3B8" fontSize={11} width={110} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#070B12',
                    borderColor: '#1D293D',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Visits" fill="#10B981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(
            [
              { title: 'Countries', items: data?.breakdowns.countries || [] },
              { title: 'Devices', items: data?.breakdowns.devices || [] },
              { title: 'Browsers', items: data?.breakdowns.browsers || [] },
              { title: 'Operating Systems', items: data?.breakdowns.operatingSystems || [] },
            ] as const
          ).map((box) => (
            <div
              key={box.title}
              className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-4 space-y-2.5"
            >
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                {box.title}
              </h4>
              <div className="space-y-1.5 text-xs">
                {box.items.length === 0 ? (
                  <p className="text-slate-500">No data yet</p>
                ) : (
                  box.items.slice(0, 5).map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <span className="text-slate-300 truncate pr-2">{item.name}</span>
                      <span className="font-mono font-bold text-emerald-400 tabular-nums">
                        {item.count}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Visitor Log Table */}
      <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-5 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Recent Visitor Audit Log ({data?.recent?.length ?? 0})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#1D293D] text-slate-400">
                <th className="py-2 pr-3 font-semibold">Time</th>
                <th className="py-2 px-3 font-semibold">Page</th>
                <th className="py-2 px-3 font-semibold">Source</th>
                <th className="py-2 px-3 font-semibold">Location</th>
                <th className="py-2 px-3 font-semibold">IP Address</th>
                <th className="py-2 pl-3 font-semibold">Device / OS / Browser</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D293D]/60">
              {(data?.recent || []).slice(0, 30).map((ev) => (
                <tr key={ev.id} className="text-slate-300">
                  <td className="py-2 pr-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                    {new Date(ev.created_at).toLocaleString()}
                  </td>
                  <td className="py-2 px-3 font-mono text-emerald-300">{ev.path}</td>
                  <td className="py-2 px-3">{ev.traffic_source}</td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    {ev.city ? `${ev.city}, ` : ''}
                    {ev.country}
                  </td>
                  <td className="py-2 px-3 font-mono text-[11px]">{ev.ip_address || '—'}</td>
                  <td className="py-2 pl-3 whitespace-nowrap">
                    {ev.device_type} • {ev.os} • {ev.browser}
                  </td>
                </tr>
              ))}
              {(!data?.recent || data.recent.length === 0) && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No visitor events recorded in this timeframe yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
