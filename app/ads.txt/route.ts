import { createAdminClient } from '@/utils/supabase/admin';
import type { AdSettings } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('system_settings')
    .select('value')
    .eq('key', 'ad_settings')
    .maybeSingle();

  if (error) {
    console.error('Unable to load AdSense settings for ads.txt:', error.message);
    return new Response('Unable to load AdSense settings', {
      status: 500,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const settings = data?.value as AdSettings | undefined;
  const publisherId = settings?.adsense_client_id?.trim().match(/^ca-pub-(\d+)$/);

  if (!publisherId) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  return new Response(
    `google.com, pub-${publisherId[1]}, DIRECT, f08c47fec0942fa0\n`,
    {
      headers: {
        'Cache-Control': 'public, max-age=300',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    }
  );
}
