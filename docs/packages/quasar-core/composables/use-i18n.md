---
title: useI18n
description: Composable that provides access to the I18n utility.
---

# useI18n

Inject the plugin’s translation utility. Configure Vue I18n before calling `tie(key, params?)`. It returns the key when the active locale has no translation.

Call during component setup. Without a provider, Vue returns `undefined`. The injected object is shared and requires no cleanup.

## Signature

```js
const i18n = useI18n()
```

## Returns

| Type | Description |
| --- | --- |
| `object` or `undefined` | Injected i18n utility. See [plugin i18n setup](../plugin.md#accessing-i18n). |

## Examples

```js
import { useI18n } from '@kalisio/quasar-core'

const { tie } = useI18n()

const label = tie('app.welcome')
```

```html
<p>{{ tie('app.welcome') }}</p>
```
