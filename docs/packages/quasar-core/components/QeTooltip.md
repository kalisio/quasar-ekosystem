---
title: QeTooltip
---

# QeTooltip

A [QTooltip](https://quasar.dev/vue-components/tooltip) that can show only when its anchor truncates its text. Like QTooltip, it is placed inside its anchor, and its default slot holds the tooltip content. Every QTooltip prop, such as `anchor`, `self`, `offset` or `delay`, is passed through.

Without `overflow`, it shows whenever the pointer enters its anchor, like QTooltip. With `overflow`, it checks the anchor each time it is about to show, so it follows resizes, and stays hidden while the text fits.

## Props

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `overflow` | `boolean` | `false` | Show only when the measured element truncates its text, that is when its content is wider than its box. |
| `selector` | `string` | `null` | With `overflow`, CSS selector of the element to measure within the anchor. The anchor itself is measured by default. When nothing matches, the tooltip stays hidden. |

## Examples

```html
<script setup>
import { QeTooltip } from '@kalisio/quasar-core'
</script>

<template>
  <!-- Shows the full title only when the ellipsis cuts it -->
  <span class="ellipsis">
    {{ title }}
    <qe-tooltip overflow>{{ title }}</qe-tooltip>
  </span>

  <!-- Measures the label of a tab, and always shows when the tab has only an icon -->
  <q-tab :name="name" :icon="icon" :label="label">
    <qe-tooltip :overflow="!!label" selector=".q-tab__label">{{ title }}</qe-tooltip>
  </q-tab>
</template>
```
