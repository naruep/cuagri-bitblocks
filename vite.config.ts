import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// base './' => the same build works on a GitHub Pages sub-path and on the faculty server.
export default defineConfig({
  base: './',
  // school iPads can be on old Safari: without this the minifier writes `(width<=1240px)`,
  // which Safari below 16.4 ignores, so none of the screen-size rules apply there
  build: { cssTarget: ['chrome87', 'safari14'] },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'logo-emblem.png'],
      manifest: {
        name: 'BitBlocks คณะเกษตรศาสตร์บูรณาการ',
        short_name: 'BitBlocks',
        description: 'Block coding for micro:bit with the ELECFREAKS Smart Science IoT Kit',
        lang: 'th',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#1e293b',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
});
