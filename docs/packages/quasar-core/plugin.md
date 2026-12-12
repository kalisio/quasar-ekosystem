---
title: plugin
description: Vue plugin that registers components, directives, and initializes i18n and platform utilities.
---

# plugin

The main entry point of the package. Registers all components and directives globally, and sets up the `Platform` and `I18n` utilities.

## Usage

The default export installs the following features in a Quasar browser application.

- Registers all package components as async global components, available without import in any template.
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

Installation rejects if the build mode is missing or invalid, or browser platform initialization fails.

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

## Global components

[KAction](./components/KAction.md), [KChip](./components/KChip.md), [KContent](./components/KContent.md), [KDialog](./components/KDialog.md), [KExpandable](./components/KExpandable.md), [KFollower](./components/KFollower.md), [KLabel](./components/KLabel.md), [KModal](./components/KModal.md), [KPalette](./components/KPalette.md), [KPanel](./components/KPanel.md), [KScrollArea](./components/KScrollArea.md), [KTab](./components/KTab.md), [KTextArea](./components/KTextArea.md), [KTree](./components/KTree.md).

## Accessing Platform

The `Platform` object exposes Quasar platform information, build mode and WebGL capabilities.

```js
// Composition API
import { usePlatform } from '@kalisio/quasar-core'
const platform = usePlatform()
const isDesktop = platform.is.desktop

// Options API / template
// this.$platform.is.desktop
```

```html
<p v-if="$platform.is.desktop">Desktop view</p>
```

For the full list of available fields, see [Platform properties](./utilities/platform.md#platform-properties).

## Accessing I18n

Configure the plugin with a vue-i18n instance before using `tie`. When a key has no translation in the current locale, `tie` returns the key.

```js
// Composition API
import { useI18n } from '@kalisio/quasar-core'
const i18n = useI18n()
i18n.tie('app.welcome')
i18n.tie('app.greeting', { name: 'Alice' })

// Options API / template
// this.$tie('app.welcome')
```

```html
<p>{{ $tie('app.welcome') }}</p>
```
