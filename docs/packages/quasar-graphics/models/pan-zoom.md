---
title: PanZoom
description: Pan and zoom a DOM element within a viewport.
---

# PanZoom

`new PanZoom(element, options?)` binds pointer and wheel interactions to a viewport containing the target element. Center the target within the viewport at rest, for example with flexbox.

| Option | Behavior |
| --- | --- |
| `viewport` | DOM element that contains the target. Defaults to the target’s parent element. |
| `maxScale` | Finite maximum scale greater than or equal to 1. Defaults to 8. |
| `onChange` | Optional callback that receives a copy of the updated transform. |

| Method | Behavior |
| --- | --- |
| `getTransform()` | Returns a copy of the current `{ x, y, scale }` transform. |
| `setTransform({ x, y, scale })` | Updates the supplied fields and keeps the current values for omitted fields. Values must be finite. Translations are in pixels and may be negative. Scale must be positive and is clamped between 1 and `maxScale`. |
| `reset()` | Requests `{ x: 0, y: 0, scale: 1 }` and applies the viewport bounds. |
| `destroy()` | Removes listeners and observers and restores the original inline styles. |

PanZoom automatically centers the element on any axis where it is smaller than the viewport. Resetting an initially non-centered element may therefore result in a non-zero translation. At scale limits, regular wheel events allow the page to scroll when the scale cannot change. Trackpad pinches reported as Ctrl+wheel still suppress browser-level zoom.

```js
import { PanZoom } from '@kalisio/quasar-graphics'

const image = document.querySelector('#map-image')
const panZoom = new PanZoom(image, { maxScale: 4 })

panZoom.setTransform({ scale: 2 })
panZoom.reset()

// When removing the image
panZoom.destroy()
```
