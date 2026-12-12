---
title: KExpandable
---

# KExpandable

Clips the default slot and animates the maximum height when `isExpanded` changes.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `isExpanded` | `Boolean` | No | `false` | Expand to the larger height. |
| `minHeight` | `Number` | Yes | — | Collapsed height in pixels. |
| `maxHeight` | `Number` | Yes | — | Maximum height in pixels. |

## Slots

| Name | Scope | Description |
| --- | --- | --- |
| `default` | — | Content to expand. |

## Examples

The [core plugin](../plugin.md#examples) registers `KExpandable` globally.

```vue
<template>
  <KExpandable :min-height="48" :max-height="240" is-expanded>Details</KExpandable>
</template>
```
