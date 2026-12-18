import { getPolicyPage } from '@/lib/growth';
import { PolicyPage } from '@/lib/types';
import { getRequestLocale } from '@/lib/i18n/server';

const FALLBACK_POLICIES: Record<PolicyPage['slug'], { title: string; content: string }> = {
  terms: {
    title: 'Terms and Conditions',
    content: `1. Acceptance of Terms
By accessing or using SabiRemix, you agree to be bound by these Terms and Conditions and our Disclaimer. You must be at least 18 years old (or the legal age for sports betting in your jurisdiction).

2. Nature of the Service
SabiRemix provides bet-slip formatting, splitting, odds filtering, market translation, and statistical football analytics. SabiRemix is not a bookmaker, does not accept wagers, and does not guarantee betting outcomes.

3. Accounts & Usage Limits
Guest visitors, Free account holders, and VIP Pro members are subject to the daily remix, leg count, and OCR limits displayed on the Pricing page. Abuse, automated scraping, or credential sharing may result in account suspension.

4. Subscriptions & Payments
VIP Pro subscriptions unlock unlimited slip remixing, unlimited screenshot OCR, and VIP Lounge predictions for the selected billing interval. Always verify live odds on SportyBet, 1xBet, Bet9ja, BetKing, or MSport before placing any bet.`,
  },
  privacy: {
    title: 'Privacy Policy',
    content: `1. Information We Collect
When you create an account, we collect your email address and basic profile details via Supabase Authentication. For guest visitors, we use lightweight functional cookies to track daily remix quotas and preferred language.

2. How We Use Your Data
We use your data to authenticate your account, enforce plan limits, manage VIP subscriptions, and deliver requested notifications. We do not sell your personal email or account data to third parties.

3. Uploaded Slips & Screenshots
Booking codes, pasted slip text, and uploaded slip screenshots are processed solely to extract and format your selections. Shareable SRX- tickets are stored so anyone with the link can load the remixed slip.

4. Advertising & Analytics
We may use Google AdSense or partner banners for non-VIP users. You can manage cookie preferences in your browser settings at any time.`,
  },
  'affiliate-policy': {
    title: 'Affiliate Policy',
    content: `1. Program Eligibility
Active VIP Pro members can participate in the SabiRemix Affiliate Program using their unique referral link from the VIP Affiliate dashboard.

2. Commission & Attribution
Commissions apply to qualified paid VIP Pro subscriptions referred through your tracking link and verified after payment approval. Self-referrals and fraudulent signups are disqualified.

3. Payouts
Payout requests can be submitted once your approved balance reaches the minimum threshold configured in your Affiliate dashboard. Payouts are reviewed and settled by the admin team.`,
  },
};

export default async function PolicyPageView({ slug }: { slug: PolicyPage['slug'] }) {
  const locale = await getRequestLocale();
  const page = await getPolicyPage(slug, locale);
  const fallback = FALLBACK_POLICIES[slug] || {
    title: 'Policy',
    content: 'This policy page is being prepared.',
  };

  const title = page?.title || fallback.title;
  const content = page?.content || fallback.content;
  const updatedLabel = page?.updated_at
    ? new Date(page.updated_at).toLocaleDateString()
    : 'December 2026';

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <p className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
        SabiRemix Policies
      </p>
      <h1 className="mt-2 text-3xl font-black text-white">{title}</h1>
      <p className="mt-2 text-[10px] text-slate-500">Updated {updatedLabel}</p>
      <div className="mt-8 min-h-40 whitespace-pre-wrap rounded-xl border border-[#25314D] bg-[#111C38] p-5 text-sm leading-relaxed text-slate-300">
        {content}
      </div>
    </article>
  );
}
