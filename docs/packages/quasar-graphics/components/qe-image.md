---
title: QeImage
description: Display an image with optional pan and zoom.
---

# QeImage

QeImage centers a native image within its viewport while preserving its aspect ratio. Give the component a height when the image needs to fit within a fixed vertical space.

| Prop | Type | Default | Behavior |
| --- | --- | --- | --- |
| `src` | String | Required | Image URL. An empty string leaves the component idle. |
| `alt` | String | Required | Alternative text. Pass an empty string for a decorative image. |
| `panZoom` | Boolean | `false` | Enables PanZoom once the current image has loaded. |
| `panZoomOptions` | Object | `{}` | [PanZoom options](../models/pan-zoom.md) evaluated once during component setup. QeImage supplies its own viewport and controls when PanZoom is enabled. |

| Event | Payload |
| --- | --- |
| `load` | Native load event for the current image. |
| `error` | Native error event for the current image. |
| `transform` | Frozen `{ x, y, scale }` snapshot when the transform changes. |

The `loading` slot defaults to a Quasar spinner. The `error` slot defaults to a Quasar icon with the `broken_image` glyph. Changing `src` replaces the image and discards its PanZoom instance.

QeImage provides no built-in controls or keyboard navigation. Use the `actions` scoped slot to add accessible controls. It renders outside the viewport and receives unwrapped `ready`, `transform`, `transformed`, `setTransform` and `reset` values.

## Basic image

```vue
<script setup>
import { QeImage } from '@kalisio/quasar-graphics'
</script>

<template>
  <QeImage src="/images/overview.png" alt="Overview of the watershed" />
</template>
```

## Pan and zoom

```vue
<script setup>
import { QeImage } from '@kalisio/quasar-graphics'
</script>

<template>
  <QeImage
    src="/images/trails.png"
    alt="Trail map"
    pan-zoom
    :pan-zoom-options="{ maxScale: 4 }"
    style="height: 24rem"
  >
    <template #actions="{ ready, transform, transformed, setTransform, reset }">
      <button
        type="button"
        :disabled="!ready || transform.scale >= 4"
        @click="setTransform({ scale: transform.scale * 1.25 })"
      >
        Zoom in
      </button>
      <button
        type="button"
        :disabled="!ready || transform.scale <= 1"
        @click="setTransform({ scale: transform.scale / 1.25 })"
      >
        Zoom out
      </button>
      <button type="button" :disabled="!ready || !transformed" @click="reset()">
        Reset zoom
      </button>
    </template>
  </QeImage>
</template>
```
