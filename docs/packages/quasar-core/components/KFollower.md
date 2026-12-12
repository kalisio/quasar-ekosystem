---
title: KFollower
---

# KFollower

Teleports a component into a target found by ID at mount. Position the target relatively to anchor the absolutely positioned child. An absent target leaves the follower hidden.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `follower` | `Object` | Yes | — | Descriptor with a `component` name and its props. |
| `targetId` | `String` | Yes | — | Target element ID without a leading hash. |
| `anchor` | `String` | No | `'top-right'` | Use `top-left`, `top-right`, `bottom-left` or `bottom-right`. |
| `offset` | `Array` | No | `[0, 0]` | Horizontal and vertical pixel offsets. |

## Examples

The [core plugin](../plugin.md#examples) registers `KFollower` globally.

```vue
<template>
  <div id="map" style="position: relative; height: 240px"></div>
  <KFollower target-id="map" :follower="{ component: 'KLabel', text: 'North' }" />
</template>
```
