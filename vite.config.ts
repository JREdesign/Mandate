import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { prepareFlags } from './scripts/prepare-flags';

prepareFlags();

export default defineConfig(({ command, isPreview, mode }) => ({
  plugins: [react(), tailwindcss()],
  define: {
    __MANDATE_INTERNAL_TOOLS__: JSON.stringify((command === 'serve' && !isPreview) || mode === 'internal'),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('.', import.meta.url)),
    },
  },
  server: {
    allowedHosts: true,
    cors: true,
    hmr: process.env.DISABLE_HMR !== 'true',
    ws: process.env.DISABLE_HMR === 'true' ? false : undefined,
  },
}));
