---
title: QeColorScaleSelect
description: Choose a color scale in a Quasar select with SVG previews.
---

# QeColorScaleSelect

QeColorScaleSelect displays a label and a [QeColorScale](./qe-color-scale.md) preview in the dropdown and in the selected item. Bind `v-model` to an option's string identifier.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| null` | No | `undefined` | Selected option's `value`. |
| `options` | `array` | Yes | — | Selectable color scales. |
| `errors` | `array` | No | `[]` | Validation messages. |

Each entry has a display `label`, a unique string `value`, a `ColorScale` instance in `scale`, and optional preview rendering `options`. The first validation message appears below the field.

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `string \| null` | Selected option's value, or `null` when a clearable selection is cleared. |

Attributes such as `label`, `outlined` and `dense` pass through to Quasar's [QSelect](https://quasar.dev/vue-components/select/).

## Examples

```vue
<script setup>
import { ref } from 'vue'
import { ColorScale } from '@kalisio/common-graphics'
import { QeColorScaleSelect } from '@kalisio/quasar-graphics'

const selected = ref('spectral')
const options = [
  {
    label: 'Spectral',
    value: 'spectral',
    scale: new ColorScale({ colors: 'Spectral', domain: [-20, 40] }),
    options: { height: 12 }
  },
  {
    label: 'Blues',
    value: 'blues',
    scale: new ColorScale({ colors: 'Blues', domain: [-20, 40] }),
    options: { height: 12 }
  }
]
</script>

<template>
  <QeColorScaleSelect v-model="selected" :options="options" label="Temperature palette" outlined />
</template>
```
