import React from 'react';
import { 
  getAdminPredictions, 
  getBlogPosts, 
  getSystemSettings, 
  getSubscriptionPlans,
  getSiteBranding,
  getVipProfiles,
  getSubscriptionReminderLogs,
  getManualPaymentMethods,
  getPendingSubscriptions
} from '@/lib/db';
import { fetchAvailableLeagues } from '@/lib/fixtures-service';
import { getAdminWinningTickets } from '@/lib/winning-tickets';
import { getAdminAffiliateData, getAdminAppeals, getAdminPolicyPages, getAdminTestimonials, getAdminUsers } from '@/lib/growth';
import { getAdminPromoSlots, getAdminSeoMetadata, getHomepageContent } from '@/lib/site-content';
import { 
  SportsmonksSettings, 
  PaymentGatewaySettings, 
  AILLMSettings,
  DataProviderSettings,
  AdSettings
} from '@/lib/types';
import AdminDashboardClient from '@/components/admin/AdminDashboardClient';

export default async function AdminDashboardPage() {
  const [
    predictions,
    posts,
    dataProviderSettings,
    sportsmonksSettings,
    paymentSettings,
    aiSettings,
    plans,
    brandingSettings,
    vipProfiles,
    reminderLogs,
    manualMethods,
    pendingSubscriptions,
    winningTickets,
    testimonials,
    affiliateData,
    appeals,
    users,
    policyPages,
    homepageContent,
    promoSlots,
    seoMetadata,
    adSettings,
  ] = await Promise.all([
    getAdminPredictions(),
    getBlogPosts(false),
    getSystemSettings<DataProviderSettings>('data_provider_settings'),
    getSystemSettings<SportsmonksSettings>('sportsmonks'),
    getSystemSettings<PaymentGatewaySettings>('payment_gateways'),
    getSystemSettings<AILLMSettings>('ai_llm_settings'),
    getSubscriptionPlans(),
    getSiteBranding(),
    getVipProfiles(),
    getSubscriptionReminderLogs(100),
    getManualPaymentMethods(),
    getPendingSubscriptions(),
    getAdminWinningTickets(),
    getAdminTestimonials(),
    getAdminAffiliateData(),
    getAdminAppeals(),
    getAdminUsers(),
    getAdminPolicyPages(),
    getHomepageContent(),
    getAdminPromoSlots(),
    getAdminSeoMetadata(),
    getSystemSettings<AdSettings>('ad_settings'),
  ]);

  const { leagues, activeProvider } = await fetchAvailableLeagues();

  return (
    <AdminDashboardClient
      predictions={predictions}
      posts={posts}
      dataProviderSettings={dataProviderSettings}
      sportsmonksSettings={sportsmonksSettings}
      paymentSettings={paymentSettings}
      aiSettings={aiSettings}
      plans={plans}
      brandingSettings={brandingSettings}
      vipProfiles={vipProfiles}
      reminderLogs={reminderLogs}
      initialLeagues={leagues}
      initialProvider={activeProvider}
      manualMethods={manualMethods}
      pendingSubscriptions={pendingSubscriptions}
      winningTickets={winningTickets}
      adSettings={adSettings}
      testimonials={testimonials}
      affiliateSettings={affiliateData.settings}
      affiliatePayouts={affiliateData.payouts}
      appeals={appeals}
      managedUsers={users}
      policyPages={policyPages}
      asOf={new Date().toISOString()}
      homepageContent={homepageContent}
      promoSlots={promoSlots}
      seoMetadata={seoMetadata}
    />
  );
}


