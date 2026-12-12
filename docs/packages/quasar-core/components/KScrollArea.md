---
title: KScrollArea
---

# KScrollArea

Fits a [QScrollArea](https://quasar.dev/vue-components/scroll-area/) to the content height up to the configured maximum.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `maxHeight` | `Number` | Yes | — | Maximum height in pixels. |
| `visible` | `Boolean` | No | `true` | Show the scrollbar. |
| `dense` | `Boolean` | No | `false` | Use a thinner scrollbar. |

## Events

| Name | Payload | Description |
| --- | --- | --- |
| `scrolled` | `object` | Quasar scroll information. |

## Slots

| Name | Scope | Description |
| --- | --- | --- |
| `default` | — | Scrollable content. |

## Methods

### getScroll

Read current scroll information.

#### Signature

```js
getScroll()
```

#### Returns

| Type | Description |
| --- | --- |
| `object` | Quasar scroll information. |

### getScrollPosition

Read the offset on one axis.

#### Signature

```js
getScrollPosition(axis)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `axis` | `string` | Yes | — | `vertical` or `horizontal`. |

#### Returns

| Type | Description |
| --- | --- |
| `number` | Offset in pixels. |

### setScrollPosition

Scroll to a pixel offset.

#### Signature

```js
setScrollPosition(axis, offset, duration)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `axis` | `string` | Yes | — | `vertical` or `horizontal`. |
| `offset` | `number` | Yes | — | Pixel position. |
| `duration` | `number` | No | — | Animation duration in milliseconds. |

## Examples

The [core plugin](../plugin.md#examples) registers `KScrollArea` globally.

```vue
<template>
  <KScrollArea :max-height="180">Report details</KScrollArea>
</template>
```
