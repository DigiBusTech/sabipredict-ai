import type { MetadataRoute } from 'next';
import { getSiteBranding } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const branding = await getSiteBranding();
  const siteName = branding?.site_name?.trim() || 'SabiRemix';
  const customIcon = branding?.favicon_url?.trim();
  const manifestIcons =
    customIcon &&
    (/^data:image\/(?:png|svg\+xml|webp)/i.test(customIcon) ||
      /\.(?:png|jpe?g|webp|svg)(?:[?#].*)?$/i.test(customIcon))
      ? [{ src: customIcon, purpose: 'any' as const }]
      : [];

  return {
    name: siteName,
    short_name: siteName,
    description:
      branding?.site_tagline ||
      'Bet Slip Splitter, Odds Filter & Multi-Bookmaker Code Studio',
    start_url: '/remix',
    scope: '/',
    display: 'standalone',
    background_color: '#0B132B',
    theme_color: '#0B132B',
    orientation: 'portrait-primary',
    icons: [
      ...manifestIcons,
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
