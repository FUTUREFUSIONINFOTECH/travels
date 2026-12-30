
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const BASE_PATH = '/travels/';

export default defineConfig(() => {
  return {
    // GitHub Pages repository subpath
    base: BASE_PATH,

    plugins: [
      react(),
      tailwindcss(),

      VitePWA({
        registerType: 'autoUpdate',

        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],

        manifest: {
          id: BASE_PATH,
          name: 'FFIT CAB — Future Fusion Info Tech',
          short_name: 'FFIT CAB',
          description:
            'Book rides with instant fare calculation, verify driver OTPs, track live journeys, and manage fleet operations.',

          theme_color: '#14233C',
          background_color: '#F4F6FA',
          display: 'standalone',
          orientation: 'any',

          start_url: BASE_PATH,
          scope: BASE_PATH,

          icons: [
            {
              src: `${BASE_PATH}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${BASE_PATH}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${BASE_PATH}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },

        workbox: {
          globPatterns: [
            '**/*.{js,css,html,ico,png,svg,woff,woff2}',
          ],

          navigateFallback: `${BASE_PATH}index.html`,

          navigateFallbackDenylist: [
            /^\/api\//,
          ],

          runtimeCaching: [
            {
              urlPattern: /\/api\/(state|distance)/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'travelsgo-api-cache',
                networkTimeoutSeconds: 5,

                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24,
                },

                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },

            {
              urlPattern: /\/src\/assets\/images\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'travelsgo-fleet-images',

                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },

                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },

            {
              urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',

                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },

                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },

        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),

      // Copies src/assets into dist/ so existing root-relative
      // asset references continue to resolve in production.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',

        closeBundle(error?: Error): void {
          if (error) return;

          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(
            distDir,
            'src/assets',
          );

          if (
            fs.existsSync(distDir) &&
            fs.existsSync(srcAssets)
          ) {
            fs.cpSync(srcAssets, distAssets, {
              recursive: true,
              force: true,
            });
          }
        },
      },
    ],

    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },

    server: {
      // Preserve AI Studio HMR settings.
      hmr: process.env.DISABLE_HMR !== 'true',

      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {},
    },
  };
});
