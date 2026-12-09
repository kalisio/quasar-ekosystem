---
title: PanZoom
description: Pan and zoom a DOM element within a viewport.
---

# PanZoom

`PanZoom` handles pointer drag, pinch, and wheel zoom in the browser. Center the element in its viewport at rest, for example with flexbox. For Vue lifecycle management, use [usePanZoom](../composables/use-pan-zoom.md). For images with built-in loading and error states, use [QeImage](../components/qe-image.md).

## constructor

### Signature

```js
new PanZoom(element, options = {})
```

### Description

Binds pointer and wheel interactions to a viewport containing the target element.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `element` | Element | yes | Element to transform. |
| `options.viewport` | Element | no | Containing viewport. Defaults to the target’s parent. |
| `options.maxScale` | number | no | Maximum scale, at least 1. Defaults to 8. |
| `options.onChange` | `(transform) => void` | no | Called with a fresh `{ x, y, scale }` snapshot when the transform changes. |

### Returns

| Type | Description |
| --- | --- |
| `PanZoom` | The new controller, initially at `{ x: 0, y: 0, scale: 1 }`. |

### Examples

```js
import { PanZoom } from '@kalisio/quasar-graphics'

const image = document.querySelector('#map-image')
const panZoom = new PanZoom(image, { maxScale: 4 })
```

## getTransform

### Signature

```js
panZoom.getTransform()
```

### Description

Reads the current transform as an independent snapshot.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
| --- | --- |
| `{ x: number, y: number, scale: number }` | Horizontal and vertical offsets in pixels and the scale multiplier. |

### Examples

```js
const { scale } = panZoom.getTransform()
```

## setTransform

### Signature

```js
panZoom.setTransform({ x, y, scale } = {})
```

### Description

Updates the supplied fields, keeping the current values for omitted fields. The scale is clamped between 1 and `maxScale`. Translation is constrained to the viewport. An axis is centered when the scaled element is smaller than the viewport on that axis.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `x` | `number` | no | Finite horizontal offset in pixels. |
| `y` | `number` | no | Finite vertical offset in pixels. |
| `scale` | `number` | no | Positive scale multiplier. |

### Returns

| Type | Description |
| --- | --- |
| `undefined` | Applies the update to the element. |

### Examples

```js
panZoom.setTransform({ scale: 2 })
```

## reset

### Signature

```js
panZoom.reset()
```

### Description

Requests scale 1 and zero translation, subject to the same viewport bounds as [setTransform](#settransform).

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
| --- | --- |
| `undefined` | Applies the bounded reset. |

### Examples

```js
panZoom.reset()
```

## destroy

### Signature

```js
panZoom.destroy()
```

### Description

Stops pan and zoom interactions and restores the inline styles changed by the controller. Call this when you no longer need the controller.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
| --- | --- |
| `undefined` | Releases the controller's DOM resources. |

### Examples

```js
panZoom.destroy()
```
