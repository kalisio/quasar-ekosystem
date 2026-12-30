---
title: quasar-core
description: Core building blocks for the Kalisio Quasar ekosystem
---

# quasar-core

_Core building blocks for the Kalisio Quasar ekosystem_

## Overview

**quasar-core** is the foundation of the quasar-ekosystem. It only hosts what depends on Vue or Quasar and is shared by several packages of the ekosystem. Everything is imported explicitly: the package has no plugin and registers nothing globally.

- [QeDataView](./components/QeDataView.md) displays loading, error, empty and content states.
- [useDataLoader](./composables/use-data-loader.md) loads reactive sources and cancels superseded requests.
- [QeTooltip](./components/QeTooltip.md) is a Quasar tooltip that can show only when its anchor truncates its text.
- [useRequest](./composables/use-request.md) ties request cancellation to component lifetime.
- [v-drop-file](./directives/v-drop-file.md) turns an element into a drop zone for files.
- [v-safe-html](./directives/v-safe-html.md) renders sanitized HTML.
- [setup](./setup.md) links the Quasar language and Vue I18n to the locales of the application.

## Installation

Use Node.js 24 or later. The package declares Vue, Quasar and `@kalisio/common-core` as peers.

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

```js
import { QeTooltip, useRequest, vDropFile, vSafeHtml } from '@kalisio/quasar-core'
import { setup } from '@kalisio/quasar-core/setup'
```
