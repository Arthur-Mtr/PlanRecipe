/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    // PWA (phase 10) : manifeste + service worker Workbox qui met en cache toute l'application
    // pour un usage hors connexion. La mise à jour est proposée à l'utilisateur (UpdatePrompt),
    // jamais imposée en cours d'utilisation. Les données IndexedDB ne sont pas concernées.
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      // Le manifeste est demandé avec les cookies : nécessaire derrière la protection d'accès.
      useCredentials: true,
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'PlanRecipe',
        short_name: 'PlanRecipe',
        description: 'Planification alimentaire personnelle',
        lang: 'fr',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#f6f7f5',
        theme_color: '#2f7d5b',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        navigateFallback: '/index.html',
        // Page de connexion servie par la protection d'accès : jamais depuis le cache.
        navigateFallbackDenylist: [/^\/__acces/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'deploy/**/*.test.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
