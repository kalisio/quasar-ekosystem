---
title: KLabel
---

# KLabel

Displays translated text with an optional [QIcon](https://quasar.dev/vue-components/icon/). The text uses the plugin’s `$tie` helper.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `icon` | `String` | No | `undefined` | Icon name. |
| `iconSize` | `String` | No | `'2rem'` | CSS icon size. |
| `text` | `String` | No | `''` | Text to display. |
| `textSize` | `String` | No | `'0.875rem'` | CSS font size. |
| `direction` | `String` | No | `'vertical'` | Use `vertical` or `horizontal`. |

## Examples

The [core plugin](../plugin.md#examples) registers `KLabel` globally.

```vue
<template>
  <KLabel text="Location" icon="place" direction="horizontal" />
</template>
```
