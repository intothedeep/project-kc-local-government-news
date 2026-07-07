import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      // Mirror tsconfig paths so test imports resolve identically to the app.
      '@': resolve(__dirname, './src'),
    },
  },
  test: {
    // Only run pure lib tests — no DOM/React needed for pagination.ts.
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
