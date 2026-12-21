import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: { include: ['tests/**/*.test.ts'] },
  build: {
    rollupOptions: {
      // Let the Dashboard dynamic import own its charts and share common React dependencies.
      output: { manualChunks: { mock: ['msw', 'msw/browser'] } },
    },
  },
});
