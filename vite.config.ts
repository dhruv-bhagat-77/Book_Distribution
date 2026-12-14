/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

/** BookDistributionApi address used while developing (dotnet run --launch-profile http). */
const API_URL = process.env.API_URL ?? 'http://localhost:5004'

export default defineConfig({
  plugins: [
    vue(),
    // Installable app: manifest + service worker that caches the app itself so it opens instantly and offline.
    // API calls (/api/...) are never cached: stock and sales always come from the server.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icon.svg'],
      manifest: {
        name: 'Book distribution',
        short_name: 'Books',
        description: 'Stock, sales and cash count for book distribution',
        lang: 'en-IN',
        theme_color: '#3a1c5c',
        background_color: '#1b1240',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/\/api\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  base: './',
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // forward /api calls to the .NET API so the app and API look like one site
  server: { proxy: { '/api': API_URL } },
  preview: { proxy: { '/api': API_URL } },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.ts'],
  },
})
