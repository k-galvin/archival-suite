import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

const appSrc = (name: string) => path.resolve(__dirname, 'apps', name, 'src');

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        name: 'Archival Suite',
        short_name: 'Archival',
        description: 'Personal archive: Wardrobe, Beauty, Field Guide, Travel, Books, Cinema, Records, Recipes & Wellness',
        theme_color: '#fcfcfb',
        background_color: '#fcfcfb',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@archival/ui': path.resolve(__dirname, 'packages/ui/src/index.ts'),
      '@archival/supabase': path.resolve(__dirname, 'packages/supabase/src/index.ts'),
      '@travel': appSrc('travel'),
      '@closet': appSrc('closet'),
      '@field-guide': appSrc('field-guide'),
      '@recipes': appSrc('recipes'),
      '@beauty': appSrc('beauty'),
      '@cinema': appSrc('cinema'),
      '@books': appSrc('books'),
      '@rituals': appSrc('rituals'),
      '@records': appSrc('records'),
    },
    dedupe: ['react', 'react-dom', '@supabase/supabase-js', 'leaflet', 'lucide-react', 'idb'],
  },
});
