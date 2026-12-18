import PolicyPageView from '@/components/PolicyPageView';
import { getRequestLocale } from '@/lib/i18n/server';
import { getPageMetadata } from '@/lib/site-content';

export async function generateMetadata() { return getPageMetadata('/privacy', await getRequestLocale(), { title: 'Privacy Policy | SabiRemix', description: 'How SabiRemix handles account and site data.' }); }

export default function PrivacyPage() {
  return <PolicyPageView slug="privacy" />;
}