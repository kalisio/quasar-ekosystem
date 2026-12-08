---
title: quasar-graphics
description: Graphical components, interactions and utilities for Quasar.
---

# quasar-graphics

_Graphical components, interactions and utilities for Quasar._

## Overview

`@kalisio/quasar-graphics` provides graphical Vue components, pan and zoom interactions, and color utilities.

### Components

| Component | Use it to |
| --- | --- |
| [QeColorScale](./components/qe-color-scale.md) | Display a continuous or discrete SVG legend. |
| [QeColorScaleSelect](./components/qe-color-scale-select.md) | Pick a color scale with a preview in a Quasar select. |
| [QeIcon](./components/qe-icon.md) | Display a Quasar icon with an optional overlay. |
| [QeImage](./components/qe-image.md) | Display an image with loading and error states and optional pan and zoom. |
| [QeRibbon](./components/qe-ribbon.md) | Add a diagonal label to a corner of a panel. |
| [QeShape](./components/qe-shape.md) | Render a shape descriptor as an SVG marker. |

### Interactions and utilities

- [PanZoom](./models/pan-zoom.md) adds pointer and wheel interactions to a DOM element.
- [usePanZoom](./composables/use-pan-zoom.md) manages PanZoom from a Vue component.
- [palette](./utilities/palette.md) resolves colors and builds bindings for Quasar components.

## Installation

The package requires Node.js 24 or later. Install it in a Vue application configured with Quasar. The color scale examples also import `ColorScale` from the peer dependency `@kalisio/common-graphics`.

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

Import components and helpers from the package root.

```vue
<script setup>
import { QeIcon } from '@kalisio/quasar-graphics'
</script>

<template>
  <QeIcon name="cloud" color="primary" />
</template>
```
