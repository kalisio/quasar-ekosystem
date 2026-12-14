---
title: plugin
description: Vue plugin that registers components, directives, and initializes i18n and platform utilities.
---

# plugin

The main entry point of the package. Registers all components and directives globally, and sets up the `Platform` and `I18n` utilities.

## plugin.install

The default export installs the following features in a Quasar browser application.

- Registers [all package components](./index.md#global-components) as async global components, available without import in any template.
- Registers all package directives (e.g. `v-hover`, `v-safe-html`) globally.
- Initializes the `Platform` utility with the provided build mode.
- Initializes the `I18n` utility with the provided vue-i18n instance, if any.
- Exposes `Platform` and `I18n` to all components via `inject`. Templates can use `$platform` and `$tie`.

### Signature

```js
await plugin.install(app, options)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `app` | `App` | Yes | — | Vue application with Quasar installed. |
| `options.buildMode` | `string` | Yes | — | The Quasar build mode. Must be `'PWA'` or `'SPA'` |
| `options.i18n` | `object` | No | — | A vue-i18n instance created with `createI18n` |

### Returns

| Type | Description |
| --- | --- |
| `Promise<void>` | Resolves after registration and platform initialization. Async components load when rendered. |

### Throws

Development assertions reject an invalid or missing build mode. Browser initialization failures reject the installation promise. Registration occurs before platform initialization.

### Examples

```js
// Quasar boot file
import { defineBoot } from '#q-app/wrappers'
import { createI18n } from 'vue-i18n'
import plugin from '@kalisio/quasar-core'

const i18n = createI18n({ locale: 'en', messages: { en: { 'app.welcome': 'Welcome' } } })

export default defineBoot(async ({ app }) => {
  await plugin.install(app, {
    buildMode: 'SPA',
    i18n
  })
})
```
