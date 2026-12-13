---
title: Screen runtime
---

# Screen runtime

Use [Quasar Screen](https://quasar.dev/options/screen-plugin/) for viewport decisions and [useBreakpoint](../composables/use-breakpoint.md) for individual elements. Local breakpoints depend only on container size.

The [layout](./configuration.md#presentation) uses Quasar `Platform.is.mobile` and viewport orientation to select a profile. A narrow desktop window can be dense and still use `desktop`. A wide tablet can use `mobile-landscape` even when `dense` is false.

| Name | Type | Description |
| --- | --- | --- |
| `dense` | `boolean` | Quasar `Screen.lt[dense]`. |
| `wide` | `boolean` | Quasar `Screen.gt[wide]`. Both flags can be false. |
| `orientation` | `string` | `'portrait'` when height is at least width, otherwise `'landscape'`. |
| `profile` | `string` | Desktop devices always use `desktop`. Phones and tablets switch between `mobile-portrait` and `mobile-landscape` as the viewport rotates. |
| `fullscreen` | `boolean` | Quasar `AppFullscreen.isActive`. |

## setupScreen

Set both thresholds. Repeated calls reset omitted values to their defaults.

### Signature

```js
setupScreen({ dense = 'sm', wide = 'sm' } = {})
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `dense` | `string` | No | `'sm'` | `'sm'`, `'md'`, `'lg'` or `'xl'`. |
| `wide` | `string` | No | `'sm'` | `'xs'`, `'sm'`, `'md'` or `'lg'`. |

### Returns

| Type | Description |
| --- | --- |
| `Object` | Shared read-only reactive screen with unwrapped values. |

### Throws

An unsupported threshold throws before either value changes.

### Examples

```js
import { setupScreen } from '@kalisio/quasar-layout'

setupScreen({ dense: 'md', wide: 'lg' })
```

## getScreen

Read the screen with or without prior setup.

### Signature

```js
getScreen()
```

### Returns

| Type | Description |
| --- | --- |
| `Object` | Shared read-only reactive screen with unwrapped values. |

### Examples

```js
import { getScreen } from '@kalisio/quasar-layout'

const screen = getScreen()
console.log(screen.orientation)
```

## screen.toggleFullscreen

Install [AppFullscreen](https://quasar.dev/quasar-plugins/app-fullscreen/) with Quasar. Call from a user action.

### Signature

```js
screen.toggleFullscreen()
```

### Returns

| Type | Description |
| --- | --- |
| `Promise<boolean>` | `true` on success, `false` after logging a failed toggle. |

### Examples

```js
import { getScreen } from '@kalisio/quasar-layout'

const toggle = () => getScreen().toggleFullscreen()
```

## screen.lockOrientation

Request a native screen orientation lock. This does not change how viewport shape is measured.

### Signature

```js
screen.lockOrientation(orientation)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `orientation` | `string` | Yes | — | Native orientation lock value such as `'portrait'`. |
| `profile` | `string` | Desktop devices always use `desktop`. Phones and tablets switch between `mobile-portrait` and `mobile-landscape` as the viewport rotates. |

### Returns

| Type | Description |
| --- | --- |
| `Promise<boolean>` | `true` on success, `false` when unsupported or rejected. Rejections produce a warning. |

### Examples

```js
import { getScreen } from '@kalisio/quasar-layout'

const locked = await getScreen().lockOrientation('landscape')
```
