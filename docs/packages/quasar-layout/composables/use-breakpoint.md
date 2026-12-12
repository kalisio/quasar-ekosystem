---
title: useBreakpoint
---

# useBreakpoint

`useBreakpoint(element, options?)` observes an element's content box with `ResizeObserver`. Pass a DOM element, a Vue template ref, or a getter. The returned object is reactive and read-only. Its `width` and `height` are in CSS pixels and start at zero until the element is measured.

| `name` | Minimum width |
| --- | ---: |
| `xs` | 0 |
| `sm` | 320 |
| `md` | 480 |
| `lg` | 768 |
| `xl` | 1024 |

The `xs`, `sm`, `md`, `lg`, and `xl` flags match the active name. `lt.sm` through `lt.xl` compare against the start of each range. `gt.xs` through `gt.lg` become true at the start of the next range.

Use `options.sizes` to override any of the `sm` through `xl` thresholds. Thresholds must be strictly increasing and `xs` starts at zero.

Call during setup. Changing the target disconnects the old observer and resets both dimensions. Stopping the Vue scope disconnects the observer. Without a target or `ResizeObserver`, dimensions remain zero. Read properties directly to preserve reactivity. See [breakpoint injection](../runtime/breakpoint.md).


## Signature

```js
useBreakpoint(element, options = {})
```

## Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `element` | `Element`, ref or getter | Yes | — | Observed target. A ref or getter may resolve to `null`. |
| `options` | `Object` | No | `{}` | Optional `sizes` map of finite pixel thresholds merged with the defaults above. |

## Returns

| Type | Description |
| --- | --- |
| `readonly reactive object` | Vue unwraps the following properties. |
| `number` | `width`, `height` in pixels. |
| `string` | `name` of the active range. |
| `boolean` | `xs`, `sm`, `md`, `lg`, `xl`. |
| `Object` | `lt` with boolean `sm`, `md`, `lg`, `xl` flags. |
| `Object` | `gt` with boolean `xs`, `sm`, `md`, `lg` flags. |

## Throws

Throws if `xs` differs from zero or subsequent thresholds are nonfinite or fail to increase.

## Examples

```vue
<script setup>
import { ref } from 'vue'
import { useBreakpoint } from '@kalisio/quasar-layout'

const container = ref(null)
const size = useBreakpoint(container, { sizes: { sm: 280, md: 420 } })
</script>

<template>
  <div ref="container">{{ size.name }} ({{ size.width }} px)</div>
</template>
```
