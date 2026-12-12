---
title: KTree
---

# KTree

Displays a [QTree](https://quasar.dev/vue-components/tree/) using configurable node identity and label fields.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `nodes` | `Array` | No | `[]` | Tree node collection. |
| `labelKey` | `String` | No | `'label'` | Node property containing the display label. |
| `nodeKey` | `String` | No | `'id'` | Node property containing a unique key. |
| `onLazyLoad` | `Function` | No | `null` | Callback receiving the QTree lazy-load event object. |

## Examples

The [core plugin](../plugin.md#examples) registers `KTree` globally.

```vue
<template>
  <KTree :nodes="[{ id: 'root', label: 'Projects' }]" />
</template>
```
