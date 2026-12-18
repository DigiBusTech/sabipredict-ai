import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SabiRemix PRO',
    short_name: 'SabiRemix',
    description: 'Bet Slip Splitter, Odds Filter & Multi-Bookmaker Code Studio',
    start_url: '/remix',
    scope: '/',
    display: 'standalone',
    background_color: '#0B132B',
    theme_color: '#0B132B',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icons/icon-192.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icons/icon.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
