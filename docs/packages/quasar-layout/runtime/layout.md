---
title: Layout runtime
---

# Layout runtime

Manage [QeLayout](../components/QeLayout.md) from application code.

## setupLayout

Initialize the layout once per module instance. Only this call selects the persistence provider.

### Signature

```js
setupLayout(configuration = {})
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `configuration` | `Object` | No | `{}` | [Layout configuration](./configuration.md) with optional persistence. |

### Returns

| Type | Description |
| --- | --- |
| `Object` | Shared runtime with a read-only reactive `state` and the methods below. |

### Throws

Throws on repeated initialization, invalid configuration, a blank key or a provider without both `load` and `save` functions.

### Examples

```js
import { setupLayout } from '@kalisio/quasar-layout'

const layout = setupLayout({ persistence: 'project-layout' })
```

## getLayout

Retrieve the initialized layout from any component or application module.

### Signature

```js
getLayout()
```

### Returns

| Type | Description |
| --- | --- |
| `Object` | Shared runtime with a read-only reactive `state` and the methods below. |

### Throws

Throws before `setupLayout()` succeeds.

### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

const layout = getLayout()
console.log(layout.state.page.windows)
```

## Layout methods

Read `layout.state` directly in a Vue computed getter to follow replacements. Paths use dots, for example `header`, `footer`, `drawers.left`, `drawers.right`, `page`, `page.windows.notes` and `page.stickies.dock`. Use collection IDs in paths. All path methods throw for unknown targets. Window operations also throw for other elements.

The examples assume an initialized layout with the named elements.

### layout.configure

Validate and clone a replacement configuration. This resets stacking order to windows followed by stickies in array order. The persistence provider stays unchanged.

#### Signature

```js
layout.configure(configuration = {})
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `configuration` | `Object` | No | `{}` | New [layout](./configuration.md). |

#### Throws

Invalid elements, IDs, widget selection, presentation bindings or requested geometry cause validation to fail before replacement.

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

getLayout().configure({ page: { windows: [{ id: 'notes' }] } })
```

### layout.getPresentation

Resolve the active [presentation](./configuration.md#presentation) using the current screen settings.

#### Signature

```js
layout.getPresentation(element)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `element` | `Object` | Yes | — | Configured element from `layout.state`. |

#### Returns

| Type | Description |
| --- | --- |
| `Object` | Flat presentation or selected profile. |

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

const layout = getLayout()
const profile = layout.getPresentation(layout.state.page)
```

### layout.show

Make the element visible. A minimized window also regains focus and leaves the dock.

#### Signature

```js
layout.show(path)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string` | Yes | — | Element path. |

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

getLayout().show('page.windows.notes')
```

### layout.hide

Hide the element and clear minimization for a window. Maximization is preserved.

#### Signature

```js
layout.hide(path)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string` | Yes | — | Element path. |

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

getLayout().hide('page.windows.notes')
```

### layout.toggle

Reverse visibility. A minimized window instead becomes active and regains focus.

#### Signature

```js
layout.toggle(path)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string` | Yes | — | Element path. |

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

getLayout().toggle('page.windows.notes')
```

### layout.focus

Bring a window or sticky to the front of its stacking level without changing visibility. Other element types throw.

#### Signature

```js
layout.focus(path)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string` | Yes | — | Window or sticky path. |

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

getLayout().focus('page.windows.notes')
```

### layout.minimize

Minimize a visible window only if `minimizable` is `true`. The window stays logically visible and retains its maximized state.

#### Signature

```js
layout.minimize(path)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string` | Yes | — | Window path. |

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

getLayout().minimize('page.windows.notes')
```

### layout.maximize

Maximize and focus a visible, unminimized floating window unless already maximized or `maximizable` is `false`.

#### Signature

```js
layout.maximize(path)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string` | Yes | — | Window path. |

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

getLayout().maximize('page.windows.notes')
```

### layout.restore

Clear minimization and focus the window. If already unminimized, clear maximization even when the control is hidden.

#### Signature

```js
layout.restore(path)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string` | Yes | — | Window path. |

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

getLayout().restore('page.windows.notes')
```

### layout.setCurrent

Select a widget without changing visibility or stacking order.

#### Signature

```js
layout.setCurrent(windowId, widgetId)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `windowId` | `string` | Yes | — | Window ID. |
| `widgetId` | `string` | Yes | — | Widget ID in that window. |

#### Throws

Throws for an unknown window or a widget outside that window.

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

getLayout().setCurrent('notes', 'editor')
```

### layout.save

Write a detached JSON snapshot. Disabled persistence makes this a no-op.

#### Signature

```js
layout.save()
```

#### Returns

| Type | Description |
| --- | --- |
| `Promise<void>` | Resolves after the provider finishes. |

#### Throws

Rejects on serialization or storage errors. Functions and symbols encountered during serialization cause a `TypeError`.

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

await getLayout().save()
```

### layout.load

Read and validate a snapshot before replacing state. Saved stacking indices, when present, must cover every integer from one through the total number of windows and stickies exactly once.

#### Signature

```js
layout.load()
```

#### Returns

| Type | Description |
| --- | --- |
| `Promise<boolean>` | `true` after replacement, `false` when disabled or no data exists. |

#### Throws

Rejects on storage, parsing, serialization or validation failure. The previous layout remains active.

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

const restored = await getLayout().load()
```

## Layout persistence

`setupLayout()` uses the browser's localStorage with the key `qe-layout`. Call `save()` and `load()` explicitly.

```js
import { setupLayout } from '@kalisio/quasar-layout'

const layout = setupLayout()
await layout.save()
const restored = await layout.load()
```

Set `persistence` to a string to choose a different key or to `false` to disable persistence. A custom implementation can use synchronous or asynchronous methods.

```js
import { setupLayout } from '@kalisio/quasar-layout'

const preferences = new Map()
const layout = setupLayout({
  persistence: {
    load: () => preferences.get('workspace-layout'),
    save: configuration => preferences.set('workspace-layout', configuration)
  }
})
```

`save()` passes a detached JSON-compatible configuration to the persistence implementation. It includes visibility, window state, selected widgets, focus order, responsive presentations and requested geometry. Use registered component names and JSON-compatible props for layouts you intend to persist. Widget-local state is outside the saved layout.

`load()` returns `true` when it applies a configuration and `false` when persistence is disabled or storage returns `null` or `undefined`. Invalid data and storage failures reject the operation and leave the current layout intact. The default implementation accesses localStorage only on explicit save or load, and those calls reject if localStorage is unavailable. Restored geometry is constrained by the current workspace and applies in the profile where it was requested.

Calling `configure()` changes the live layout. A saved copy changes only when you call `save()`.
