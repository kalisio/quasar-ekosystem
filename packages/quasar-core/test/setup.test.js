import { createI18n } from 'vue-i18n'

vi.mock('quasar', () => ({ Lang: { set: vi.fn() } }))

let createLocales
let createEventBus
let getLocales
let setup
let Lang

beforeEach(async () => {
  vi.resetModules()
  ;({ createLocales, createEventBus, getLocales } = await import('@kalisio/common-core/runtime'))
  ;({ setup } = await import('../src/setup.js'))
  ;({ Lang } = await import('quasar'))
})

function createApplication ({ locales = {}, codes = [], resources = {} } = {}) {
  createEventBus()
  createLocales(locales)
  for (const code of codes) getLocales().register(code)
  for (const [namespace, contribution] of Object.entries(resources)) getLocales().registerResources(namespace, contribution)
  return createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false, messages: {} })
}

function lastPack () {
  return Lang.set.mock.lastCall?.[0]?.isoName
}

describe('setup', () => {
  it('prepares and applies the current locale', async () => {
    const i18n = createApplication({
      locales: { default: 'fr-CA', fallback: 'en' },
      resources: { i18n: { en: { hello: 'Hello' }, fr: () => ({ hello: 'Bonjour' }) } }
    })
    await setup({ i18n })
    expect(i18n.global.locale.value).toBe('fr-CA')
    expect(i18n.global.fallbackLocale.value).toBe('en')
    expect(i18n.global.t('hello')).toBe('Bonjour')
    expect(lastPack()).toBe('fr')
  })
  it('applies a locale change to the translations and the Quasar language together', async () => {
    const i18n = createApplication({ codes: ['fr'], resources: { i18n: { en: { hello: 'Hello' }, fr: { hello: 'Bonjour' } } } })
    await setup({ i18n })
    expect(i18n.global.t('hello')).toBe('Hello')
    expect(lastPack()).toBe('en-US')
    await getLocales().setCurrent('fr')
    expect(i18n.global.locale.value).toBe('fr')
    expect(i18n.global.t('hello')).toBe('Bonjour')
    expect(lastPack()).toBe('fr')
  })
  it.each([
    ['translations', { i18n: { de: () => Promise.reject(new Error('load failed')) } }],
    ['Quasar language', { quasar: { de: () => Promise.reject(new Error('load failed')) } }]
  ])('keeps the whole interface in the current locale when the %s cannot be loaded', async (_, resources) => {
    const i18n = createApplication({ codes: ['de'], resources: { ...resources, i18n: { en: { hello: 'Hello' }, ...resources.i18n } } })
    getLocales().registerResources('i18n', { de: { hello: 'Hallo' } })
    await setup({ i18n })
    const calls = Lang.set.mock.calls.length
    await expect(getLocales().setCurrent('de')).rejects.toThrow('load failed')
    expect(getLocales().getCurrent()).toBe('en')
    expect(i18n.global.locale.value).toBe('en')
    expect(i18n.global.getLocaleMessage('de')).toEqual({})
    expect(Lang.set).toHaveBeenCalledTimes(calls)
  })
  it('merges specific and newer translations over parent and older ones', async () => {
    const i18n = createApplication({
      locales: { default: 'fr-CA' },
      codes: ['fr'],
      resources: { i18n: { fr: { title: 'Ancien', subtitle: 'Sous-titre' } } }
    })
    getLocales().registerResources('i18n', { fr: { title: 'Nouveau' }, 'fr-CA': { title: 'Québec' } })
    await setup({ i18n })
    expect(i18n.global.t('title')).toBe('Québec')
    expect(i18n.global.t('subtitle')).toBe('Sous-titre')
    await getLocales().setCurrent('fr')
    expect(i18n.global.t('title')).toBe('Nouveau')
  })
  it('calls a translation loader only once', async () => {
    const load = vi.fn(async () => ({ hello: 'Bonjour' }))
    const i18n = createApplication({ codes: ['fr'], resources: { i18n: { fr: load } } })
    await setup({ i18n })
    await getLocales().setCurrent('fr')
    await getLocales().setCurrent('en')
    await getLocales().setCurrent('fr')
    expect(load).toHaveBeenCalledOnce()
    expect(i18n.global.t('hello')).toBe('Bonjour')
  })
  it('only links the Quasar language without a Vue I18n instance', async () => {
    createApplication({ codes: ['fr'] })
    await setup()
    expect(lastPack()).toBe('en-US')
    await getLocales().setCurrent('fr')
    expect(lastPack()).toBe('fr')
  })
  it('uses US English for plain English', async () => {
    createApplication({ locales: { default: 'en-GB', fallback: 'fr' } })
    await setup()
    expect(lastPack()).toBe('en-US')
  })
  it('replaces the default languages with the given ones', async () => {
    createApplication({ locales: { default: 'fr', fallback: 'fr' }, codes: ['de-AT'] })
    await setup({ quasarLanguages: { de: () => import('quasar/lang/de.js') } })
    expect(Lang.set).not.toHaveBeenCalled()
    await getLocales().setCurrent('de-AT')
    expect(lastPack()).toBe('de')
  })
  it('accepts language packs with an .mjs extension', async () => {
    createApplication({ locales: { default: 'de' } })
    await setup({ quasarLanguages: { '/lang/de.mjs': () => import('quasar/lang/de.js') } })
    expect(lastPack()).toBe('de')
  })
  it('accepts the languages selected with import.meta.glob', async () => {
    const quasarLanguages = import.meta.glob('/node_modules/quasar/lang/{en-US,de-CH,kur-CKB}.js')
    expect(Object.keys(quasarLanguages)).toHaveLength(3)
    createApplication({ locales: { default: 'de-CH' }, codes: ['en-US'] })
    await setup({ quasarLanguages })
    expect(lastPack()).toBe('de-CH')
    await getLocales().setCurrent('en')
    expect(lastPack()).toBe('en-US')
    // Invalid tags kept by Quasar for compatibility are ignored
    expect(getLocales().getResources('quasar', 'kur').map(({ locale }) => locale)).toEqual(['en'])
  })
  it('keeps a plain English language given by the application', async () => {
    const en = async () => {
      const { default: pack } = await import('quasar/lang/en-GB.js')
      return { default: pack }
    }
    createApplication()
    await setup({ quasarLanguages: { en, 'en-US': () => import('quasar/lang/en-US.js') } })
    expect(lastPack()).toBe('en-GB')
  })
  it('keeps the Quasar language when no pack matches', async () => {
    createApplication({ locales: { default: 'sw', fallback: 'sw' } })
    await setup()
    expect(Lang.set).not.toHaveBeenCalled()
  })
  it.each([
    [{ de: () => ({ default: null }) }, 'Quasar language loader must return a module whose default export is a language pack'],
    [{ de: () => undefined }, 'Quasar language loader must return a module whose default export is a language pack']
  ])('rejects an invalid Quasar language %#', async (quasarLanguages, message) => {
    createApplication({ locales: { default: 'de' } })
    await expect(setup({ quasarLanguages })).rejects.toThrow(message)
  })
  it('rejects a Quasar language resource that is not a loader', async () => {
    createApplication({ locales: { default: 'de' }, resources: { quasar: { de: { isoName: 'de' } } } })
    await expect(setup()).rejects.toThrow('Quasar language loader must be a function')
  })
  it('rejects an empty language tag', async () => {
    createApplication()
    await expect(setup({ quasarLanguages: { '': () => import('quasar/lang/de.js') } })).rejects.toThrow('locale must be a non-empty string')
  })
  it.each([
    [{ de: { isoName: 'de' } }],
    [['de']],
    ['de']
  ])('rejects invalid languages %j', async (quasarLanguages) => {
    createApplication()
    await expect(setup({ quasarLanguages })).rejects.toThrow('quasarLanguages must be an object of loaders')
  })
  it('rejects invalid translations', async () => {
    const i18n = createApplication({ resources: { i18n: { en: () => 'Hello' } } })
    await expect(setup({ i18n })).rejects.toThrow('Translations must be a plain object')
  })
  it.each([
    ['legacy instance', { i18n: createI18n({ legacy: true }) }, 'i18n must be a Vue I18n instance in composition mode'],
    ['composer', { i18n: createI18n({ legacy: false }).global }, 'i18n must be a Vue I18n instance in composition mode'],
    ['non-object options', 'fr', 'options must be a plain object']
  ])('rejects a %s', async (_, options, message) => {
    createApplication()
    await expect(setup(options)).rejects.toThrow(message)
  })
  it('requires the locales', async () => {
    createEventBus()
    await expect(setup()).rejects.toThrow('Locales have not been created')
  })
  it('requires the event bus', async () => {
    createLocales()
    await expect(setup()).rejects.toThrow('Event bus has not been created')
  })
  it('rejects a second call', async () => {
    const i18n = createApplication()
    await setup({ i18n })
    await expect(setup({ i18n })).rejects.toThrow('entry already registered: quasar-core')
  })
})
