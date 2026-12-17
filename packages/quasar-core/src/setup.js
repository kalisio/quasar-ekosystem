import { assert, is } from '@kalisio/common-core/predicates'
import { getEventBus, getLocales } from '@kalisio/common-core/runtime'
import { DEFAULT_QUASAR_LANGUAGES, HANDLER_NAMESPACE, QUASAR_NAMESPACE, applyLocale, prepareLocale, toQuasarResources } from './runtime/locales.js'

export async function setup (options = {}) {
  assert.that(options, is.plainObject, 'options must be a plain object')
  const { i18n, quasarLanguages = DEFAULT_QUASAR_LANGUAGES } = options
  // The locale is switched through the global composer, which the legacy mode does not provide
  assert.that(i18n, value => value === undefined || value?.mode === 'composition', 'i18n must be a Vue I18n instance in composition mode')
  assert.that(quasarLanguages, value => is.plainObject(value) && Object.values(value).every(is.function), 'quasarLanguages must be an object of loaders')
  const locales = getLocales()
  // Required, as locale changes are applied when they are notified
  const bus = getEventBus()
  if (i18n) i18n.global.fallbackLocale.value = locales.getFallback()
  locales.registerResources(QUASAR_NAMESPACE, toQuasarResources(quasarLanguages))
  await locales.registerHandler(HANDLER_NAMESPACE, code => prepareLocale(code, i18n))
  // No event is emitted for the initial locale
  applyLocale(locales.getCurrent(), i18n)
  bus.on('locale:changed', ({ data }) => applyLocale(data.locale, i18n))
}
