---
title: shapeFactoryKey
description: Provide a shape factory to descendant QeShape components.
---

# shapeFactoryKey

## Description

`shapeFactoryKey` is the exported Vue injection symbol used by [QeShape](../components/qe-shape.md). Provide a `ShapeFactory` from an ancestor's setup or at application level to share custom registrations with descendants. Without a provider, QeShape uses the package's shared factory with built-in shapes.

## Examples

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

A descendant can render the registered shape with `<QeShape :options="{ shape: 'station-marker' }" />`.
