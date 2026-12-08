---
title: plugin
description: Vue plugin that registers components, directives, and initializes i18n and platform utilities.
---

# plugin

The main entry point of the package. Registers all components and directives globally, and sets up the `Platform` and `I18n` utilities.

## Usage

### Signature

```js
app.use(plugin, options)
```

### Description

Installing the plugin does the following:

- Registers all package components as async global components, available without import in any template.
- Registers all package directives (e.g. `v-hover`, `v-safe-html`) globally.
- Initializes the `Platform` utility with the provided build mode.
- Initializes the `I18n` utility with the provided vue-i18n instance, if any.
- Exposes `Platform` and `I18n` to all components via `inject` and global properties.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `options.buildMode` | `string` | yes | The Quasar build mode. Must be `'PWA'` or `'SPA'` |
| `options.i18n` | `object` | no | A vue-i18n instance created with `createI18n` |

### Examples

```js
// Quasar boot file
import { defineBoot } from '#q-app/wrappers'
import { createI18n } from 'vue-i18n'
import plugin from '@kalisio/quasar-core'

const i18n = createI18n({ locale: 'en', messages: { en: { 'app.welcome': 'Welcome' } } })

export default defineBoot(async ({ app }) => {
  await plugin.install(app, {
    buildMode: process.env.BUILD_MODE,
    i18n
  })
})
```

## Accessing Platform

The `Platform` object exposes Quasar platform information, build mode and WebGL capabilities.

```js
// Composition API
const platform = inject('platform')
const isDesktop = platform.is.desktop

// Options API / template
const isDesktop = this.$platform.is.desktop
```

```html
<p v-if="$platform.is.desktop">Desktop view</p>
```

For the full list of available fields, see [Platform properties](./utilities/platform.md#platform-properties).

## Accessing I18n

Configure the plugin with a vue-i18n instance before using `tie`. When a key has no translation in the current locale, `tie` returns the key.

```js
// Composition API
const i18n = inject('i18n')
i18n.tie('app.welcome')
i18n.tie('app.greeting', { name: 'Alice' })

// Options API / template
this.$tie('app.welcome')
```

```html
<p>{{ $tie('app.welcome') }}</p>
```