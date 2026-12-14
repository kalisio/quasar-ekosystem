---
title: QeShape
description: Render an SVG marker from a shape descriptor.
---

# QeShape

QeShape builds an SVG using a `ShapeFactory` from `@kalisio/common-graphics`. It inserts the returned markup directly into the DOM. Only register trusted builders and escape dynamic text in custom SVG markup.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `options` | `object` | Yes | — | Descriptor passed to `ShapeFactory.build()`. |
| `tooltip` | `string` | No | `undefined` | Text shown in a Quasar tooltip when provided. |

Set `options.shape` to a registered name and supply the fields for that shape. For custom registrations, [provide a shape factory](../runtime/shape-factory.md).

## Examples

```vue
<script setup>
import { QeShape } from '@kalisio/quasar-graphics'

const marker = {
  shape: 'circle',
  radius: 16,
  color: '#1976d2',
  stroke: { color: '#0d47a1', width: 2 },
  text: { label: '42', color: '#ffffff' }
}
</script>

<template>
  <QeShape :options="marker" tooltip="Station 42" />
</template>
```
