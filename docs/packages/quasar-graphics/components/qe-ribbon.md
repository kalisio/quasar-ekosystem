---
title: QeRibbon
description: Place a diagonal ribbon in the corner of a panel.
---

# QeRibbon

QeRibbon positions a diagonal label in a corner. Set `position: relative` on the parent to anchor the ribbon and `overflow: hidden` to clip it at the parent's edges.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | `undefined` | Ribbon label. |
| `size` | `number` | No | `32` | Height in pixels. |
| `color` | `string` | No | `'primary'` | Background color. See [palette](../utilities/palette.md) and [custom color bindings](../index.md#css-for-custom-color-bindings). |
| `textColor` | `string` | No | `'white'` | Text color. Uses the same formats as `color`. |
| `letterSpacing` | `number` | No | `2` | Letter spacing in pixels. |
| `position` | `string` | No | `'top-left'` | One of `top-left`, `top-right`, `bottom-right` or `bottom-left`. |
| `origin` | `array` | No | `[50, 50]` | Two finite offsets `[x, y]` in pixels from the selected corner to the center of the ribbon. |

Set `size` to a finite number greater than 8. The font size is `size - 8` pixels.

## Examples

```vue
<script setup>
import { QeRibbon } from '@kalisio/quasar-graphics'
</script>

<template>
  <article style="position: relative; overflow: hidden; min-height: 10rem; padding: 1rem 6rem 1rem 1rem">
    <QeRibbon text="Beta" position="top-right" color="deep-orange" :origin="[48, 48]" />
    <h2>Forecast dashboard</h2>
  </article>
</template>
```
