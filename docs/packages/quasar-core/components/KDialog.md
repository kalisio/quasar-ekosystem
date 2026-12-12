---
title: KDialog
---

# KDialog

Hosts a registered component in [KModal](./KModal.md) for the [Quasar Dialog plugin](https://quasar.dev/quasar-plugins/dialog/). Additional attributes pass to the child with the `component.` prefix removed. An object OK action can name an exposed child method via `handler` or `handler: { name, params }`. The dialog awaits the result and confirms only on a truthy value. Use a string for cancellation because the current object branch omits the button.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `String` | No | `undefined` | Translated dialog heading. |
| `toolbar` | `Array` | No | `null` | Header action descriptors. |
| `component` | `String` | No | `null` | Registered component name. |
| `handlers` | `Object` | No | `null` | Event listeners for the hosted component. |
| `okAction` | `String or Object` | No | `'OK'` | Confirmation label or action descriptor. |
| `cancelAction` | `String or Object` | No | `undefined` | Cancellation label. Omit to hide. |
| `widthPolicy` | `String` | No | `'medium'` | Responsive width preset, one of `narrow`, `medium` or `wide`. |
| `maximized` | `Boolean` | No | `false` | Fill the screen. |

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `ok` | `unknown` | Dialog confirmed. |
| `update:modelValue` | `unknown` | Child updated a model initialized through the literal `v-model` attribute. |

## Examples

The [core plugin](../plugin.md#examples) registers `KDialog` globally.

Enable the Quasar Dialog plugin and call this code during component setup.

```vue
<script setup>
import { useQuasar } from 'quasar'

const $q = useQuasar()
function showStatus () {
  $q.dialog({
    component: 'KDialog',
    componentProps: { title: 'Status', component: 'KLabel', 'component.text': 'Ready' }
  })
}
</script>

<template>
  <button @click="showStatus">Show status</button>
</template>
```
