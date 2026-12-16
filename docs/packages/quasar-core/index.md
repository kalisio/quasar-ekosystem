---
title: quasar-core
description: Core building blocks for the Kalisio Quasar ekosystem
---

# quasar-core

_Core building blocks for the Kalisio Quasar ekosystem_

## Overview

**quasar-core** is the foundation of the quasar-ekosystem. It only hosts what depends on Vue or Quasar and is shared by several packages of the ekosystem. Everything is imported explicitly: the package has no plugin and registers nothing globally.

- [useRequest](./composables/use-request.md) ties request cancellation to component lifetime.
- [v-safe-html](./directives/v-safe-html.md) renders sanitized HTML.

## Installation

Use Node.js 24 or later. The package declares Vue and `@kalisio/common-core` as peers.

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
import { useRequest, vSafeHtml } from '@kalisio/quasar-core'
```
