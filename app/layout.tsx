import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import MobileBottomBar from '@/components/mobile/MobileBottomBar';
import SocialProofToast from '@/components/ui/SocialProofToast';
import { PwaProvider } from '@/components/pwa/PwaContext';
import { LanguageProvider } from '@/lib/i18n/LanguageContext';
import { getRequestLocale } from '@/lib/i18n/server';
import { getCurrentUserProfile, getSiteBranding } from '@/lib/db';
import { getPageMetadata } from '@/lib/site-content';

export const dynamic = 'force-dynamic';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const viewport: Viewport = {
  themeColor: '#090d16',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const [locale, branding] = await Promise.all([getRequestLocale(), getSiteBranding()]);
  const managed = await getPageMetadata('/', locale, {
    title: `${branding?.site_name || 'SabiRemix'} | Bet Slip Splitter, Trimmer & Bookmaker Code Studio`,
    description:
      branding?.site_tagline ||
      'Split long accumulators, trim risky legs, filter odds, and translate slips across SportyBet, 1xBet, Bet9ja, BetKing, and MSport.',
  });
  return {
    ...managed,
    manifest: '/manifest.json',
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: branding?.site_name || 'SabiRemix' },
    icons: { icon: branding?.favicon_url || '/icons/icon.svg', apple: branding?.favicon_url || '/icons/icon.svg' },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [profile, branding, locale] = await Promise.all([
    getCurrentUserProfile(),
    getSiteBranding(),
    getRequestLocale(),
  ]);

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#0B132B] text-slate-100 font-sans selection:bg-[#48CAE4] selection:text-[#0B132B] overflow-x-hidden">
        <LanguageProvider initialLocale={locale}>
          <PwaProvider>
            <Header userProfile={profile} branding={branding} />
            <main className="flex-1 pb-24 md:pb-0 overflow-x-hidden">{children}</main>
            <Footer />
            <MobileBottomBar userProfile={profile} />
            <SocialProofToast />
          </PwaProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}




