---
title: palette
description: Resolve colors and bind them to Quasar components.
---

# palette

Import `palette` from `@kalisio/quasar-graphics` to work with Quasar color names and supported CSS colors.

## isQuasarColor

Checks the trimmed name against Quasar brand and static palette names. Empty and non-string values return `false`.

### Signature

```js
palette.isQuasarColor(value)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | `string` | Yes | — | Color name or value. |

### Returns

| Type | Description |
| --- | --- |
| boolean | Whether the palette recognizes the name. |

### Examples

```js
import { palette } from '@kalisio/quasar-graphics'

palette.isQuasarColor('primary') // true
palette.isQuasarColor('dark-page') // false
```

## resolve

Resolves Quasar shades and CSS colors. Resolve brand colors and `dark-page` in the browser after the theme is available, since these use CSS variables.

### Signature

```js
palette.resolve(value)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | `string` | Yes | — | Color name or value. |

### Returns

| Type | Description |
| --- | --- |
| string \| undefined | Resolved CSS color, or `undefined` for unresolved input. |

### Examples

```js
import { palette } from '@kalisio/quasar-graphics'

palette.resolve('blue-6') // '#2196f3'
palette.resolve('rgb(15, 118, 110)') // '#0f766e'
```

## bind

Builds bindings for a Quasar component that accepts `color` and optionally `textColor`. The two colors resolve independently. Unrecognized colors are omitted. A `dark-page` binding keeps a live reference to `var(--q-dark-page)`. See [CSS for custom color bindings](#css-for-custom-color-bindings).

### Signature

```js
palette.bind(value, { textColor } = {})
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | string | Yes | — | Background or component color. |
| `options.textColor` | string | No | — | Text color. |

### Returns

| Type | Description |
| --- | --- |
| `object` | May contain `color`, `textColor`, and an inline `style` object with custom color variables. |

### Examples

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
