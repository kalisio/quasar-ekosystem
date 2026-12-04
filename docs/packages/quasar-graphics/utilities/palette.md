---
title: palette
description: Resolve colors and bind them to Quasar components.
---

# palette

Import `palette` from `@kalisio/quasar-graphics` to work with Quasar brand colors, shades such as `red-5`, CSS color names and supported CSS values such as hex, RGB and HSL.

| Method | Behavior |
| --- | --- |
| `isQuasarColor(value)` | Checks whether the trimmed name is recognized as a Quasar brand or static palette color. |
| `resolve(value)` | Resolves a color to a CSS string, or returns `undefined` if it cannot be resolved. Brand colors and `dark-page` are read from Quasar's CSS variables, so resolve them in the browser after the theme is available. |
| `bind(value, { textColor } = {})` | Returns props for `v-bind` on a Quasar component that supports `color` and, when needed, `textColor`. Unrecognized values are omitted. |

```vue
<script setup>
import { QBtn } from 'quasar'
import { palette } from '@kalisio/quasar-graphics'
</script>

<template>
  <QBtn v-bind="palette.bind('#0f766e', { textColor: 'white' })" label="Apply" />
</template>
```

## CSS for custom color bindings

The bindings use native Quasar color classes for recognized names. For other supported colors, including `dark-page`, they use `qe-color` or `qe-text-color` with inline CSS variables. Add the following rules to your global app stylesheet when using these values with `palette.bind()`, [QeIcon](../components/qe-icon.md) or [QeRibbon](../components/qe-ribbon.md).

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
