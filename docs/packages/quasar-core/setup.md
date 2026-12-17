---
title: setup
description: Link the Quasar language and Vue I18n to the locales of the application.
---

# setup

Links the Quasar language pack and, when an instance is given, Vue I18n to the [common-core locales](https://kalisio.github.io/common-ekosystem/packages/common-core/runtime/locales.html). Whoever creates the Vue I18n instance decides its configuration, the setup links it to the locales.

The setup registers the Quasar language packs of the application under the `quasar` namespace, US English (`en-US`) and French (`fr`) by default, and a locale handler that prepares each new locale before it becomes current:

- it loads the Quasar language pack that best matches the locale,
- with a Vue I18n instance, it loads the translations of the `i18n` namespace for the locale, its parent tags and the fallback locale, and merges them into the instance. Specific and newer contributions take precedence. A translation loader is only called once.

The application chooses its Quasar language packs with `quasarLanguages`, usually with `import.meta.glob`, so that only these packs end up in its build. Each pack is loaded only when its locale is selected. A locale uses the pack of its closest parent tag, so `de-AT` uses `de`, then the pack of the fallback locale. Plain English uses `en-US`, as Quasar has no plain English pack.

When `locale:changed` is emitted on the [event bus of the application](https://kalisio.github.io/common-ekosystem/packages/common-core/runtime/event-bus.html), the setup switches the locale of the instance and applies the Quasar language pack together. If a loading fails, the locale does not change, so the whole interface stays in the current language. Without a matching pack, Quasar keeps its current language.

First run the [common-core setup](https://kalisio.github.io/common-ekosystem/packages/common-core/setup.html) with a locale configuration, register the translations, then call `setup()` during the initialization of the application, before the locale can change.

## Signature

```js
await setup(options = {})
```

## Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `options` | `object` | no | `{}` | Setup options. |
| `options.i18n` | `I18n` | no | — | Vue I18n instance created with `legacy: false`. Its `locale` and `fallbackLocale` are set from the locales. |
| `options.quasarLanguages` | `object` | no | `en-US` and `fr` | Loaders of the Quasar language packs of the application, keyed by locale tag or by file path as returned by `import.meta.glob`. It replaces the default packs. Paths whose file name is not a valid locale tag, such as `kur-CKB`, are ignored. |

## Returns

| Type | Description |
|---|---|
| `Promise<void>` | Resolves once the current locale has been prepared and applied. |

## Throws

Rejects with `AssertionError` if the locales or the event bus have not been created, with an error on a second call, and with the error of a loading. Development assertions reject non-plain options, an instance in legacy mode and languages that are not an object of loaders.

## Examples

```js
import { createApp } from 'vue'
import { Quasar } from 'quasar'
import { createI18n } from 'vue-i18n'
import { setup as setupCore } from '@kalisio/common-core/setup'
import { getLocales } from '@kalisio/common-core/runtime'
import { setup } from '@kalisio/quasar-core/setup'
import App from './App.vue'

setupCore({ locales: { default: 'fr', fallback: 'en' } })
const locales = getLocales()
locales.register('de')
locales.registerResources('i18n', {
  en: { app: { title: 'Layer catalog' } },
  fr: () => import('./translations/fr.json').then(module => module.default),
  de: () => import('./translations/de.json').then(module => module.default)
})

const i18n = createI18n({ legacy: false, missingWarn: false })
await setup({
  i18n,
  // Only these packs end up in the build of the application
  quasarLanguages: import.meta.glob('/node_modules/quasar/lang/{en-US,fr,de}.js')
})

const app = createApp(App)
app.use(Quasar)
app.use(i18n)
app.mount('#app')

// Later, from the locale selection of the interface
await locales.setCurrent('de')
```

The glob path is relative to the root of the application, which must depend on Quasar directly. Without Vite, list the loaders by locale tag instead: `{ de: () => import('quasar/lang/de.js') }`.
