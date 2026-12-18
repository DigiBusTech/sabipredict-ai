import PolicyPageView from '@/components/PolicyPageView';
import { getRequestLocale } from '@/lib/i18n/server';
import { getPageMetadata } from '@/lib/site-content';

export async function generateMetadata() { return getPageMetadata('/terms', await getRequestLocale(), { title: 'Terms and Conditions | SabiRemix', description: 'Terms for SabiRemix services and VIP memberships.' }); }

export default function TermsPage() {
  return <PolicyPageView slug="terms" />;
}