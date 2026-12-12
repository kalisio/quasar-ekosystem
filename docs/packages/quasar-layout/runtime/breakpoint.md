---
title: Breakpoint injection
---

# Breakpoint injection

## provideBreakpoint

Provide a [container breakpoint](../composables/use-breakpoint.md) to descendants during Vue setup.

### Signature

```js
provideBreakpoint(breakpoint)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `breakpoint` | `Object` | Yes | — | Reactive result of `useBreakpoint`. |

### Examples

```vue
<script setup>
import { ref } from 'vue'
import { provideBreakpoint, useBreakpoint } from '@kalisio/quasar-layout'
import Widget from './Widget.vue'

const container = ref(null)
provideBreakpoint(useBreakpoint(container, { sizes: { sm: 280, md: 420 } }))
</script>

<template>
  <div ref="container">
    <Widget />
  </div>
</template>
```

## getBreakpoint

During descendant setup, retrieve the nearest ancestor's breakpoint. It returns `undefined` when no ancestor provides one. The layout already provides breakpoints for page content, window content and widget panels. Hosted widgets can use `getBreakpoint()` directly and will update as their panel resizes or its window maximizes.

### Signature

```js
getBreakpoint()
```

### Returns

| Type | Description |
| --- | --- |
| `Object` or `undefined` | Nearest provided value, if available. |

### Examples

```vue
<script setup>
import { getBreakpoint } from '@kalisio/quasar-layout'

const size = getBreakpoint()
</script>

<template>
  <span v-if="size?.gt.sm">Detailed view</span>
</template>
```
