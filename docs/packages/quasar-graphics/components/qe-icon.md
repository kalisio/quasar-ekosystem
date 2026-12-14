---
title: QeIcon
description: Display a Quasar icon with an optional overlay.
---

# QeIcon

QeIcon wraps Quasar's [QIcon](https://quasar.dev/vue-components/icon/). Pass attributes such as `name` and `size` to configure the base icon.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `color` | `string` | No | `undefined` | Base icon color. See [palette](../utilities/palette.md) for color formats and [stylesheet setup](../index.md#css-for-custom-color-bindings) for custom colors. |
| `overlay` | `object` | No | `undefined` | Overlay icon configuration. |

The overlay accepts QIcon props such as `name`, `size` and `color`. Set `rotation` in degrees. Choose glyph names from the icon set configured in your Quasar application.

## Slots

| Name | Scope | Description |
| --- | --- | --- |
| `default` | — | Content rendered inside the base QIcon, before the overlay. |

## Examples

```vue
<script setup>
import { QeIcon } from '@kalisio/quasar-graphics'
</script>

<template>
  <QeIcon
    name="cloud"
    size="32px"
    color="grey-3"
    :overlay="{ name: 'check', size: '20px', color: 'positive', rotation: -10 }"
  />
  <span>Upload complete</span>
</template>
```
