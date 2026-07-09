import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MeritoLab',
    short_name: 'MeritoLab',
    description: 'Simulacros de exámenes de Estado con tutor IA',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#2554ec',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
