import React from 'react';
import PredictionsFeed from '@/components/PredictionsFeed';
import HeroSection from '@/components/HeroSection';
import PredictionsSectionHeader from '@/components/PredictionsSectionHeader';
import HomeBlogSection from '@/components/HomeBlogSection';
import TestimonialsSection from '@/components/TestimonialsSection';
import { getCurrentUserProfile, getBlogPosts, getSystemSettings } from '@/lib/db';
import { getApprovedTestimonials } from '@/lib/growth';
import { getRequestLocale } from '@/lib/i18n/server';
import { getHomepageContent } from '@/lib/site-content';
import { getActivePromoSlots } from '@/lib/site-content';
import PromoSlotCard from '@/components/PromoSlotCard';
import ScrollReveal from '@/components/ScrollReveal';
import RemixWorkbench from '@/components/remix/RemixWorkbench';
import AdSlotBanner from '@/components/ads/AdSlotBanner';
import type { AdSettings } from '@/lib/types';

export default async function HomePage() {
  const locale = await getRequestLocale();
  const [profile, posts, testimonials, homepageContent, heroPromos, feedPromos, adSettings] = await Promise.all([
    getCurrentUserProfile(),
    getBlogPosts(true, locale),
    getApprovedTestimonials(true, locale),
    getHomepageContent(),
    getActivePromoSlots('home-hero'),
    getActivePromoSlots('home-feed'),
    getSystemSettings<AdSettings>('ad_settings'),
  ]);

  const now = new Date();
  const yest = new Date(now);
  yest.setDate(yest.getDate() - 1);
  const tom = new Date(now);
  tom.setDate(tom.getDate() + 1);

  const yesterdayStr = yest.toISOString().split('T')[0];
  const todayStr = now.toISOString().split('T')[0];
  const tomorrowStr = tom.toISOString().split('T')[0];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'SabiRemix',
    applicationCategory: 'SportsApplication',
    operatingSystem: 'Web',
    description:
      'Split long football accumulators into 2 or 3 balanced tickets, trim risky legs, filter odds, and translate slips across SportyBet, 1xBet, Bet9ja, BetKing, and MSport.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'NGN',
    },
  };

  return (
    <div className="space-y-10 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Hero Section */}
      <ScrollReveal><HeroSection content={homepageContent} /></ScrollReveal>
      <AdSlotBanner slotKey="home_top" adSettings={adSettings} userProfile={profile} />
      {heroPromos.map((promo) => <ScrollReveal key={promo.id} className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8"><PromoSlotCard slot={promo} locale={locale} /></ScrollReveal>)}

      {/* Primary SabiRemix Interactive Workbench */}
      <ScrollReveal>
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RemixWorkbench />
        </section>
      </ScrollReveal>
      <AdSlotBanner slotKey="remix_bottom" adSettings={adSettings} userProfile={profile} />

      {/* Main Core Date-Filtered Predictions Section */}
      <ScrollReveal><section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <PredictionsSectionHeader />

        <PredictionsFeed
          initialDate={todayStr}
          yesterdayStr={yesterdayStr}
          todayStr={todayStr}
          tomorrowStr={tomorrowStr}
          userProfile={profile}
        />
      </section></ScrollReveal>

      {feedPromos.map((promo) => <ScrollReveal key={promo.id} className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8"><PromoSlotCard slot={promo} locale={locale} /></ScrollReveal>)}

      <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <TestimonialsSection testimonials={testimonials.slice(0, 3)} userProfile={profile} featuredOnly />
      </ScrollReveal>

      {/* Featured Blog Insights Section */}
      <ScrollReveal><HomeBlogSection posts={posts} /></ScrollReveal>
    </div>
  );
}



