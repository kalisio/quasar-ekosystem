---
title: Platform
description: Browser platform detection and WebGL capabilities.
---

# Platform

The `platform` module extends [Quasar Platform](https://quasar.dev/options/platform-detection) with application build information and WebGL capabilities.

It provides a unified interface for accessing browser, device and environment information.

The module exposes a singleton `Platform` object that must be initialized before use.

See [platform properties](../index.md#platform-properties) and [WebGL capabilities](../index.md#webgl-capabilities) for the fields available after initialization.

## initialize

Sets the build mode, reads Quasar’s platform information and logs the initialized platform. The first call needs browser access to `document` and the Canvas API. Initialize during browser startup, outside server rendering and service workers. Later calls update the build mode and reuse the cached WebGL result.

### Signature

```js
Platform.initialize(buildMode)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `buildMode` | `string` | Yes | — | `'SPA'` for a single-page application or `'PWA'` for a progressive web application. |

### Throws

Development assertions reject unsupported build modes. Canvas and WebGL errors propagate. If neither context is available, `Platform.webgl` contains `{ supported: false }`.

### Examples

```js
import { Platform } from '@kalisio/quasar-core'

Platform.initialize('PWA')

Platform.is.pwa // true
```

For an SPA build:

```js
Platform.initialize('SPA')

Platform.is.pwa // false
```

Existing Quasar Platform properties remain accessible:

```js
Platform.is.desktop
Platform.is.mobile
Platform.is.name
Platform.is.version
Platform.is.platform

Platform.has.touch
Platform.has.webStorage

Platform.within.iframe
```


```js
import { Platform } from '@kalisio/quasar-core'

Platform.initialize('PWA')

// Application environment
console.log(Platform.is.pwa)
console.log(Platform.is.mobile)
console.log(Platform.within.iframe)

// Browser capabilities
console.log(Platform.has.touch)

// Graphics capabilities
if (Platform.webgl.supported) {
  console.log('WebGL available:', Platform.webgl.version)
} else {
  console.warn('WebGL is not available')
}
```
