import { is } from '@kalisio/common-core/predicates'
import { getLocales } from '@kalisio/common-core/runtime'
import { Lang } from 'quasar'

export const HANDLER_NAMESPACE = 'quasar-core'
export const QUASAR_NAMESPACE = 'quasar'
export const I18N_NAMESPACE = 'i18n'

// Quasar language packs supported by default, registered by the setup
export const QUASAR_RESOURCES = {
  en: () => import('quasar/lang/en-US.js'),
  fr: () => import('quasar/lang/fr.js')
}

// Quasar language pack prepared for each application locale, if any
const packs = new Map()
// Translations returned by each resource, so that a loader is only called once
const translations = new WeakMap()

async function loadPack (code) {
  const [entry] = getLocales().getResources(QUASAR_NAMESPACE, code)
  // Without a matching pack, Quasar keeps its current language
  if (!entry) return
  if (!is.function(entry.resource)) throw new TypeError('Quasar language loader must be a function')
  const pack = (await entry.resource())?.default
  if (!is.plainObject(pack) || !is.nonEmptyString(pack.isoName)) {
    throw new TypeError('Quasar language loader must return a module whose default export is a language pack')
  }
  return pack
}

async function loadTranslations (resource) {
  if (!translations.has(resource)) {
    const messages = is.function(resource) ? await resource() : resource
    if (!is.plainObject(messages)) throw new TypeError('Translations must be a plain object')
    translations.set(resource, messages)
  }
  return translations.get(resource)
}

// Locale handler: loads everything first, so that a failure changes nothing
export async function prepareLocale (code, i18n) {
  // Contributions come most specific and newest first, they are merged the other way round
  const entries = i18n ? getLocales().getResources(I18N_NAMESPACE, code).reverse() : []
  const [pack, messages] = await Promise.all([
    loadPack(code),
    Promise.all(entries.map(({ resource }) => loadTranslations(resource)))
  ])
  packs.set(code, pack)
  // Messages of a locale that is not displayed yet do not change the interface
  entries.forEach(({ locale }, index) => i18n.global.mergeLocaleMessage(locale, messages[index]))
}

export function applyLocale (code, i18n) {
  if (i18n) i18n.global.locale.value = code
  const pack = packs.get(code)
  if (pack) Lang.set(pack)
}
