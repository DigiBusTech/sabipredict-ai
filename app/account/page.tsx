import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  User,
  Crown,
  Shield,
  Calendar,
  CreditCard,
  ArrowRight,
  LogOut,
  LayoutDashboard,
  TrendingUp,
  MessageSquareQuote,
  Users,
  Settings,
  Scissors,
  CheckCircle2,
} from 'lucide-react';
import { getCurrentUserProfile } from '@/lib/db';
import { signOutAction } from '@/app/actions/auth';
import InstallAppButton from '@/components/pwa/InstallAppButton';
import { getRequestLocale } from '@/lib/i18n/server';
import { getPageMetadata } from '@/lib/site-content';
import { getUsageSnapshot } from '@/lib/usage-limits';

export async function generateMetadata() {
  return getPageMetadata('/account', await getRequestLocale(), {
    title: 'Member Workspace | SabiRemix',
    description: 'Manage your SabiRemix ticket remixes, VIP predictions, and billing.',
  });
}

export default async function AccountPage() {
  const profile = await getCurrentUserProfile();

  if (!profile) {
    redirect('/login?redirect=/account');
  }

  const usage = await getUsageSnapshot(profile);
  const isAdmin = profile.role === 'admin';
  const isVip = profile.role === 'vip_user' || isAdmin;
  const isVipActive = isVip && (profile.subscription_status === 'active' || isAdmin);

  const vipUntilDate = profile.vip_until ? new Date(profile.vip_until) : null;
  const daysRemaining = vipUntilDate
    ? Math.max(0, Math.ceil((vipUntilDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  const navItems = [
    { href: '/account', label: 'Overview', icon: LayoutDashboard, active: true },
    { href: '/account/billing', label: 'Billing & Plans', icon: CreditCard },
    { href: '/remix', label: 'Remix Studio', icon: Scissors },
    { href: '/predictions', label: 'Predictions', icon: TrendingUp },
    { href: '/vip', label: 'VIP Lounge', icon: Crown },
    { href: '/testimonials', label: 'Reviews', icon: MessageSquareQuote },
    ...(isVipActive ? [{ href: '/vip/affiliate', label: 'Affiliate', icon: Users }] : []),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Enterprise Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-4 space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1D293D] bg-[#070B12] text-emerald-400">
                {isAdmin ? (
                  <Shield strokeWidth={1.75} className="h-5 w-5 text-rose-400" />
                ) : isVipActive ? (
                  <Crown strokeWidth={1.75} className="h-5 w-5 text-amber-400" />
                ) : (
                  <User strokeWidth={1.75} className="h-5 w-5 text-emerald-400" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  {profile.full_name || profile.email}
                </p>
                <p className="truncate text-[11px] text-slate-400">{profile.email}</p>
              </div>
            </div>
            <div className="pt-1 flex items-center justify-between border-t border-[#1D293D] text-[10px] font-bold uppercase tracking-wider">
              <span className="text-slate-400">Role</span>
              <span
                className={
                  isAdmin ? 'text-rose-400' : isVipActive ? 'text-amber-400' : 'text-emerald-400'
                }
              >
                {isAdmin ? 'Administrator' : isVipActive ? 'VIP Pro' : 'Free Member'}
              </span>
            </div>
          </div>

          <nav
            aria-label="Workspace navigation"
            className="grid grid-cols-2 gap-1 rounded-xl border border-[#1D293D] bg-[#0E1522] p-2 lg:grid-cols-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={item.active ? 'page' : undefined}
                  className={`group flex min-h-9 items-center gap-2.5 rounded-lg px-3 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                    item.active
                      ? 'bg-[#070B12] text-emerald-400 border border-[#1D293D]'
                      : 'text-slate-300 hover:bg-[#070B12]/60 hover:text-white'
                  }`}
                >
                  <Icon
                    strokeWidth={1.75}
                    className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            {isAdmin && (
              <Link
                href="/admin"
                className="group flex min-h-9 items-center gap-2.5 rounded-lg px-3 text-xs font-bold text-rose-300 hover:bg-rose-500/10 transition"
              >
                <Settings
                  strokeWidth={1.75}
                  className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:rotate-45"
                />
                <span>Admin Console</span>
              </Link>
            )}
          </nav>

          <form action={signOutAction}>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#1D293D] bg-[#0E1522] py-2.5 text-xs font-semibold text-slate-300 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 transition-all duration-150 active:scale-[0.98] cursor-pointer"
            >
              <LogOut strokeWidth={1.75} className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </form>
        </aside>

        {/* Main Workspace Content */}
        <main className="min-w-0 space-y-6">
          {/* Clean Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1D293D] pb-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                SabiRemix Workspace
              </p>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-white">
                Account Overview
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/remix"
                className="group inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-black text-[#070B12] hover:bg-emerald-400 transition-all duration-150 active:scale-[0.96]"
              >
                <Scissors
                  strokeWidth={2}
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-rotate-12"
                />
                <span>Open Remix Studio</span>
              </Link>
              <Link
                href="/account/billing"
                className="inline-flex items-center gap-2 rounded-lg border border-[#1D293D] bg-[#0E1522] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-600 hover:text-white transition-all duration-150 active:scale-[0.96]"
              >
                <CreditCard strokeWidth={1.75} className="h-3.5 w-3.5 text-slate-400" />
                <span>Manage Billing</span>
              </Link>
            </div>
          </div>

          {/* 4-Column Enterprise KPI Strip */}
          <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Account metrics">
            <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-4">
              <p className="text-[11px] font-semibold text-slate-400">Plan Tier</p>
              <p className="mt-1.5 text-base font-black text-white">{usage.limits.label}</p>
            </div>
            <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-4">
              <p className="text-[11px] font-semibold text-slate-400">Daily Remixes</p>
              <p className="mt-1.5 text-base font-black font-mono tabular-nums text-emerald-400">
                {usage.limits.dailyRemixes === null
                  ? 'Unlimited'
                  : `${usage.remixesUsed} / ${usage.limits.dailyRemixes}`}
              </p>
            </div>
            <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-4">
              <p className="text-[11px] font-semibold text-slate-400">Subscription</p>
              <p className="mt-1.5 text-base font-black capitalize text-white">
                {isAdmin ? 'Active (Admin)' : profile.subscription_status}
              </p>
            </div>
            <div className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-4">
              <p className="text-[11px] font-semibold text-slate-400">Access Expiry</p>
              <p className="mt-1.5 text-base font-black tabular-nums text-white">
                {vipUntilDate
                  ? vipUntilDate.toLocaleDateString()
                  : isVipActive
                  ? 'No expiry'
                  : 'Free Tier'}
              </p>
            </div>
          </section>

          {/* 2-Column Workspace Grid */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Membership & Billing Card */}
            <section className="xl:col-span-2 rounded-xl border border-[#1D293D] bg-[#0E1522] p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#1D293D] pb-4">
                <div className="flex items-center gap-2.5">
                  <CreditCard strokeWidth={1.75} className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-sm font-bold text-white">Membership &amp; Billing</h2>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    isVipActive
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}
                >
                  {isVipActive ? 'Active' : profile.subscription_status}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Current Plan
                  </p>
                  <p className="mt-1 text-lg font-black text-white">
                    {isAdmin
                      ? 'Administrator (No-Cap Unlimited)'
                      : isVipActive
                      ? 'VIP Pro Membership'
                      : 'Free Member Account'}
                  </p>
                </div>
                {daysRemaining !== null && isVipActive && (
                  <div className="flex items-center gap-2 rounded-lg border border-[#1D293D] bg-[#070B12] px-3 py-2 text-xs">
                    <Calendar strokeWidth={1.75} className="h-4 w-4 text-amber-400" />
                    <span className="font-mono font-bold text-white tabular-nums">
                      {daysRemaining}d remaining
                    </span>
                  </div>
                )}
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 strokeWidth={1.75} className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>
                    {usage.limits.dailyRemixes === null
                      ? 'Unlimited daily ticket remixes'
                      : `${usage.limits.dailyRemixes} daily ticket remixes`}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 strokeWidth={1.75} className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>
                    {usage.limits.dailyOcr === null
                      ? 'Unlimited Screenshot OCR scans'
                      : `${usage.limits.dailyOcr} Screenshot OCR scan/day`}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 strokeWidth={1.75} className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>5-Bookmaker market translation</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 strokeWidth={1.75} className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{isVipActive ? 'Full VIP Lounge & Banker access' : 'Free daily AI picks'}</span>
                </li>
              </ul>

              <div className="pt-3 border-t border-[#1D293D] flex flex-wrap gap-2.5">
                <Link
                  href="/account/billing"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-black text-[#070B12] hover:bg-emerald-400 transition-all duration-150 active:scale-[0.96]"
                >
                  <span>{isVipActive ? 'Manage Billing / Switch Plan' : 'Upgrade to VIP Pro'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {isVipActive && (
                  <Link
                    href="/vip"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#1D293D] bg-[#070B12] px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white transition-all duration-150 active:scale-[0.96]"
                  >
                    <Crown strokeWidth={1.75} className="h-3.5 w-3.5 text-amber-400" />
                    <span>Enter VIP Lounge</span>
                  </Link>
                )}
              </div>
            </section>

            {/* Quick Workspace Modules */}
            <section className="rounded-xl border border-[#1D293D] bg-[#0E1522] p-6 space-y-4">
              <h2 className="text-sm font-bold text-white border-b border-[#1D293D] pb-3">
                Quick Tools
              </h2>
              <div className="space-y-2.5">
                <Link
                  href="/remix"
                  className="group flex items-center justify-between rounded-lg border border-[#1D293D] bg-[#070B12] p-3 hover:border-emerald-500/40 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <Scissors strokeWidth={1.75} className="h-4 w-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white">Ticket Remix Studio</span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition" />
                </Link>
                <Link
                  href="/predictions"
                  className="group flex items-center justify-between rounded-lg border border-[#1D293D] bg-[#070B12] p-3 hover:border-sky-500/40 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <TrendingUp strokeWidth={1.75} className="h-4 w-4 text-sky-400" />
                    <span className="text-xs font-bold text-white">Daily AI Predictions</span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-sky-400 group-hover:translate-x-0.5 transition" />
                </Link>
                <div className="pt-1">
                  <InstallAppButton variant="secondary" />
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
