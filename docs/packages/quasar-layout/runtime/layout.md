---
title: Layout runtime
---

# Layout runtime

Manage [QeLayout](../components/QeLayout.md) from application code.

## setupLayout

Initialize the layout once per module instance and wait for it before mounting [QeLayout](../components/QeLayout.md). Only this call selects the [persistence provider](../index.md#layout-persistence).

### Signature

```js
setupLayout(configuration = {})
```

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `configuration` | `Object` | No | `{}` | [Layout configuration](../configuration.md) with optional persistence. |
| `configuration.persistence` | `string`, `false` or `Object` | No | `'qe-layout'` | Storage key, disabled storage or [provider](../index.md#layout-persistence). |
| `configuration.autoSave` | `boolean` | No | `true` | Save the [changes made through the runtime](../index.md#layout-persistence) automatically. |

### Returns

| Type | Description |
| --- | --- |
| `Promise<Object>` | Shared runtime with a read-only reactive `state` and the methods below. |

### Throws

Rejects on repeated initialization, including while a previous one is pending, an [invalid configuration](#layout-configure), a blank key, a provider without both `load` and `save` functions or an `autoSave` option that is not a boolean. A failed initialization can be retried.

### Examples

```js
import { setupLayout } from '@kalisio/quasar-layout'

const layout = await setupLayout({ persistence: 'project-layout' })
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

Read `layout.state` directly in a Vue computed getter to follow replacements. Paths use dots, for example `header`, `footer`, `drawers.left`, `drawers.right`, `page`, `page.windows.notes`, `page.stickies.marker` and `page.fabs.dock`. Use collection IDs in paths. All path methods throw for unknown targets. Window operations also throw for other elements.

The examples assume an initialized layout with the named elements.

### layout.configure

Validate and clone a replacement configuration. This resets stacking order to windows, then stickies, then FABs, each in array order. The persistence provider stays unchanged.

The configuration is validated against a JSON Schema with the `validate` operator of `@kalisio/common-core`. The schema is compiled on the first call. Use trees of plain objects, arrays and JSON values, except for components and props: the schema cannot reject cycles or other objects, such as a `Set`.

#### Signature

```js
layout.configure(configuration = {})
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `configuration` | `Object` | No | `{}` | New [layout](../configuration.md). |

#### Returns

| Type | Description |
| --- | --- |
| `Promise<void>` | Resolves once the configuration replaces the state. |

#### Throws

Invalid elements, IDs, widget selection, presentation options and bindings or requested geometry reject before replacement. The message lists each invalid property with its JSON Pointer, along with the unknown field or the allowed values when relevant, for example `Invalid layout configuration: /page/stickies/0/presentation/dragHandle must be equal to one of the allowed values: "always", "hover", "long-press", "auto"`. These checks are development assertions, ignored in production builds.

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

await getLayout().configure({ page: { windows: [{ id: 'notes' }] } })
```

### layout.getPresentation

Resolve the active [presentation](../configuration.md#presentation) using the current screen settings.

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

Bring a window, sticky or FAB to the front of its stacking level without changing visibility. A focused window becomes the [active window](../index.md#workspace-stacking). Other element types throw.

#### Signature

```js
layout.focus(path)
```

#### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string` | Yes | — | Window, sticky or FAB path. |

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

Write a detached JSON snapshot. Disabled persistence makes this a no-op. The layout also saves itself after its changes, unless `autoSave` is `false`.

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

Read and validate a snapshot before replacing state. Saved stacking indices, when present, must cover every integer from one through the total number of windows, stickies and FABs exactly once.

#### Signature

```js
layout.load()
```

#### Returns

| Type | Description |
| --- | --- |
| `Promise<boolean>` | `true` after replacement, `false` when disabled or no data exists. |

#### Throws

Rejects on storage, parsing, serialization or validation failure. Snapshots are validated with the same rules as `layout.configure`, but the checks also run in production builds and reject with a `TypeError`. The previous layout remains active.

#### Examples

```js
import { getLayout } from '@kalisio/quasar-layout'

const restored = await getLayout().load()
```
