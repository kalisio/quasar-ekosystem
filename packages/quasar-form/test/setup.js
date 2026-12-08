import { afterEach, beforeEach } from 'vitest'
import { createI18n } from 'vue-i18n'
import { config } from '@vue/test-utils'
import { Dialog } from 'quasar'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'

installQuasarPlugin({ plugins: { Dialog } })

config.global.stubs = {
  KAction: true
}

export let i18n

beforeEach(() => {
  i18n = createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false })
  config.global.plugins.push(i18n)
})

afterEach(() => {
  config.global.plugins.pop()
})
