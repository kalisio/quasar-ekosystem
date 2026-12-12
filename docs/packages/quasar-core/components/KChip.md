---
title: KChip
---

# KChip

Displays a translated label in [QChip](https://quasar.dev/vue-components/chip/). The source depends on an unavailable palette utility. The template listens for `updated:selected` while the component declares `update:selected`, so selection changes are unreliable.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `String or Number` | No | `''` | Translated label. |
| `hideLabel` | `Boolean` | No | `false` | Hide label text. |
| `tooltip` | `String` | No | `undefined` | Tooltip text. |
| `tooltipBehavior` | `String` | No | `'truncated'` | Show the tooltip `always`, when `truncated`, or `never`. |
| `icon` | `String` | No | `undefined` | Icon name. |
| `iconRight` | `String` | No | `undefined` | Trailing icon name. |
| `iconRemove` | `String` | No | `'cancel'` | Removal icon. |
| `iconSelected` | `String` | No | `'check'` | Selection icon. |
| `hideIcon` | `Boolean` | No | `false` | Suppress the leading icon. |
| `modelValue` | `Boolean` | No | `true` | Visibility state. |
| `selected` | `Boolean` | No | `null` | Chip selection state. |
| `color` | `String` | No | `'grey-7'` | Quasar color name. |
| `textColor` | `String` | No | `undefined` | Foreground color. |
| `size` | `String` | No | `'md'` | Quasar size. |
| `dense` | `Boolean` | No | `false` | Use compact spacing. |
| `square` | `Boolean` | No | `false` | Use square corners. |
| `outline` | `Boolean` | No | `false` | Use an outlined appearance. |
| `clickable` | `Boolean` | No | `false` | Enable click interaction. |
| `removable` | `Boolean` | No | `false` | Show removal control. |
| `disable` | `Boolean` | No | `false` | Disable interaction. |

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `boolean` | Visibility changed. |
| `remove` | `—` | Removal requested. |
| `click` | `MouseEvent` | Chip clicked. |

## Slots

| Name | Scope | Description |
| --- | --- | --- |
| `default` | — | Content following the label. |

## Examples

The [core plugin](../plugin.md#examples) registers `KChip` globally.

```vue
<template>
  <KChip label="Active" removable />
</template>
```
