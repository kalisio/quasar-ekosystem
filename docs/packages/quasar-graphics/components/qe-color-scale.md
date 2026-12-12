---
title: QeColorScale
description: Render a continuous or discrete color scale as SVG.
---

# QeColorScale

Use QeColorScale to display a legend from a `ColorScale` instance. Configure the colors, domain and optional classes when constructing the scale. Configure the SVG presentation through the component's `options` prop.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `scale` | `ColorScale` | Yes | — | Scale instance from `@kalisio/common-graphics`. |
| `options` | `object` | No | `{}` | Rendering options passed to `scale.toSVG()`. |

A horizontal scale without an explicit `options.width` uses the component's measured width, with a fallback of 200 px before measurement. A vertical scale uses the dimensions supplied to the renderer or its defaults.

## Examples

### Continuous legend with labeled ticks

```vue
<script setup>
import { ColorScale } from '@kalisio/common-graphics'
import { QeColorScale } from '@kalisio/quasar-graphics'

const scale = new ColorScale({ colors: 'Spectral', domain: [-20, 40] })
const options = {
  label: { text: 'Temperature' },
  ticks: {
    values: [-20, 0, 20, 40],
    format: value => `${value} °C`
  }
}
</script>

<template>
  <QeColorScale :scale="scale" :options="options" />
</template>
```

### Discrete vertical legend

In the same component, change the scale and rendering options to the following:

```js
const scale = new ColorScale({
  colors: 'Spectral',
  domain: [0, 100],
  classes: 5
})

const options = {
  orientation: 'vertical',
  width: 20,
  height: 240,
  ticks: { values: [0, 20, 40, 60, 80, 100] }
}
```

Use [QeColorScaleSelect](./qe-color-scale-select.md) to let users choose a scale with a preview.
