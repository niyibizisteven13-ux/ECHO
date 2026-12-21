import type { MetadataRoute } from 'next';

/** Lets people add Echo to their home screen like an app (Android and iPhone). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Tornship',
    short_name: 'Tornship',
    description: 'Real problems, confirmed by real people, turned into businesses.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#000000',
    theme_color: '#000000',
    categories: ['social', 'business', 'productivity'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
