'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  TrendingUp,
  Crown,
  BookOpen,
  ShieldCheck,
  Menu,
  X,
  CreditCard,
  LogOut,
  UserCheck,
  User,
  Scissors,
} from 'lucide-react';
import { UserProfile, SiteBrandingSettings } from '@/lib/types';
import { signOutAction } from '@/app/actions/auth';
import InstallAppButton from '@/components/pwa/InstallAppButton';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useTranslation } from '@/lib/i18n/LanguageContext';
import SabiRemixLogo from '@/components/brand/SabiRemixLogo';

export default function Header({
  userProfile,
  branding,
}: {
  userProfile?: UserProfile | null;
  branding?: SiteBrandingSettings | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();

  const isAdmin = userProfile?.role === 'admin';
  const isVip = userProfile?.role === 'vip_user' || isAdmin;

  // Keep primary top nav focused (5–6 items max) so items never wrap onto 2 lines
  const primaryLinks = [
    { href: '/remix', label: t('nav.remix', 'Remix Studio'), icon: Scissors },
    { href: '/predictions', label: t('nav.predictions', 'Predictions'), icon: TrendingUp },
    { href: '/vip', label: t('nav.vipLounge', 'VIP Lounge'), icon: Crown },
    { href: '/pricing', label: t('nav.pricing', 'Pricing'), icon: CreditCard },
    { href: '/blog', label: t('nav.blog', 'Blog'), icon: BookOpen },
    ...(isAdmin ? [{ href: '/admin', label: t('nav.adminPanel', 'Admin'), icon: ShieldCheck, admin: true }] : []),
  ];

  const siteTitle = branding?.site_name || 'SabiRemix';

  return (
    <header className="sticky top-0 z-40 border-b border-[#1D293D] bg-[#070B12]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="shrink-0 flex items-center group active:scale-[0.98] transition-transform duration-150">
          {branding?.logo_url ? (
            <Image
              unoptimized
              src={branding.logo_url}
              alt={siteTitle}
              width={150}
              height={32}
              className="h-8 max-h-8 max-w-36 object-contain"
            />
          ) : (
            <SabiRemixLogo size="md" siteName={siteTitle} />
          )}
        </Link>

        {/* Center Single-Line Navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
          {primaryLinks.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href));
            const isAdminLink = 'admin' in link && link.admin;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`group inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ease-out active:scale-[0.96] ${
                  active
                    ? 'bg-[#0E1522] text-emerald-400 border border-[#1D293D]'
                    : isAdminLink
                    ? 'text-rose-400 hover:bg-rose-500/10 hover:text-rose-300'
                    : 'text-slate-300 hover:bg-[#0E1522] hover:text-white'
                }`}
              >
                <Icon
                  strokeWidth={1.75}
                  className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 ease-out group-hover:scale-110 group-hover:-rotate-3"
                />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Utility & Account Cluster */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <LanguageSwitcher />
          <InstallAppButton variant="nav" />

          {userProfile ? (
            <div className="flex items-center gap-2 pl-1 border-l border-[#1D293D]">
              <Link
                href="/account"
                className="group inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#1D293D] bg-[#0E1522] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-500/50 hover:text-white transition-all duration-150 active:scale-[0.96]"
                title="Open Member Dashboard"
              >
                <UserCheck
                  strokeWidth={1.75}
                  className="h-3.5 w-3.5 text-emerald-400 shrink-0 transition-transform duration-150 group-hover:scale-110"
                />
                <span className="max-w-28 truncate" suppressHydrationWarning>
                  {userProfile.full_name || userProfile.email}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                    isAdmin
                      ? 'bg-rose-500/20 text-rose-300'
                      : isVip
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {isAdmin ? 'ADMIN' : isVip ? 'VIP' : 'FREE'}
                </span>
              </Link>

              <form action={signOutAction}>
                <button
                  type="submit"
                  title={t('nav.signOut', 'Sign Out')}
                  className="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1D293D] bg-[#0E1522] px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 transition-all duration-150 active:scale-[0.96] cursor-pointer"
                >
                  <LogOut
                    strokeWidth={1.75}
                    className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                  />
                  <span>{t('nav.signOut', 'Sign Out')}</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-2 pl-1 border-l border-[#1D293D]">
              <Link
                href="/login"
                className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-[#0E1522] hover:text-white transition-all duration-150 active:scale-[0.96]"
              >
                {t('nav.signIn', 'Sign In')}
              </Link>
              <Link
                href="/signup"
                className="whitespace-nowrap rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-black text-[#070B12] hover:bg-emerald-400 transition-all duration-150 active:scale-[0.96]"
              >
                {t('nav.getStarted', 'Get Started')}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Drawer Toggle */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label="Toggle Menu"
          className="inline-flex items-center justify-center rounded-lg border border-[#1D293D] bg-[#0E1522] p-2 text-slate-300 hover:text-white lg:hidden active:scale-[0.96] transition cursor-pointer"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile / Tablet Drawer */}
      {open && (
        <div className="border-t border-[#1D293D] bg-[#070B12] px-4 py-4 lg:hidden space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            {primaryLinks.map((link) => {
              const Icon = link.icon;
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#0E1522] text-emerald-400 border border-[#1D293D]'
                      : 'text-slate-300 hover:bg-[#0E1522] hover:text-white'
                  }`}
                >
                  <Icon strokeWidth={1.75} className="h-4 w-4 shrink-0" />
                  <span className="truncate">{link.label}</span>
                </Link>
              );
            })}
            {userProfile && (
              <Link
                href="/account"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-[#0E1522] hover:text-white"
              >
                <User strokeWidth={1.75} className="h-4 w-4 shrink-0" />
                <span>{t('nav.dashboard', 'Dashboard')}</span>
              </Link>
            )}
          </div>

          <div className="pt-3 border-t border-[#1D293D] flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs text-slate-400 font-medium">Language</span>
              <LanguageSwitcher />
            </div>

            <InstallAppButton variant="secondary" />

            {userProfile ? (
              <form action={signOutAction} className="w-full">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition cursor-pointer"
                >
                  <LogOut strokeWidth={1.75} className="h-3.5 w-3.5" />
                  <span>{t('nav.signOut', 'Sign Out')}</span>
                </button>
              </form>
            ) : (
              <div className="flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg border border-[#1D293D] bg-[#0E1522] py-2 text-center text-xs font-bold text-white"
                >
                  {t('nav.signIn', 'Sign In')}
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg bg-emerald-500 py-2 text-center text-xs font-black text-[#070B12]"
                >
                  {t('nav.getStarted', 'Get Started')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
