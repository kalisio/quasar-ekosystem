---
title: QeColorScaleSelect
description: Choose a color scale in a Quasar select with SVG previews.
---

# QeColorScaleSelect

QeColorScaleSelect displays a label and a [QeColorScale](./qe-color-scale.md) preview in the dropdown and in the selected item. Bind `v-model` to an option's string identifier.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | String | `undefined` | Selected option's `value`. |
| `options` | Array | Required | Entries with `label` (display text), `value` (unique string), `scale` (a `ColorScale` instance) and optional `options` (preview rendering options). |
| `errors` | Array | `[]` | Validation messages. The first message appears below the field. |

The component emits `update:modelValue` when the selection changes. With `clearable`, clearing the selection emits `null`. Attributes such as `label`, `outlined` and `dense` pass through to Quasar's QSelect.

## Select a temperature palette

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
