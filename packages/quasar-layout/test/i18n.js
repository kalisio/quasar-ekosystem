import { createI18n } from 'vue-i18n'

// The components translate their labels with the global vue-i18n instance of the application
export function createTestI18n (messages = {}) {
  return createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false, messages })
}
