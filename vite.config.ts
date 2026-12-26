import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { analyzeFoodImageWithGemini } from './server/scanFood.ts'

function scanFoodApiPlugin(geminiApiKey: string | undefined): Plugin {
  const handleRequest = (
    req: import('node:http').IncomingMessage,
    res: import('node:http').ServerResponse,
    next: () => void
  ) => {
    if (!req.url?.startsWith('/api/scan-food')) {
      next()
      return
    }
    if (req.method !== 'POST') {
      res.statusCode = 405
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'Metode tidak didukung. Gunakan POST.' }))
      return
    }

    const chunks: Buffer[] = []
    let totalBytes = 0
    const MAX_BYTES = 10 * 1024 * 1024

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length
      if (totalBytes <= MAX_BYTES) {
        chunks.push(chunk)
      }
    })

    req.on('end', () => {
      void (async () => {
        res.setHeader('Content-Type', 'application/json')
        if (totalBytes > MAX_BYTES) {
          res.statusCode = 413
          res.end(JSON.stringify({ error: 'Ukuran gambar terlalu besar (maks 10MB).' }))
          return
        }
        try {
          const raw = Buffer.concat(chunks).toString('utf-8')
          const body = JSON.parse(raw) as { image?: unknown; imageDataUrl?: unknown }
          const imageData =
            typeof body.image === 'string'
              ? body.image
              : typeof body.imageDataUrl === 'string'
                ? body.imageDataUrl
                : ''
          const result = await analyzeFoodImageWithGemini(
            imageData,
            geminiApiKey || process.env.GEMINI_API_KEY
          )
          res.statusCode = result.ok ? 200 : result.status
          res.end(JSON.stringify(result.ok ? result.data : { error: result.error }))
        } catch {
          res.statusCode = 400
          res.end(JSON.stringify({ error: 'Permintaan tidak valid. Coba foto ulang makanan Anda.' }))
        }
      })()
    })
  }

  return {
    name: 'fitlog-scan-food-api',
    configureServer(server) {
      server.middlewares.use(handleRequest)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleRequest)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [
      scanFoodApiPlugin(env.GEMINI_API_KEY),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg'],
        manifest: {
          name: 'FitLog — Calorie & Protein Tracker',
          short_name: 'FitLog',
          description: 'Calorie & Protein Tracker dengan Scan Foto Makanan AI.',
          theme_color: '#09090b',
          background_color: '#09090b',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/maskable-icon-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        },
      }),
    ],
  }
})
