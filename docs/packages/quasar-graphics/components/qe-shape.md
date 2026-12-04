---
title: QeShape
description: Render an SVG marker from a shape descriptor.
---

# QeShape

QeShape builds an SVG using a `ShapeFactory` from `@kalisio/common-graphics`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | Object | Required | Descriptor passed to `ShapeFactory.build()`. Set `shape` to a registered name, then provide the fields for that shape, such as `radius` for `circle` or `width` and `height` for `rect`. |
| `tooltip` | String | `undefined` | Text shown in a Quasar tooltip when provided. |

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

## Provide a factory for custom shapes

QeShape uses a shared default factory. To use custom shape registrations, provide a factory under the exported `shapeFactoryKey` in an ancestor's setup. Descendant QeShape instances can then use the registered name in their descriptors.

```js
import { provide } from 'vue'
import { ShapeFactory } from '@kalisio/common-graphics'
import { shapeFactoryKey } from '@kalisio/quasar-graphics'

const factory = new ShapeFactory()
factory.register('station-marker', () => ({
  width: 20,
  height: 20,
  margin: 0,
  shape: '<path d="M10 0 L20 10 L10 20 L0 10 Z" fill="#1976d2" />'
}))
provide(shapeFactoryKey, factory)
```
