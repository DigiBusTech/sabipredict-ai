import type { MetadataRoute } from 'next';
import { createAdminClient } from '@/utils/supabase/admin';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sabiremix.com').replace(/\/$/, '');
  const coreRoutes: MetadataRoute.Sitemap = [
    { url: `${origin}`, lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
    { url: `${origin}/remix`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.95 },
    { url: `${origin}/predictions`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${origin}/pricing`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
    { url: `${origin}/vip`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
    { url: `${origin}/blog`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.75 },
    { url: `${origin}/disclaimer`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
  ];

  try {
    const supabase = createAdminClient();
    const [{ data: pages }, { data: posts }] = await Promise.all([
      supabase.from('seo_metadata').select('path, updated_at').eq('no_index', false),
      supabase.from('blog_posts').select('slug, updated_at').eq('published', true),
    ]);

    const seen = new Set(coreRoutes.map((r) => r.url));
    const staticPages = (pages || [])
      .filter((page) => !page.path.startsWith('/blog/'))
      .map((page) => ({
        url: `${origin}${page.path === '/' ? '' : page.path}`,
        lastModified: page.updated_at ? new Date(page.updated_at) : new Date(),
        changeFrequency: (page.path === '/' ? 'daily' : 'weekly') as 'daily' | 'weekly',
        priority: page.path === '/' ? 1 : 0.7,
      }))
      .filter((r) => !seen.has(r.url));

    const blogPages = (posts || []).map((post) => ({
      url: `${origin}/blog/${post.slug}`,
      lastModified: post.updated_at ? new Date(post.updated_at) : new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }));

    return [...coreRoutes, ...staticPages, ...blogPages];
  } catch {
    return coreRoutes;
  }
}