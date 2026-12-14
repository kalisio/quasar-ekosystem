---
title: usePanZoom
description: Manage PanZoom with Vue reactive state and lifecycle.
---

# usePanZoom

The composable accepts a DOM element, a Vue component instance, a ref or a getter. Vue component instances resolve through their `$el` property. The composable waits for a valid element.

Only the target and the `viewport` and `enabled` options are reactive. Omit `viewport` to use the target’s parent element. An explicitly configured viewport must eventually resolve to a valid DOM element containing the target before PanZoom can initialize. `enabled` defaults to `true`. Other [PanZoom options](../models/pan-zoom.md) are captured during setup, including the optional `onChange` callback.

Disabling the composable destroys the instance and resets its transform to identity. Re-enabling creates a fresh instance. Changing the resolved target or viewport also replaces the instance. Stopping the Vue effect scope destroys it. Calls to `setTransform()` and `reset()` have no effect while the instance is absent.

## Signature

```js
usePanZoom(target, options = {})
```

## Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `target` | Element, component instance, ref or getter | Yes | — | Target element or a source resolving to it. |
| `options.viewport` | Element, component instance, ref or getter | No | Target’s parent | Containing viewport or a source resolving to it. |
| `options.enabled` | boolean, ref or getter | No | `true` | Whether to enable pan and zoom. |
| `options.maxScale` | number | No | `8` | Finite maximum scale of at least `1`. |
| `options.onChange` | function | No | — | Receives the frozen transform snapshot after the reactive state updates. |

## Returns

| Type | Description |
| --- | --- |
| `object` | Controller state and methods listed below. |
| `Readonly<ShallowRef<PanZoom \| undefined>>` | `instance` holds the active controller. |
| `ComputedRef<boolean>` | `ready` indicates whether a controller exists. |
| `Readonly<ShallowRef<object>>` | `transform` holds a frozen `{ x, y, scale }` snapshot. |
| `ComputedRef<boolean>` | `transformed` indicates whether any field differs from identity by more than `1e-6`. |
| `Function` | `setTransform(value)` forwards a [partial transform](../models/pan-zoom.md#settransform) when ready. |
| `Function` | `reset()` restores the bounded initial transform when ready. |

## Throws

When the target becomes available, invalid [controller options](../models/pan-zoom.md#throws) can cause initialization to fail. An explicit viewport must be a distinct ancestor of the target.

## Examples

Use the [QeImage sample asset](../components/qe-image.md#examples) or substitute your own image URL.

```vue
<script setup>
import { ref } from 'vue'
import { usePanZoom } from '@kalisio/quasar-graphics'

const image = ref(null)
const enabled = ref(true)
const { ready, setTransform, reset } = usePanZoom(image, { enabled, maxScale: 4 })
</script>

<template>
  <button type="button" :disabled="!ready" @click="setTransform({ scale: 2 })">Zoom to 200%</button>
  <button type="button" :disabled="!ready" @click="reset()">Reset zoom</button>
  <div style="display: flex; align-items: center; justify-content: center; height: 20rem">
    <img ref="image" src="/images/landscape.svg" alt="Steel-blue rectangle" style="max-width: 100%; max-height: 100%">
  </div>
</template>
```
