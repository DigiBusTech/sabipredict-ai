import React, { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import MobileBottomBar from '@/components/mobile/MobileBottomBar';
import SocialProofToast from '@/components/ui/SocialProofToast';
import { PwaProvider } from '@/components/pwa/PwaContext';
import { LanguageProvider } from '@/lib/i18n/LanguageContext';
import { getRequestLocale } from '@/lib/i18n/server';
import { getCurrentUserProfile, getSiteBranding, getSystemSettings } from '@/lib/db';
import { getPageMetadata } from '@/lib/site-content';
import type { AdSettings } from '@/lib/types';
import AdSenseScript from '@/components/ads/AdSenseScript';
import VisitorTracker from '@/components/analytics/VisitorTracker';
import LiveSupportWidget from '@/components/support/LiveSupportWidget';
import AdSlotBanner from '@/components/ads/AdSlotBanner';

export const dynamic = 'force-dynamic';

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-plus-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '500', '700'],
});

export const viewport: Viewport = {
  themeColor: '#F8FAFC',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const [locale, branding] = await Promise.all([getRequestLocale(), getSiteBranding()]);
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sabiremix.com').replace(/\/$/, '');
  const title = `${branding?.site_name || 'SabiRemix'} | Bet Slip Splitter, Trimmer & Bookmaker Code Studio`;
  const description =
    branding?.site_tagline ||
    'Split long accumulators into 2 or 3 balanced tickets, trim risky legs, filter odds, and translate slips across SportyBet, 1xBet, Bet9ja, BetKing, and MSport.';
  const managed = await getPageMetadata('/', locale, { title, description });
  return {
    ...managed,
    metadataBase: new URL(siteUrl),
    keywords: [
      'SportyBet booking code splitter',
      'Bet9ja slip editor',
      '1xBet ticket converter',
      'BetKing booking code',
      'MSport bet slip remix',
      'accumulator splitter',
      'VIP football predictions',
      'SabiRemix',
    ],
    openGraph: {
      title: managed.title || title,
      description: managed.description || description,
      type: 'website',
      siteName: branding?.site_name || 'SabiRemix',
    },
    twitter: {
      card: 'summary_large_image',
      title: String(managed.title || title),
      description: String(managed.description || description),
    },
    robots: { index: true, follow: true },
    manifest: '/manifest.webmanifest',
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: branding?.site_name || 'SabiRemix' },
    icons: { icon: branding?.favicon_url || '/icons/icon.svg', apple: '/icons/icon-192.png' },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [profile, branding, locale, adSettings] = await Promise.all([
    getCurrentUserProfile(),
    getSiteBranding(),
    getRequestLocale(),
    getSystemSettings<AdSettings>('ad_settings'),
  ]);

  return (
    <html
      lang={locale}
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-slate-900 font-sans selection:bg-emerald-200 selection:text-emerald-950 overflow-x-hidden">
        <AdSenseScript adSettings={adSettings} userProfile={profile} />
        <LanguageProvider initialLocale={locale}>
          <PwaProvider>
            <Header userProfile={profile} branding={branding} />
            <main className="flex-1 pb-24 md:pb-0 overflow-x-hidden">{children}</main>
            <AdSlotBanner slotKey="footer_banner" adSettings={adSettings} userProfile={profile} />
            <Footer />
            <MobileBottomBar userProfile={profile} />
            <SocialProofToast />
            <LiveSupportWidget />
            <Suspense fallback={null}>
              <VisitorTracker />
            </Suspense>
          </PwaProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}




