import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'robots.txt'],
      manifest: {
        name: 'منظومة المذاكرة',
        short_name: 'منظومة المذاكرة',
        description: 'منصة متطورة تبني لك خطة مذاكرة تتابعية متكاملة للقدرات والتحصيلي، مع تقويم ذكي، تتبع دقيق، وشعلة استمرارية.',
        lang: 'ar',
        dir: 'rtl',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0c0c0f',
        theme_color: '#0c0c0f',
        categories: ['education', 'productivity'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
        // Supabase is imported on demand. Do not download its chunks for every
        // anonymous PWA install; cache them at runtime after auth first needs them.
        globIgnores: ['**/supabase-*.js'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /^\\/assets\\/supabase-[^/]+\\.js$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'supabase-runtime-chunks',
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-stylesheets',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // Keep shared framework and data-client dependencies separate from route chunks.
        // This reduces repeated vendor bytes while preserving tree-shaking for icons.
        manualChunks(id) {
          const moduleId = id;

          if (
            moduleId.includes('/node_modules/react/') ||
            moduleId.includes('/node_modules/react-dom/') ||
            moduleId.includes('/node_modules/react-router-dom/') ||
            moduleId.includes('/node_modules/react-router/') ||
            moduleId.includes('/node_modules/@remix-run/router/') ||
            moduleId.includes('/node_modules/scheduler/')
          ) {
            return 'framework-vendor';
          }

          if (moduleId.includes('/node_modules/@supabase/')) {
            return 'supabase-vendor';
          }


          return undefined;
        },
      },
    },
  },
  server: { host: true, port: 5173 },
});
