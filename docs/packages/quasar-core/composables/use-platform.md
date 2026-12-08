---
title: usePlatform
description: Composable that provides access to the Platform utility.
---

# usePlatform

Composable that provides access to the `Platform` utility. Wraps `inject('platform')` for convenient use in components.

## Usage

### Signature

```js
const platform = usePlatform()
```

### Returns

| Type | Description |
|------|-------------|
| `object` | The initialized `Platform` singleton. See [Platform](../utilities/platform.md) |

### Examples

```js
import { usePlatform } from '@kalisio/quasar-core'

const platform = usePlatform()

const isDesktop = platform.is.desktop
```

```html
<p v-if="platform.is.desktop">Desktop view</p>
```
