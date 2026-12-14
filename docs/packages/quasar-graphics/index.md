---
title: quasar-graphics
description: Graphical components, interactions and utilities for Quasar.
---

# quasar-graphics

_Graphical components, interactions and utilities for Quasar._

## Overview

`@kalisio/quasar-graphics` provides graphical Vue components, pan and zoom interactions, and color utilities.

- Components for displaying [color scales](./components/qe-color-scale.md), [scale selectors](./components/qe-color-scale-select.md), [icons](./components/qe-icon.md), [images](./components/qe-image.md), [ribbons](./components/qe-ribbon.md), and [shapes](./components/qe-shape.md)
- Composables for managing [pan and zoom in Vue](./composables/use-pan-zoom.md)
- Models for controlling [pan and zoom on a DOM element](./models/pan-zoom.md)
- Runtime integration for [providing a shape factory](./runtime/shape-factory.md)
- Utilities for [resolving and binding colors](./utilities/palette.md)

### Pan and zoom

[QeImage](./components/qe-image.md) creates a controller after its image loads. Use [usePanZoom](./composables/use-pan-zoom.md) for a custom Vue target. It replaces the controller when the target or viewport changes and destroys it when the scope stops. When using [PanZoom](./models/pan-zoom.md) directly, call `destroy()` to release its listeners.

### CSS for custom color bindings

The bindings use native Quasar color classes for recognized names. For other supported colors, including `dark-page`, they use `qe-color` or `qe-text-color` with inline CSS variables. Add the following rules to your global app stylesheet when using these values with [palette.bind()](./utilities/palette.md#bind), [QeIcon](./components/qe-icon.md) or [QeRibbon](./components/qe-ribbon.md).

```css
.bg-qe-color {
  background: var(--qe-color) !important;
}

.text-qe-color {
  color: var(--qe-color) !important;
}

.text-qe-text-color {
  color: var(--qe-text-color) !important;
}
```

## Installation

The package requires Node.js 24 or later. Install it in a Vue application configured with Quasar. The other peer dependencies are `vue-i18n`, `@kalisio/common-core` and `@kalisio/common-graphics`. The color scale examples import `ColorScale` from `@kalisio/common-graphics`.

::: code-group

```bash [pnpm]
pnpm add @kalisio/quasar-graphics
```

```bash [npm]
npm install @kalisio/quasar-graphics
```

```bash [yarn]
yarn add @kalisio/quasar-graphics
```

:::

## Usage

Display a Quasar icon with a theme color. Load the icon set configured for your application.

```vue
<script setup>
import { QeIcon } from '@kalisio/quasar-graphics'
</script>

<template>
  <QeIcon name="place" color="primary" size="2rem" />
</template>
```

See the individual references for examples. To apply custom colors to Quasar components, follow the [palette stylesheet setup](#css-for-custom-color-bindings).
