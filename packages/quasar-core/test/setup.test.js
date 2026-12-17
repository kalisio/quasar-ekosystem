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
  it('lets the application add a Quasar language', async () => {
    createApplication({ codes: ['de-DE'], resources: { quasar: { de: () => import('quasar/lang/de.js') } } })
    await setup()
    await getLocales().setCurrent('de-DE')
    expect(lastPack()).toBe('de')
  })
  it.each([
    ['before', false],
    ['after', true]
  ])('lets the application override a built-in Quasar language registered %s the setup', async (_, after) => {
    const fr = async () => {
      const { default: pack } = await import('quasar/lang/fr.js')
      return { default: { ...pack, nativeName: 'Custom French' } }
    }
    createApplication({ codes: ['fr'] })
    if (!after) getLocales().registerResources('quasar', { fr })
    await setup()
    if (after) getLocales().registerResources('quasar', { fr })
    await getLocales().setCurrent('fr')
    expect(Lang.set.mock.lastCall[0].nativeName).toBe('Custom French')
  })
  it('keeps the Quasar language when no pack matches', async () => {
    createApplication({ locales: { default: 'sw', fallback: 'sw' } })
    await setup()
    expect(Lang.set).not.toHaveBeenCalled()
  })
  it.each([
    [{ de: { isoName: 'de' } }, 'Quasar language loader must be a function'],
    [{ de: () => ({ default: null }) }, 'Quasar language loader must return a module whose default export is a language pack'],
    [{ de: () => undefined }, 'Quasar language loader must return a module whose default export is a language pack']
  ])('rejects an invalid Quasar language %#', async (quasar, message) => {
    createApplication({ locales: { default: 'de' } })
    getLocales().registerResources('quasar', quasar)
    await expect(setup()).rejects.toThrow(message)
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
