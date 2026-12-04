import { defineConfig, mergeConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'
import { baseConfig } from '../../vitest.base-config.js'

export default mergeConfig(baseConfig, defineConfig({
  root: import.meta.dirname,
  test: {
    name: 'quasar-graphics',
    setupFiles: ['./test/setup.js'],
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'happy-dom',
          include: ['test/**/*.test.js'],
          exclude: ['test/**/*.browser.test.js']
        }
      },
      {
        test: {
          name: 'browser',
          include: ['test/**/*.browser.test.js'],
          browser: {
            enabled: true,
            headless: true,
            ui: false,
            provider: playwright(),
            instances: [
              { browser: 'chromium' }
            ]
          }
        }
      }
    ]
  }
}))
