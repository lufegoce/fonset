import withPWAInit from 'next-pwa';

const withPWA = withPWAInit({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  // Offline: los paquetes de simulacro descargados se sirven desde el SW;
  // las respuestas offline se encolan en IndexedDB (Background Sync).
  runtimeCaching: [
    {
      urlPattern: /\/offline-packs\/.*/,
      handler: 'CacheFirst',
      options: { cacheName: 'simulacros-offline', expiration: { maxAgeSeconds: 7 * 24 * 3600 } },
    },
  ],
});

/** @type {import('next').NextConfig} */
export default withPWA({
  reactStrictMode: true,
  images: { formats: ['image/avif', 'image/webp'] },
});
