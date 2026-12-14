---
title: quasar-core
description: Core components and directives for the Kalisio ekosystem
---

# quasar-core

_Core components and directives for the Kalisio ekosystem_

## Overview

**quasar-core** is the foundation of the quasar-ekosystem. It provides a set of generic UI components and directives built on top of the [Quasar Framework](https://quasar.dev), all automatically registered when the plugin is installed.

- The [plugin](./plugin.md) registers the core UI components and directives.
- [v-drop-file](./directives/v-drop-file.md), [v-hover](./directives/v-hover.md) and [v-safe-html](./directives/v-safe-html.md) add reusable template behavior.
- [usePlatform](./composables/use-platform.md) and [useI18n](./composables/use-i18n.md) access plugin-provided utilities.
- [Platform](./utilities/platform.md) exposes browser and WebGL capabilities.
- [useRequest](./composables/use-request.md) ties request cancellation to component lifetime.
- [content](./utilities/content.md) binds actions to application data and callbacks.
- [actionProps](./utilities/actions.md) defines the Vue props shared with `KAction`.

### Global components

The [plugin](./plugin.md) registers these names for use in templates.

[KAction](./components/KAction.md), [KChip](./components/KChip.md), [KContent](./components/KContent.md), [KDialog](./components/KDialog.md), [KExpandable](./components/KExpandable.md), [KFollower](./components/KFollower.md), [KLabel](./components/KLabel.md), [KModal](./components/KModal.md), [KPalette](./components/KPalette.md), [KPanel](./components/KPanel.md), [KScrollArea](./components/KScrollArea.md), [KTab](./components/KTab.md), [KTextArea](./components/KTextArea.md), [KTree](./components/KTree.md).

### Platform properties

The [platform utility](./utilities/platform.md) extends Quasar’s browser information with the application build mode and WebGL capabilities. The plugin initializes it in the browser. Direct callers can use [Platform.initialize](./utilities/platform.md#initialize).

| Property | Description |
|---|---|
| `userAgent` | Browser user-agent string |
| `is` | Browser, operating system and device information |
| `has` | Browser capability indicators |
| `within` | Information about the application's execution context |
| `webgl` | Detected WebGL capabilities |

The `userAgent`, `has` and `within` properties reference the corresponding Quasar Platform values.

The `is` property is copied from Quasar Platform to allow additional application-specific properties without modifying the original object.

`Platform.is.pwa` is true for a PWA build and false for an SPA. The shared Quasar capability objects retain their dynamic getters. See [Quasar Platform](https://quasar.dev/options/platform-detection) for the browser and device fields.

### WebGL capabilities

WebGL capabilities are automatically detected during initialization and exposed through `Platform.webgl`.

```js
import { Platform } from '@kalisio/quasar-core'

Platform.initialize('PWA')

if (Platform.webgl.supported) {
  console.log(Platform.webgl.version)
  console.log(Platform.webgl.vendor)
  console.log(Platform.webgl.renderer)
}
```

| Property | Type | Description |
|---|---|---|
| `supported` | `boolean` | Whether a WebGL context is available |
| `version` | `string` | WebGL version reported by the graphics context |
| `vendor` | `string` | Graphics vendor information |
| `renderer` | `string` | Graphics renderer information |

When WebGL is unavailable, `Platform.webgl` contains only `{ supported: false }`.

Detection tries WebGL 2 before WebGL 1. When available, `WEBGL_debug_renderer_info` supplies unmasked vendor and renderer values. Otherwise the browser supplies standard values. Privacy settings and drivers can affect the result. The utility releases its temporary context when `WEBGL_lose_context` is available. Both supported and unsupported results are cached for the lifetime of the module.

## Installation

Use Node.js 24 or later. The package declares Vue, Quasar, Vue Router, Vue I18n, `@kalisio/common-core` and `@kalisio/common-graphics` as peers.

::: warning
`KAction` imports a missing `KIcon.vue` file. The current source also has unresolved palette imports in `KPalette`, `KChip` and `v-drop-file`. These imports prevent bundling the plugin. The references describe the source API.
:::

::: code-group

```bash [pnpm]
pnpm add @kalisio/quasar-core
```

```bash [npm]
npm install @kalisio/quasar-core
```

```bash [yarn]
yarn add @kalisio/quasar-core
```

:::

## Usage

Install the [plugin](./plugin.md) in a browser boot file. Supply a Vue I18n instance when using translated labels, as shown in the [plugin example](./plugin.md#examples).

```js
import { defineBoot } from '#q-app/wrappers'
import plugin from '@kalisio/quasar-core'

export default defineBoot(async ({ app }) => {
  await plugin.install(app, { buildMode: 'SPA' })
})
```

### Accessing Platform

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

For the full list of available fields, see [Platform properties](#platform-properties).

### Accessing I18n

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
