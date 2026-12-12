---
title: KTextArea
---

# KTextArea

Displays HTML sanitized with the `richContent` profile. Click overflowing text to expand or collapse it. Replacing the text resets expansion.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `String` | No | `''` | Text to display. |
| `minHeight` | `Number` | No | `64` | Collapsed height in pixels. |
| `maxHeight` | `Number` | No | `304` | Maximum height in pixels. |
| `zoom` | `Boolean` | No | `false` | Increase text size from `0.875rem` to `1rem`. |
| `dense` | `Boolean` | No | `false` | Use a thinner scrollbar. |
| `isExpanded` | `Boolean` | No | `false` | Initial expansion state. |

## Examples

The [core plugin](../plugin.md#examples) registers `KTextArea` globally.

```vue
<template>
  <KTextArea text="Report details" :min-height="48" />
</template>
```
