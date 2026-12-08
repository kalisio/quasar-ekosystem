---
title: quasar-core
description: Core components and directives for the Kalisio ekosystem
---

# quasar-core

_Core components and directives for the Kalisio ekosystem_

## Overview

**quasar-core** is the foundation of the quasar-ekosystem. It provides a set of generic UI components and directives built on top of the [Quasar Framework](https://quasar.dev), all automatically registered when the plugin is installed.

- The [plugin](./plugin.md) registers the core UI components and directives.
- [vDropFile](./directives/v-drop-file.md), [vHover](./directives/v-hover.md) and [vSafeHtml](./directives/v-safe-html.md) add reusable template behavior.
- [usePlatform](./composables/use-platform.md) and [useI18n](./composables/use-i18n.md) access plugin-provided utilities.
- [Platform](./utilities/platform.md), [Screen](./utilities/screen.md) and [Web Storage](./utilities/web-storage.md) expose browser capabilities and storage.

## Installation

Install with your preferred package manager:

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

Install the plugin in a Quasar boot file to register the components and directives. See the [plugin setup example](./plugin.md#examples).
