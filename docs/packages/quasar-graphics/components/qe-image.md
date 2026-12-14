---
title: QeImage
description: Display an image with optional pan and zoom.
---

# QeImage

QeImage centers a native image within its viewport while preserving its aspect ratio. Give the component a height when the image needs to fit within a fixed vertical space.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `src` | `string` | Yes | — | Image URL. |
| `alt` | `string` | Yes | — | Alternative text. |
| `panZoom` | `boolean` | No | `false` | Enables PanZoom once the current image has loaded. |
| `panZoomOptions` | `object` | No | `{}` | [PanZoom options](../models/pan-zoom.md). |

An empty image URL leaves the component idle. Use empty alternative text for a decorative image. QeImage reads `panZoomOptions` during setup and overrides `viewport` and `enabled`. It uses its own viewport and enables pan and zoom after the image loads.

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `load` | `Event` | Native load event for the current image. |
| `error` | `Event` | Native error event for the current image. |
| `transform` | `{ x, y, scale }` | Emits a frozen snapshot when the transform changes. |

Changing `src` replaces the image and discards its PanZoom instance. An image already complete when mounted can update the displayed state without emitting a corresponding native event.

## Slots

| Name | Scope | Description |
| --- | --- | --- |
| `loading` | None | Shown while the image loads. Defaults to a Quasar spinner. |
| `error` | None | Shown when the image fails to load. Defaults to the `broken_image` icon. |
| `actions` | `{ ready, transform, transformed, setTransform, reset }` | Controls rendered outside the viewport. The scope contains the unwrapped [usePanZoom return values](../composables/use-pan-zoom.md#returns). |

## Examples

The examples assume the repository's landscape test fixture (`packages/quasar-graphics/test/fixtures/landscape.svg`) is available as `public/images/landscape.svg` in your app.

![Steel-blue landscape test image](../../../../packages/quasar-graphics/test/fixtures/landscape.svg)

### Basic image

```vue
<script setup>
import { QeImage } from '@kalisio/quasar-graphics'
</script>

<template>
  <QeImage src="/images/landscape.svg" alt="Steel-blue rectangle" />
</template>
```

### Pan and zoom

```vue
<script setup>
import { QeImage } from '@kalisio/quasar-graphics'
</script>

<template>
  <QeImage
    src="/images/landscape.svg"
    alt="Steel-blue rectangle"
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
