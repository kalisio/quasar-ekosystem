---
title: palette
description: Resolve colors and bind them to Quasar components.
---

# palette

Import `palette` from `@kalisio/quasar-graphics` to work with Quasar color names and supported CSS colors.

## isQuasarColor

### Signature

```js
palette.isQuasarColor(value)
```

### Description

Checks the trimmed name against Quasar brand and static palette names.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `value` | `string` | yes | Color name or value. |

### Returns

| Type | Description |
| --- | --- |
| boolean | Whether the palette recognizes the name. |

### Examples

```js
palette.isQuasarColor('primary') // true
palette.isQuasarColor('dark-page') // false
```

## resolve

### Signature

```js
palette.resolve(value)
```

### Description

Resolves Quasar shades and CSS colors. Resolve brand colors and `dark-page` in the browser after the theme is available, since these use CSS variables.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `value` | `string` | yes | Color name or value. |

### Returns

| Type | Description |
| --- | --- |
| string \| undefined | Resolved CSS color, or `undefined` for unresolved input. |

### Examples

```js
palette.resolve('blue-6') // '#2196f3'
palette.resolve('rgb(15, 118, 110)') // '#0f766e'
```

## bind

### Signature

```js
palette.bind(value, { textColor } = {})
```

### Description

Builds bindings for a Quasar component that accepts `color` and optionally `textColor`. Unrecognized colors are omitted. See [CSS for custom color bindings](#css-for-custom-color-bindings).

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `value` | string | yes | Background or component color. |
| `options.textColor` | string | no | Text color. |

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
