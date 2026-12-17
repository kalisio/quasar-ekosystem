import { assert, is } from '@kalisio/common-core/predicates'
import { getEventBus, getLocales } from '@kalisio/common-core/runtime'
import { HANDLER_NAMESPACE, QUASAR_NAMESPACE, QUASAR_RESOURCES, applyLocale, prepareLocale } from './runtime/locales.js'

export async function setup (options = {}) {
  assert.that(options, is.plainObject, 'options must be a plain object')
  const { i18n } = options
  // The locale is switched through the global composer, which the legacy mode does not provide
  assert.that(i18n, value => value === undefined || value?.mode === 'composition', 'i18n must be a Vue I18n instance in composition mode')
  const locales = getLocales()
  // Required, as locale changes are applied when they are notified
  const bus = getEventBus()
  if (i18n) i18n.global.fallbackLocale.value = locales.getFallback()
  // Built-in packs do not override the ones the application registered before the setup
  const provided = code => locales.getResources(QUASAR_NAMESPACE, code).some(entry => entry.locale === code)
  const defaults = Object.entries(QUASAR_RESOURCES).filter(([code]) => !provided(code))
  if (defaults.length > 0) locales.registerResources(QUASAR_NAMESPACE, Object.fromEntries(defaults))
  await locales.registerHandler(HANDLER_NAMESPACE, code => prepareLocale(code, i18n))
  // No event is emitted for the initial locale
  applyLocale(locales.getCurrent(), i18n)
  bus.on('locale:changed', ({ data }) => applyLocale(data.locale, i18n))
}
