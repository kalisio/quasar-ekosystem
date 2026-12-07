import { defineConfig, mergeConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'
import { baseConfig } from '../../vitest.base-config.js'

export default mergeConfig(baseConfig, defineConfig({
  root: import.meta.dirname,
  test: {
    name: 'quasar-graphics',
    projects: [
      {
        test: {
          name: 'schema-utilities',
          environment: 'node',
          include: ['test/utilities/schema.test.js']
        }
      },
      {
        test: {
          name: 'unit',
          setupFiles: ['./test/setup.js'],
          environment: 'happy-dom',
          include: ['test/**/*.test.js'],
          exclude: ['test/**/*.browser.test.js', 'test/utilities/schema.test.js']
        }
      },
      {
        test: {
          name: 'browser',
          setupFiles: ['./test/setup.js'],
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
