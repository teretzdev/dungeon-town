import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Preview hostnames are supplied at runtime so they never land in the repo.
// Comma-separated: only these exact hosts are allowed.
const previewHosts = (process.env.PREVIEW_HOST ?? '')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    // Only the exact preview hostname is allowed; no blanket allowance.
    allowedHosts: previewHosts.length ? previewHosts : undefined,
  },
  test: {
    // The imported scenes carry their own node:test files; they are not ours to run.
    exclude: ['**/node_modules/**', '**/dist/**', 'vendor/**'],
  },
});
