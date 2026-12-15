---
title: Layout configuration
---

# Layout configuration

Use plain objects with [setupLayout](./runtime/layout.md#setuplayout) or [layout.configure](./runtime/layout.md#layout-configure), which validate them against a JSON Schema. Register hosted components on the Vue app before mounting [QeLayout](./components/QeLayout.md).

See [workspace stacking](./index.md#workspace-stacking) for the interaction between windows, stickies and FABs.

## Options

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `view` | `string` | No | Quasar default | [QLayout view](https://quasar.dev/layout/layout/). |
| `header`, `footer` | `Object` | No | `null` each | Hosted [elements](#element). |
| `drawers.left`, `drawers.right` | `Object` | No | `null` each | Hosted drawer elements. |
| `page` | `Object` | No | `{}` | Element with optional content, window, sticky and FAB collections. |
| `page.windows` | `Object[]` | No | `[]` | [Windows](#window) in initial stacking order. |
| `page.stickies` | `Object[]` | No | `[]` | [Stickies](#sticky-presentation) above windows initially. |
| `page.fabs` | `Object[]` | No | `[]` | [FABs](#fab-presentation) above stickies initially. |
| `persistence` | `string`, `false` or `Object` | No | `'qe-layout'` | Setup only. Storage key, disabled storage or [provider](./index.md#layout-persistence). |
| `autoSave` | `boolean` | No | `true` | Setup only. Save the changes made through the runtime automatically, see [layout persistence](./index.md#layout-persistence). |

## Examples

```js
export const configuration = {
  view: 'hHh LpR fFf',
  drawers: { left: { component: 'ToolList', visible: false } },
  page: {
    component: 'ProjectMap',
    windows: [{
      id: 'notes',
      widgets: [{ id: 'editor', component: 'NoteEditor' }],
      presentation: {
        desktop: { type: 'pane', width: 280 },
        'mobile-portrait': { type: 'bottom-sheet' }
      }
    }]
  }
}
```

## Element

Use a nonblank string ID unique within each collection. Avoid dots in IDs used in [paths](./runtime/layout.md#layout-methods). Windows host widgets instead of a direct component.

### Options

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | Windows, stickies and FABs | — | Collection key. |
| `component` | `string` | For hosted content | — | Registered component name or HTML tag. |
| `props` | `Object` | No | `{}` | Props passed to hosted content. |
| `visible` | `boolean` | No | `true` | Initial visibility. |
| `presentation` | `Object` | No | `{}` | [Visual and behavioral settings](#presentation). |
| `requestedGeometry` | `Object` | No | — | Saved window, sticky or FAB geometry. Sheets save only their `height` or `width`, without `x` and `y`. |

A saved geometry request contains finite pixel coordinates `x` and `y`, optional finite nonnegative `width` and `height`, and a `profile` (a profile name or `null` for flat presentations). The workspace constrains the displayed geometry. Changing profiles clears the departing profile's active request.

### Examples

```js
const header = { component: 'ProjectHeader', props: { title: 'Review' } }
```

## Window

A window extends the [element](#element) settings. A minimized window can still be maximized when restored.

### Options

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | Window ID | Title and dock label. A tooltip shows the full title when it is truncated. |
| `icon` | `string` | No | — | Quasar icon name. |
| `widgets` | `Object[]` | No | `[]` | [Widget definitions](#widget). |
| `current` | `string` | No | First widget ID or `null` | Selected widget in this window. |
| `minimized` | `boolean` | No | `false` | Ignored when hidden. |
| `maximized` | `boolean` | No | `false` | Fills the content area in floating mode. |

### Examples

```js
const notes = { id: 'notes', widgets: [{ id: 'editor', component: 'NoteEditor' }] }
```

## Widget

Windows with multiple widgets display [Quasar tabs](https://quasar.dev/vue-components/tabs/). A single widget displays directly.

### Options

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | Yes | — | Nonblank key unique within the window. |
| `component` | `string` | For content | — | Registered name or HTML tag. |
| `props` | `Object` | No | `{}` | Hosted component props. |
| `label` | `string` or `number` | No | Widget ID | Tab text. |
| `icon` | `string` | No | — | Tab icon. |
| `tab` | `Object` | No | — | `QTab` overrides. The ID controls the tab name. |

### Examples

```js
const history = { id: 'history', component: 'HistoryList', tab: { icon: 'history' } }
```

## Presentation

Use a flat object or a set of profiles. The layout selects the presentation matching [screen.profile](./runtime/screen.md). Missing profiles fall back to `desktop`. Each selected profile replaces the entire presentation, so a presentation with profiles cannot hold other fields.

Window, sticky and FAB presentations only accept the options documented below. Validation rejects any other field and any value outside the listed ones.

### Options

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `desktop` | `Object` | With profiles | — | Base presentation. |
| `mobile-portrait`, `mobile-landscape` | `Object` | No | `desktop` | Orientation overrides for phones and tablets. |
| `class`, `style` | `string`, `Object`, `Array`, `false` or `null` | No | — | [Presentation bindings](./styling.md) inside a profile or flat presentation. |
| `alwaysOnTop` | `boolean` | No | `false` | Upper stacking level for windows, stickies and FABs. |

Other presentation fields on [headers and footers](https://quasar.dev/layout/header-and-footer/), [drawers](https://quasar.dev/layout/drawer/) and [pages](https://quasar.dev/layout/page/) pass through to Quasar. The layout controls visibility, drawer side and page sizing.

### Examples

```js
const presentation = { desktop: { width: 320 }, 'mobile-portrait': { width: 240 } }
```

## Window presentation

Only floating windows support dragging, resizing and maximizing. Maximizing suspends dragging and resizing. A pane reserves a grid track. The first visible, unminimized pane on each edge determines its size. Panes on the same edge overlap. Sheets overlay the content area.

### Options

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `type` | `string` | No | `'floating'` | `'floating'`, `'pane'`, `'bottom-sheet'` or `'side-sheet'`. |
| `placement` | `string` | No | `'left'` for panes, otherwise `'right'` | Left or right for floating windows and side sheets. Panes also accept `'top'` and `'bottom'`. Bottom sheets ignore placement. |
| `width` | `number` or `string` | No | Floating `400`, side pane `300`, side sheet `'40%'` | Pixels or CSS size. |
| `height` | `number` or `string` | No | Floating `500`, horizontal pane `200`, bottom sheet `'50%'` | Pixels or CSS size. |
| `draggable`, `resizable` | `boolean` | No | `false` each | Enable title dragging of floating windows, and resizing: from the edges and corners of floating windows, from the handle along the free edge of sheets, which also responds to the arrow keys and replaces their minimize and close buttons. Side sheets keep a 16 px gutter for their handle. |
| `minWidth`, `minHeight` | `number` | No | `100`, `80` | Resize limits in pixels, subject to available space. A sheet released below its minimum size is minimized when `minimizable`, otherwise closed when `closable`. |
| `closable` | `boolean` | No | `true` | Show the close button, which hides the window. |
| `minimizable` | `boolean` | No | `false` | Enable minimization. |
| `maximizable` | `boolean` | No | `true` | Enable floating maximize and show maximize and restore controls. |
| `navigation` | `Object` | No | `{}` | [Widget navigation](#widget-navigation). |

The maximize and restore buttons share the same setting. Each responsive presentation profile uses its own settings. For example, a floating window stays maximized when switching to a floating profile with `maximizable: false`, and `layout.restore(path)` can still restore it.

### Examples

```js
const presentation = { draggable: true, resizable: true, minimizable: true }
```

## Widget navigation

Windows with two or more widgets display a horizontal Activity Bar by default. A single widget displays directly. Configure `presentation.navigation` on a window or in an individual responsive presentation profile.

Vertical tabs use a compact, fixed-width Activity Bar. Each tab displays its icon or up to two initials from the widget label, using its ID when the label is missing or blank. The full widget label or ID is used for the tooltip and accessible name. Horizontal tabs display their configured labels and icons, with the full label as tooltip when it is truncated.

Automatic orientation uses the window content width before the navigation rail takes up space. The selected widget and its local state survive orientation changes.

### Options

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `orientation` | `string` | No | `'horizontal'` | Use `'horizontal'`, `'vertical'`, or `'auto'`. Automatic tabs are horizontal at `xs` and `sm`, and vertical at `md` and above. |
| `props` | `Object` | No | — | Quasar `QTabs` props, such as `dense`, `activeColor`, and `indicatorColor`. |

### Examples

```js
const navigation = { orientation: 'auto', props: { dense: true, activeColor: 'primary' } }
```

## Sticky presentation

A sticky positions its hosted component in the workspace. Its default surface is transparent with no border, corner rounding, or shadow. Set the sticky CSS custom properties with the [theme runtime](./runtime/theme.md) or locally through `presentation.style` to style the container.

Stickies default to `draggable: false`, `dragHandle: 'auto'`, and `alwaysOnTop: false`. Set `draggable: true` to enable the grip. Each responsive presentation can set its own handle mode. A sticky or FAB whose hosted component renders no element is hidden, including its grip.

| Mode | Visibility |
| --- | --- |
| `always` | Always visible. |
| `hover` | Appears after 600 ms of pointer hover. |
| `long-press` | Appears after 600 ms of holding a primary pointer on the sticky. |
| `auto` | Default. Uses hover for mouse and hovering pen input and long press for touch. |

After a long press, release and press the grip again within 1.5 seconds. Moving more than 8 px during the initial hold cancels it. The grip reserves space while hidden. Focus it with Tab and use arrow keys to move in 10 px steps.

### Options

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `position` | `string` | No | `'bottom-right'` | Edge, corner such as `'top-left'`, or `'center'`. |
| `offset` | `number[]` | No | `[0, 0]` | Horizontal and vertical pixel margins clamped to half the available dimension. |
| `expand` | `boolean` | No | `false` | Fill each centered axis within the margins. |
| `draggable` | `boolean` | No | `false` | Enable the grip. |
| `dragHandle` | `string` | No | `'auto'` | Grip visibility mode above. |

### Examples

```js
const presentation = { position: 'bottom-right', offset: [16, 16], draggable: true }
```

## FAB presentation

A FAB hosts a component that renders a [QFab](https://quasar.dev/vue-components/floating-action-button) and its actions. It takes the same options and handle modes as a [sticky](#sticky-presentation), but its frame never clips the hosted content, so actions can open past the FAB edges. The workspace still clips anything beyond its own edges, so open the actions toward the workspace.

The FAB works out where its actions should open from its orientation and the position of its center in the workspace, and updates it when the FAB moves or the workspace resizes. It passes the result to the hosted component as the `direction` and `vertical-actions-align` props, named after the [QFab](https://quasar.dev/vue-components/floating-action-button) props, so the component can bind them to its `q-fab`. Props configured on the FAB take precedence.

| Orientation | `direction` | `vertical-actions-align` |
| --- | --- | --- |
| `vertical` | `down` in the upper half, `up` in the lower half | `left`, `center` or `right` in the left, middle or right third |
| `horizontal` | `right` in the left half, `left` in the right half | `center` |

Horizontal actions should show their icon only, with `hide-label` and their label as tooltip, since a row of labels quickly becomes unreadable.

### Options

Besides the [sticky options](#sticky-presentation):

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `orientation` | `string` | No | `'vertical'` | `'vertical'` lists the actions above or below the FAB, `'horizontal'` beside it. |

### Examples

```js
const fab = {
  id: 'quick-actions',
  component: 'QuickActions',
  presentation: { position: 'bottom-right', offset: [16, 16], orientation: 'horizontal', draggable: true, alwaysOnTop: true }
}
```

```vue
<template>
  <q-fab icon="bolt" label="Quick actions" hide-label :direction="direction" :vertical-actions-align="verticalActionsAlign">
    <q-fab-action icon="dark_mode" label="Toggle dark mode" :hide-label="horizontal" @click="$q.dark.toggle()">
      <q-tooltip v-if="horizontal">Toggle dark mode</q-tooltip>
    </q-fab-action>
  </q-fab>
</template>

<script setup>
import { computed } from 'vue'
import { is } from '@kalisio/common-core/predicates'

const props = defineProps({ direction: String, verticalActionsAlign: String })
const horizontal = computed(() => is.oneOf(props.direction, ['left', 'right']))
</script>
```
