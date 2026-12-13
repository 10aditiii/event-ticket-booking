/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // During development, forward /api requests to the Express backend,
    // so the browser sees one origin and no CORS setup is needed.
    proxy: { '/api': 'http://localhost:3000' },
  },
  test: {
    environment: 'jsdom', // a fake browser DOM for component tests
    globals: true, // describe/it/expect without imports
    setupFiles: './src/test/setup.ts',
    css: false,
    // Every test starts with fresh mocks: no call counts or fake replies leak between tests.
    mockReset: true,
  },
});
