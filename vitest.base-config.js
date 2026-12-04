import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'

export const baseConfig = defineConfig({
  plugins: [
    vue({
      template: {
        transformAssetUrls
      }
    }),
    quasar()
  ],
  test: {
    globals: true,
    silent: false,
    testTimeout: 30000,
    server: {
      deps: {
        inline: ['quasar']
      }
    },
    coverage: {
      provider: 'v8',
      clean: true,
      include: ['src/**/*.js', 'src/**/*.vue'],
      exclude: [
        'node_modules/**',
        'dist/**',
        'test/**',
        '*.config.js'
      ],
      reporter: ['text', 'html', 'lcov'],
      reportsDirectory: './coverage/'
    }
  }
})
