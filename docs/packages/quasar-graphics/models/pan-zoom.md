---
title: PanZoom
description: Pan and zoom a DOM element within a viewport.
---

# PanZoom

`PanZoom` handles pointer drag, pinch, and wheel zoom in the browser. Center the element in its viewport at rest, for example with flexbox. For Vue lifecycle management, use [usePanZoom](../composables/use-pan-zoom.md). For images with built-in loading and error states, use [QeImage](../components/qe-image.md).

## Constructor

Binds pointer and wheel interactions to a viewport containing the target element. The controller disables viewport scrolling, touch gestures and text selection. A `ResizeObserver` updates the bounds when either element changes size.

### Signature

```js
new PanZoom(element, options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `element` | Element | Yes | — | Element to transform. |
| `options.viewport` | Element | No | Target’s parent | Containing viewport. |
| `options.maxScale` | number | No | `8` | Maximum scale, at least 1. |
| `options.onChange` | `(transform) => void` | No | — | Called with a fresh `{ x, y, scale }` snapshot when the transform changes. |

### Returns

| Type | Description |
| --- | --- |
| `PanZoom` | The new controller, initially at `{ x: 0, y: 0, scale: 1 }`. |

### Throws

Construction requires a DOM element, a plain options object and a distinct ancestor viewport. Invalid arguments, a nonfinite `maxScale`, a maximum below 1 or a supplied nonfunction callback cause an error.

### Examples

```js
import { PanZoom } from '@kalisio/quasar-graphics'

const image = document.querySelector('#map-image')
const panZoom = new PanZoom(image, { maxScale: 4 })
```

## Methods

### getTransform

Reads the current transform as an independent snapshot.

#### Signature

```js
panZoom.getTransform()
```

#### Returns

| Type | Description |
| --- | --- |
| `{ x: number, y: number, scale: number }` | Horizontal and vertical offsets in pixels and the scale multiplier. |

#### Examples

```js
const { scale } = panZoom.getTransform()
```

### setTransform

Updates the supplied fields, keeping the current values for omitted fields. The scale is clamped between 1 and `maxScale`. Translation is constrained to the viewport. An axis is centered when the scaled element is smaller than the viewport on that axis.

#### Signature

```js
panZoom.setTransform({ x, y, scale } = {})
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `x` | `number` | No | Current offset | Finite horizontal offset in pixels. |
| `y` | `number` | No | Current offset | Finite vertical offset in pixels. |
| `scale` | `number` | No | Current scale | Positive scale multiplier. |

#### Throws

An active controller rejects nonfinite offsets and nonpositive or nonfinite scales. After `destroy()`, updates have no effect.

#### Examples

```js
panZoom.setTransform({ scale: 2 })
```

### reset

Requests scale 1 and zero translation, subject to the same viewport bounds as [setTransform](#settransform).

#### Signature

```js
panZoom.reset()
```

#### Examples

```js
panZoom.reset()
```

### destroy

Stops pan and zoom interactions and restores the inline styles changed by the controller. Call this when you no longer need the controller.

#### Signature

```js
panZoom.destroy()
```

#### Examples

```js
panZoom.destroy()
```
