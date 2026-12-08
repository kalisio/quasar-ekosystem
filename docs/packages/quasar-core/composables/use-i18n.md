---
title: useI18n
description: Composable that provides access to the I18n utility.
---

# useI18n

Composable that provides access to the `I18n` utility from within a component setup.

## Usage

### Signature

```js
const i18n = useI18n()
```

### Returns

| Type | Description |
| --- | --- |
| object | Injected i18n utility. See [plugin i18n setup](../plugin.md#accessing-i18n). |

### Examples

```js
import { useI18n } from '@kalisio/quasar-core'

const { tie } = useI18n()

const label = tie('app.welcome')
```

```html
<p>{{ tie('app.welcome') }}</p>
```