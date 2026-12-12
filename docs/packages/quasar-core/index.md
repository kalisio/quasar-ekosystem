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

Install the [plugin](./plugin.md) in a browser boot file. Supply a Vue I18n instance when using translated labels.

```js
import { defineBoot } from '#q-app/wrappers'
import plugin from '@kalisio/quasar-core'

export default defineBoot(async ({ app }) => {
  await plugin.install(app, { buildMode: 'SPA' })
})
```
