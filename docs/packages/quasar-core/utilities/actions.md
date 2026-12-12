---
title: actionProps
---

# actionProps

The named export `actionProps` contains Vue prop definitions for [KAction](../components/KAction.md). Reuse them in wrappers to preserve the same defaults and renderer validation.

## Options

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `String` | Yes | — | Element identifier. |
| `label` | `String` | No | `null` | Translated label. |
| `icon` | `String` | No | `undefined` | Icon name. |
| `iconRight` | `Boolean` | No | `false` | Place the action icon after the label. |
| `color` | `String` | No | `'grey-9'` | Quasar color name. |
| `size` | `String` | No | `'md'` | Quasar size. |
| `flat` | `Boolean` | No | `true` | Use a flat button. |
| `outline` | `Boolean` | No | `false` | Use an outlined appearance. |
| `badge` | `Object` | No | `null` | Badge bindings including an optional label. |
| `tooltip` | `String` | No | `''` | Tooltip text. |
| `disabled` | `Boolean or Function` | No | `false` | Boolean or zero-argument predicate. |
| `toggled` | `Boolean` | No | `false` | Initial state, synchronized when the prop changes. |
| `toggle` | `Object` | No | `undefined` | Enable toggling and optionally override value, label, icon, tooltip and color. |
| `stack` | `Boolean` | No | `false` | Stack icon and label where supported. |
| `loading` | `Boolean` | No | `false` | Form button loading state. |
| `propagate` | `Boolean` | No | `true` | Allow click propagation. |
| `context` | `Object` | No | `null` | Application data passed to actions. |
| `handler` | `Function` | No | `null` | Callback receiving context and toggle state. |
| `closePopup` | `Boolean or Number or String` | No | `false` | Quasar close-popup directive value. |
| `dialog` | `Object` | No | `null` | Quasar dialog options. |
| `route` | `Object` | No | `null` | Router target or an object with a URL in `url`. |
| `url` | `String` | No | `null` | Address opened on activation. |
| `renderer` | `String` | No | `'button'` | One of `button`, `form-button`, `item`, `fab`, `fab-action` or `tab`. |

## Examples

```vue
<script setup>
import { actionProps } from '@kalisio/quasar-core'

const props = defineProps(actionProps)
</script>

<template>
  <KAction v-bind="props" />
</template>
```
