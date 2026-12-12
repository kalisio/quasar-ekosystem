---
title: Theme runtime
---

# Theme runtime

## getTheme

Access the shared theme without initialization. See [styling](../styles/styling.md) for names and defaults.

### Signature

```js
getTheme()
```

### Returns

| Type | Description |
| --- | --- |
| `Object` | Read-only reactive runtime with `apply`, `reset` and unwrapped `state` (current map or `null`). |

### Examples

```js
import { getTheme } from '@kalisio/quasar-layout'

const theme = getTheme()
console.log(theme.state)
```

## theme.apply

Replace inline CSS variables on `document.body.style`. Omitted properties regain their original declarations and priorities. An empty map resets the theme. Quasar manages dark mode.

### Signature

```js
theme.apply(configuration)
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `configuration` | `Object` | Yes | — | Plain map of names matching `^--[\w-]+$` to nonblank strings or finite numbers. |

### Throws

Invalid maps, names or values throw before changes. A nonempty map requires a document body.

### Examples

```js
import { getTheme } from '@kalisio/quasar-layout'

const theme = getTheme()
theme.apply({
  '--q-primary': '#006f88',
  '--qe-window-radius': '8px',
  '--qe-window-titlebar-background': 'var(--app-surface)',
  '--app-accent': 'var(--q-primary)'
})
```

## theme.reset

Restore all original inline values and priorities and set `state` to `null`. Repeated resets have no effect.

### Signature

```js
theme.reset()
```

### Examples

```js
import { getTheme } from '@kalisio/quasar-layout'

getTheme().reset()
```
