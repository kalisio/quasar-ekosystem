---
title: PanZoom
description: Pan and zoom a DOM element within a viewport.
---

# PanZoom

## Constructor

### Signature

```js
new PanZoom(element, options = {})
```

### Description

Binds pointer and wheel interactions to a viewport containing the target element. Center the target within the viewport at rest, for example with flexbox.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `element` | Element | yes | Element to transform. |
| `options.viewport` | Element | no | Containing viewport. Defaults to the target’s parent. |
| `options.maxScale` | number | no | Maximum scale, at least 1. Defaults to 8. |
| `options.onChange` | function | no | Callback receiving a transform snapshot. |

## Methods

| Name | Returns | Description |
| --- | --- | --- |
| `getTransform()` | object | Copy of the current `{ x, y, scale }` transform. |
| `setTransform({ x, y, scale })` | undefined | Updates the supplied transform fields. |
| `reset()` | undefined | Requests the identity transform within the viewport bounds. |
| `destroy()` | undefined | Removes observers and listeners and restores inline styles. |

Omitted transform fields keep their current values. Translations are finite pixel offsets. Scale must be positive and is clamped between 1 and `maxScale`.

PanZoom automatically centers the element on any axis where it is smaller than the viewport. Resetting an initially non-centered element may therefore result in a non-zero translation. At scale limits, regular wheel events allow the page to scroll when the scale cannot change. Trackpad pinches reported as Ctrl+wheel still suppress browser-level zoom.

## Examples

```js
import { PanZoom } from '@kalisio/quasar-graphics'

const image = document.querySelector('#map-image')
const panZoom = new PanZoom(image, { maxScale: 4 })

panZoom.setTransform({ scale: 2 })
panZoom.reset()

// When removing the image
panZoom.destroy()
```
