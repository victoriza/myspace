/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { seoLanding } from './seo/landing.ts'

/** Runs api/relay.ts inside `npm run dev`, so the app works locally without the Vercel CLI. */
function relayDev(): Plugin {
  return {
    name: 'relay-dev',
    configureServer(server) {
      server.middlewares.use('/api/relay', async (req, res) => {
        const mod = await server.ssrLoadModule('/api/relay.ts')
        const headers = new Headers()
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
        const response: Response = await mod.GET(new Request('http://' + (req.headers.host || 'localhost') + req.originalUrl, { headers }))
        res.statusCode = response.status
        response.headers.forEach((v, k) => res.setHeader(k, v))
        res.end(Buffer.from(await response.arrayBuffer()))
      })
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    relayDev(),
    seoLanding(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'favicon-dusk.svg', 'favicon-night.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Balcó',
        short_name: 'Balcó',
        description: 'Lo bueno del mundo y planes cerca de ti. Un feed tranquilo que se acaba.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F7F3EA',
        theme_color: '#1E2952',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // v0.29: long-press the app icon (one language only in a manifest: Spanish, the app's default).
        shortcuts: [
          { name: 'Feed', short_name: 'Feed', url: '/#/feed', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Ciudad', short_name: 'Ciudad', url: '/#/city', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Música esta noche', short_name: 'Esta noche', url: '/#/city/musica', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'El cielo de esta noche', short_name: 'El cielo', url: '/#/sky', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        // v0.38.2: files (sitemap.xml, robots.txt, the preview image…) are never answered with the app's page.
        // v0.39.1: the Ciudad web pages (/escena/, /en/musica/…) always come from the server, never as the app.
        navigateFallbackDenylist: [/^\/api\//, /\.[a-z0-9]+$/i, /^\/(?:(?:en|ca)\/)?(?:escena|musica|cine|comer-y-beber|libros)\/?$/],
        // Our own fonts (Latin only) are kept for offline use, so headings never fall back to Georgia.
        globPatterns: ['**/*.{js,css,html,svg}', '**/*-latin-wght-normal-*.woff2'],
        // v0.20.3: pictures, thumbnails and source icons are kept on the phone for a day (any site, whatever its own
        // cache headers), so switching tabs doesn't download them again and today's pictures show offline too.
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'sf-images-v1',
              expiration: { maxEntries: 150, maxAgeSeconds: 24 * 60 * 60, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    // Browser tests (dark mode, contrast on the sky) run with Playwright: npm run test:e2e
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
  },
})
