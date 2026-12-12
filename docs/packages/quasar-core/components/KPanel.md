---
title: KPanel
---

# KPanel

Arranges [KContent](./KContent.md) in a row or column. Empty collections render nothing.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `content` | `Object or Array` | No | `null` | Component descriptors or collections keyed by mode. |
| `mode` | `String` | No | `undefined` | Active collection key. |
| `filter` | `Object` | No | `undefined` | Sift query for filtering descriptors. |
| `context` | `Object` | No | `null` | Application data passed to actions. |
| `direction` | `String` | No | `'horizontal'` | Use `vertical` or `horizontal`. |
| `actionRenderer` | `String` | No | `'button'` | Default action renderer, one of `button`, `form-button`, `item` or `tab`. |

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `triggered` | `unknown` | First argument from the child action. |

## Examples

The [core plugin](../plugin.md#examples) registers `KPanel` globally.

```vue
<template>
  <KPanel direction="vertical" :content="[{ component: 'KLabel', text: 'Tools' }]" />
</template>
```
