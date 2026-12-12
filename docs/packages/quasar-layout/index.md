---
title: quasar-layout
description: An extended Quasar layout for Kalisio applications
---

# quasar-layout

_An extended Quasar layout for Kalisio applications_

## Overview

_TODO_

## Installation

Install with your preferred package manager:

::: code-group

```bash [pnpm]
pnpm add @kalisio/quasar-layout
```

```bash [npm]
npm install @kalisio/quasar-layout
```

```bash [yarn]
yarn add @kalisio/quasar-layout
```

:::

## Styling layout elements

Import Quasar CSS and `@kalisio/quasar-layout/style.css` before your application styles. The same import works with workspace-linked source and published packages. With the `development` export condition, the stylesheet loads the shared layout and theme rules and Vue loads scoped styles from the source components. The published stylesheet bundles all three.

Set optional `class` and `style` fields on the presentation for a header, footer, drawer, page, window or sticky. The bindings apply to the element container. For a drawer this is Quasar's scrolling content root inside the positioned drawer. For a page it is `.qe-page-content`, the grid cell that hosts page content.

- `class` accepts a string, a class-to-condition object, or an array of these values.
- `style` accepts a CSS declaration string, a property-to-value object, or an array of these values. Object keys can use camelCase, kebab-case or CSS custom property names. Property values can be strings, finite numbers, or arrays of fallback strings or numbers.
- Use JSON-serializable values in both bindings. Responsive profiles carry their own bindings. The active profile replaces the desktop presentation when present and falls back to desktop when absent. Saving and loading a layout preserves the bindings in every profile.
- The layout reserves inline properties for positioning, sizing, stacking, grid and flex placement, visibility, transforms, and related behavior. Those declarations are filtered from `presentation.style`, including shorthands and declarations marked `!important`. Set geometry using presentation fields such as `width`, `height`, `placement` and `alwaysOnTop`. Classes follow the normal CSS cascade, so keep geometry rules out of theme classes.

```js
presentation: {
  desktop: {
    width: 360,
    class: ['text-weight-medium', { 'review-window': true }],
    style: [
      'color: var(--app-foreground)',
      { '--qe-window-titlebar-background': 'var(--app-accent-surface)' }
    ]
  },
  'mobile-portrait': {
    type: 'bottom-sheet',
    class: 'review-window',
    style: { '--qe-window-titlebar-background': 'var(--app-mobile-surface)' }
  }
}
```

### Public CSS classes

| Surface | Classes |
| --- | --- |
| Layout | `qe-layout`, `qe-page-container`, `qe-page`, `qe-page-workspace`, `qe-page-content` |
| Marginals | `qe-header`, `qe-footer`, `qe-drawer` |
| Window | `qe-window`, `qe-window-body` |
| Window title | `qe-window-titlebar`, `qe-window-title-area`, `qe-window-title`, `qe-window-label`, `qe-window-icon` |
| Window controls | `qe-window-controls`, `qe-window-control`, `qe-window-control--minimize`, `qe-window-control--maximize` (also restores), `qe-window-control--close`, `qe-window-control-icon` |
| Window navigation | `qe-window-tabs`, `qe-window-tab`, `qe-window-panels`, `qe-window-panel` (also `qe-window-widget`) |
| Sticky | `qe-sticky` |
| Drag handles | `qe-window-draggable` (interactive title area), `qe-window-grip` (visual indicator), `qe-drag-handle` (sticky handle), `qe-dragging` (active handle) |
| Resize handles | `qe-resize-handle` and `qe-resize-{direction}`, where direction is `top`, `right`, `bottom`, `left`, `top-left`, `top-right`, `bottom-left` or `bottom-right` |
| Window dock | `qe-window-dock`, `qe-window-dock--vertical`, `qe-window-dock--hidden`, `qe-window-dock-button`, `qe-window-dock-label`, `qe-window-dock-empty` |

### CSS custom properties

Set custom properties globally on `:root`, on a layout ancestor for one layout, or on an element through its presentation. CSS inheritance carries the value to the relevant parts. Use `.body--dark` to define dark-mode overrides. Header, footer and drawer retain Quasar's defaults and can be styled through their presentation bindings or public classes. Quasar popup menus and tooltips can render outside the layout tree, so style those using Quasar's APIs or application-level CSS.

| Surface | Supported properties and defaults |
| --- | --- |
| Page content | `--qe-page-content-background` (transparent), `--qe-page-content-color` (inherited) |
| Window | `--qe-window-background` (white in light mode, Quasar `--q-dark` or `#1d1d1d` in dark mode), `--qe-window-color` (inherited), `--qe-window-border` (none), `--qe-window-radius` (0), `--qe-window-shadow` (none) |
| Pane, bottom sheet, side sheet | `--qe-pane-radius`, `--qe-pane-shadow`, `--qe-bottom-sheet-radius`, `--qe-bottom-sheet-shadow`, `--qe-side-sheet-radius`, `--qe-side-sheet-shadow`. Each falls back to its corresponding window property. |
| Title bar | `--qe-window-titlebar-background` (transparent), `--qe-window-titlebar-color` (inherited), `--qe-window-titlebar-border` (bottom edge, `1px solid rgba(127, 127, 127, 0.3)`), `--qe-window-title-font-size` (`0.875rem`), `--qe-window-title-font-weight` (500) |
| Window controls | `--qe-window-control-background` (transparent), `--qe-window-control-color` (inherited), `--qe-window-control-radius` (50%), `--qe-window-control-stroke-width` (1.5) |
| Sticky | `--qe-sticky-background` (transparent), `--qe-sticky-color` (inherited), `--qe-sticky-border` (none), `--qe-sticky-radius` (0), `--qe-sticky-shadow` (none) |
| Drag indicators | `--qe-drag-handle-background` (current color), `--qe-drag-handle-radius` (2px), `--qe-drag-handle-opacity` (0.3), `--qe-drag-handle-active-opacity` (0.7 on hover or while dragging) |
| Window dock | `--qe-window-dock-background` (transparent), `--qe-window-dock-color` (inherited), `--qe-window-dock-border` (none), `--qe-window-dock-radius` (0), `--qe-window-dock-shadow` (none), `--qe-window-dock-empty-font-size` (`0.75rem`) |
| Dock buttons | `--qe-window-dock-button-background`, `--qe-window-dock-button-color`, `--qe-window-dock-button-border`. Expanded buttons default to a transparent background, inherited text color and an outline. Collapsible actions default to the launcher colors, with the dock text color available as an override. |
| Collapsible dock trigger | `--qe-window-dock-trigger-background` (`#26394d`), `--qe-window-dock-trigger-color` (white), `--qe-window-dock-badge-background` (Quasar `--q-primary`), `--qe-window-dock-badge-color` (white) |

```css
:root {
  --qe-window-radius: 8px;
  --qe-window-titlebar-background: #eef4fa;
}

.body--dark {
  --qe-window-titlebar-background: #263648;
}

.review-window {
  --qe-window-border: 1px solid currentColor;
}
```

### Applying a theme from application code

Use `getTheme()` to apply a map of CSS custom properties to `document.body.style`, which is Quasar’s default scope for CSS variable overrides. Use nonempty CSS strings or finite numbers as values. Put Quasar names such as `--q-primary` in the same map as layout and application variables. Quasar continues to manage dark mode.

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

`getTheme()` returns the shared runtime without initialization. Its reactive, read-only `state` is the current map or `null` before applying a theme or after a reset. Each call to `apply()` replaces the current map. Properties omitted from the new map regain their previous inline values or inherit from CSS. `reset()` and `apply({})` both restore the original inline declarations and their priorities, and set `state` to `null`. Apply a nonempty theme after the browser creates `document.body`.

## Container breakpoints

`useBreakpoint(element, options?)` observes an element's content box with `ResizeObserver`. Pass a DOM element, a Vue template ref, or a getter. The returned object is reactive and read-only. Its `width` and `height` are in CSS pixels and start at zero until the element is measured.

| `name` | Minimum width |
| --- | ---: |
| `xs` | 0 |
| `sm` | 320 |
| `md` | 480 |
| `lg` | 768 |
| `xl` | 1024 |

The `xs`, `sm`, `md`, `lg`, and `xl` flags match the active name. `lt.sm` through `lt.xl` compare against the start of each range. `gt.xs` through `gt.lg` become true at the start of the next range.

Use `options.sizes` to override any of the `sm` through `xl` thresholds. Thresholds must be strictly increasing and `xs` starts at zero.

```vue
<script setup>
import { ref } from 'vue'
import { provideBreakpoint, useBreakpoint } from '@kalisio/quasar-layout'
import Widget from './Widget.vue'

const container = ref(null)
provideBreakpoint(useBreakpoint(container, { sizes: { sm: 280, md: 420 } }))
</script>

<template>
  <div ref="container">
    <Widget />
  </div>
</template>
```

In a descendant's setup, call `getBreakpoint()` to retrieve the nearest ancestor's breakpoint. It returns `undefined` when no ancestor provides one. The layout already provides breakpoints for page content, window content and widget panels. Hosted widgets can use `getBreakpoint()` directly and will update as their panel resizes or its window maximizes.

## Widget navigation

Windows with two or more widgets display a horizontal Activity Bar by default. A single widget displays directly. Configure `presentation.navigation` on a window or in an individual responsive presentation profile.

| Option | Default | Description |
| --- | --- | --- |
| `orientation` | `'horizontal'` | Use `'horizontal'`, `'vertical'`, or `'auto'`. Automatic tabs are horizontal at `xs` and `sm`, and vertical at `md` and above. |
| `props` | — | Quasar `QTabs` props, such as `dense`, `activeColor`, and `indicatorColor`. |

```js
presentation: {
  navigation: {
    orientation: 'auto',
    props: { dense: true, activeColor: 'primary' }
  }
}
```

Set a widget's `tab` object to pass Quasar `QTab` props. Vertical tabs use a compact, fixed-width Activity Bar. Each tab displays its icon or up to two initials from the widget label, using its ID when the label is missing or blank. The full widget label or ID is used for the tooltip and accessible name. Horizontal tabs display their configured labels and icons.

Automatic orientation uses the window content width before the navigation rail takes up space. The selected widget and its local state survive orientation changes.

## Window title-bar controls

| Presentation property | Default |
| --- | --- |
| `closable` | `true` for all windows |
| `minimizable` | `false` for all windows |
| `maximizable` | `true` for floating windows |

Set a property to `false` to hide its control. The maximize and restore buttons share the same setting. Each responsive presentation profile uses its own settings. For example, a floating window stays maximized when switching to a floating profile with `maximizable: false`, and `layout.restore(path)` can still restore it.

## Workspace stacking

Set `presentation.alwaysOnTop: true` on a window or sticky to keep it above normal workspace elements, including focused or maximized windows. The default is `false`. Focus brings an element to the front of its own level.

Set the property in a responsive presentation profile to change levels with the active profile. Switching levels preserves the window or sticky's logical focus order and does not change its visibility or interactions.

```js
{
  id: 'window-dock',
  component: 'QeWindowDock',
  presentation: {
    position: 'bottom',
    draggable: true,
    alwaysOnTop: true
  }
}
```

Both levels stay inside the workspace stacking context. Quasar drawers and overlays such as menus, dialogs, and tooltips retain their existing stacking behavior.

## Sticky drag handles

A sticky positions its hosted component in the workspace. Its default surface is transparent with no border, corner rounding, or shadow. Set the sticky CSS custom properties with the Theme runtime or locally through `presentation.style` to style the container.

Stickies default to `draggable: false`, `dragHandle: 'auto'`, and `alwaysOnTop: false`. Set `draggable: true` to enable the grip. Each responsive presentation can set its own handle mode.

| Mode | Visibility |
| --- | --- |
| `always` | Always visible. |
| `hover` | Appears after 600 ms of pointer hover. |
| `long-press` | Appears after 600 ms of holding a primary pointer on the sticky. |
| `auto` | Default. Uses hover for mouse and hovering pen input and long press for touch. |

```js
presentation: {
  position: 'bottom-right',
  offset: [16, 16],
  draggable: true
}
```

After a long press, release the pointer and start a new press on the grip to drag. The grip stays visible briefly after release and throughout the drag. The grip reserves the same space when hidden so the hosted component stays in place. Press Tab to focus and reveal the grip, then use the arrow keys to move the sticky in 10 px steps within the workspace.

## Window dock

`QeWindowDock` lists visible, minimized windows. Select a window in the dock to restore it.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `hideIfEmpty` | Boolean | `true` | Hides the dock when no windows are minimized. Set to `false` to show the “No minimized windows” message. |
| `mode` | String | `'collapsible'` | Shows a 48 px launcher with a rounded grid icon, a count badge, and a vertical popup list. Set `'expanded'` to display the adaptive dock directly. |
| `width` | Number or string | Natural sizing in collapsible mode, `240` in expanded mode | Caps the collapsible action strip or sets the nominal expanded button or column width. Numbers are CSS pixels. Strings accept browser-resolved widths such as `'15rem'`, `'30%'`, or `'clamp(180px, 30%, 300px)'`. |

In expanded mode, the dock uses a row when all buttons fit and switches to a column otherwise. Percentage widths resolve against the workspace content width, or the screen width outside a workspace. Buttons align icons and labels to the left and fill the column in vertical mode. Hover over a truncated label to read its full text.

Collapsible mode uses Quasar's `QFab` and `QFabAction`. Click the trigger or activate it with Enter or Space, then use Tab to reach the actions. The list opens above or below the trigger on the side with more room and scrolls within the workspace content area. It uses Quasar's action animations and honors reduced-motion preferences. Selecting a window restores it and closes the list. Escape closes the list and returns focus to the trigger. Clicking outside also closes it. The actions share the sticky's stacking level, the trigger stays in place, and the open state stays local to the dock.

Each action sizes to its label. The dock aligns the actions to the trigger edge that gives them more horizontal room and recalculates the available width after resizing or moving. Labels stay on one line and truncate only when they exceed the available width or an explicit cap. Tooltips show the full label.

When a sticky hosts the dock directly, the empty dock hides the whole sticky, including its drag handle. Its position and stacking level are preserved when it reappears. Pass `hideIfEmpty` in the sticky's component props to opt out.

```js
{
  id: 'window-dock',
  component: 'QeWindowDock',
  props: { hideIfEmpty: false, width: 'clamp(180px, 30%, 300px)' }
}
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
const layout = setupLayout({
  persistence: {
    load: () => preferences.read('workspace-layout'),
    save: configuration => preferences.write('workspace-layout', configuration)
  }
})
```

`save()` passes a detached JSON-compatible configuration to the persistence implementation. It includes visibility, window state, selected widgets, focus order, responsive presentations and requested geometry. Use registered component names and JSON-compatible props for layouts you intend to persist. Widget-local state is outside the saved layout.

`load()` returns `true` when it applies a configuration and `false` when persistence is disabled or storage returns `null` or `undefined`. Invalid data and storage failures reject the operation and leave the current layout intact. The default implementation accesses localStorage only on explicit save or load, and those calls reject if localStorage is unavailable. Restored geometry is constrained by the current workspace and applies in the profile where it was requested.

Calling `configure()` changes the live layout. A saved copy changes only when you call `save()`.

