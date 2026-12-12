---
title: KPalette
---

# KPalette

Displays a button for each palette color and marks the selected color. The palette module required by this component is missing from the current source.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `String` | No | `'dark'` | Selected color name. |
| `shape` | `String` | No | `'square'` | Use `round` or `square` buttons. |

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `string` | Selected color. |

## Examples

The [core plugin](../plugin.md#examples) registers `KPalette` globally.

```vue
<template>
  <KPalette model-value="primary" shape="round" />
</template>
```
