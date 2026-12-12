---
title: usePlatform
description: Composable that provides access to the Platform utility.
---

# usePlatform

Composable that provides access to the `Platform` utility. Wraps `inject('platform')` for convenient use in components.

Call during component setup. Without a provider, Vue returns `undefined`. The injected object is shared and requires no cleanup.

## Signature

```js
const platform = usePlatform()
```

## Returns

| Type | Description |
|------|-------------|
| `object` or `undefined` | The initialized `Platform` singleton. See [Platform](../utilities/platform.md) |

## Examples

```js
import { usePlatform } from '@kalisio/quasar-core'

const platform = usePlatform()

const isDesktop = platform.is.desktop
```

```html
<p v-if="platform.is.desktop">Desktop view</p>
```
