import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// On dicra.nabard.org the CDN sends the content security policy as a response
// header for every path, so the production page must not carry its own copy.
// The pre-prod host sends no such header and keeps the tag from index.html.
const policyFromHeaderInProduction = (mode: string): Plugin => ({
  name: 'policy-from-header-in-production',
  transformIndexHtml: (html) =>
    mode === 'production'
      ? html.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, '')
      : html,
});

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), policyFromHeaderInProduction(mode)],
  base: '/climate/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  json: {
    stringify: true,
  },
}));
