---
title: QeIcon
description: Display a Quasar icon with an optional overlay.
---

# QeIcon

QeIcon wraps Quasar's QIcon. Pass attributes such as `name` and `size` to configure the base icon.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `color` | String | `undefined` | Base icon color. See [palette](../utilities/palette.md) for color formats and CSS setup. |
| `overlay` | Object | `undefined` | Optional second icon. Supply QIcon props such as `name`, `size` and `color`. Set `rotation` to rotate the overlay in degrees. |

The default slot renders inside the base icon. Choose glyph names from the icon set configured in your Quasar application.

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
