import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'node:fs';
import path from 'node:path';

const resolveAppSrc = (submoduleName: string, siblingName: string) => {
  const subPath = path.resolve(__dirname, 'apps', submoduleName, 'src');
  if (fs.existsSync(subPath)) return subPath;
  return path.resolve(__dirname, '..', siblingName, 'src');
};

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
      '@travel': resolveAppSrc('travel', 'travel-app'),
      '@closet': resolveAppSrc('closet', 'closet-app'),
      '@field-guide': resolveAppSrc('field-guide', 'field-guide'),
      '@recipes': resolveAppSrc('recipes', 'recipe-app'),
      '@beauty': resolveAppSrc('beauty', 'beauty-app'),
      '@cinema': resolveAppSrc('cinema', 'cinema-app'),
      '@books': resolveAppSrc('books', 'books-app'),
      '@rituals': path.resolve(__dirname, 'apps/rituals/src'),
      '@records': path.resolve(__dirname, 'apps/records/src'),
    },
    dedupe: ['react', 'react-dom', '@supabase/supabase-js', 'leaflet', 'lucide-react', 'idb'],
  },
  server: {
    fs: {
      allow: [path.resolve(__dirname, '..')],
    },
  },
});
