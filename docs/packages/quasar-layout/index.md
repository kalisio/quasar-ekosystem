---
title: quasar-layout
description: An extended Quasar layout for Kalisio applications
---

# quasar-layout

_An extended Quasar layout for Kalisio applications_

## Overview

[QeLayout](./components/QeLayout.md) renders a Quasar layout from a [configuration](./configuration.md). Register Vue components by name for the page, header, footer and drawers. Windows group widgets in a [horizontal bar or vertical rail](./configuration.md#widget-navigation). Stickies keep tools within reach as the page scrolls. [FABs](./configuration.md#fab-presentation) host floating action buttons, such as [QeWindowDock](./components/QeWindowDock.md), whose actions can open past their frame.

The [layout runtime](./runtime/layout.md) manages visibility, focus, widget selection and optional persistence. Use [screen settings](./runtime/screen.md) to switch presentations with the viewport and [container breakpoints](./composables/use-breakpoint.md) to adapt each widget to its available space.

Apply [presentation styles](./styling.md) to individual elements or [change the theme](./runtime/theme.md) across the application.

### Viewport and container sizing

The [screen profile](./runtime/screen.md) selects the presentation for the device and viewport orientation. A desktop keeps the desktop profile even in a narrow window. Use [breakpoint injection](./runtime/breakpoint.md) inside a widget to respond to its own container, including when a window resizes without changing the viewport.

### Workspace stacking

Set `presentation.alwaysOnTop: true` on a window, sticky or FAB to keep it above normal workspace elements, including focused or maximized windows. The default is `false`. Focus brings an element to the front of its own level. Pressing a pointer on an element or moving the keyboard focus into it focuses it.

The active window is the displayed window focused last. Its border takes the focus color, see [styling](./styling.md#css-custom-properties). Focusing a sticky or a FAB, for instance to open the actions of a FAB above the windows, keeps the active window. When the active window is hidden or minimized, the displayed window focused just before becomes active.

Set the property in a responsive presentation profile to change levels with the active profile. Switching levels preserves the element's logical focus order and does not change its visibility or interactions.

Both levels stay inside the workspace stacking context. Quasar drawers and overlays such as menus, dialogs, and tooltips retain their existing stacking behavior.

### Layout persistence

`setupLayout()` defaults to the browser's localStorage with the key `qe-layout`. Call `load()` to restore a saved layout.

The layout saves itself after the changes made through its runtime: showing, hiding, focusing, minimizing, maximizing or restoring an element, selecting a widget, configuring the layout, and moving or resizing a window, a sticky or a FAB. It saves once these changes pause for 300 ms, so a burst of changes is saved once, and a move or a resize is saved when the gesture ends. A pending change is saved right away when the page is hidden or unloaded. Setting up or loading the layout, and the reset of a requested geometry by a profile change, are not saved. Set `autoSave: false` in the `setupLayout()` configuration to save only by calling `save()`. A failed automatic save is logged and does not stop the following ones.

Set `persistence` to a string to choose a different key or to `false` to disable persistence. A custom implementation can use synchronous or asynchronous methods.

`save()` passes a detached JSON-compatible configuration to the persistence implementation. It includes visibility, window state, selected widgets, focus order, responsive presentations and requested geometry. Use registered component names and JSON-compatible props for layouts you intend to persist. Widget-local state is outside the saved layout.

`load()` returns `true` when it applies a configuration and `false` when persistence is disabled or storage returns `null` or `undefined`. Invalid data and storage failures reject the operation and leave the current layout intact. The default implementation accesses localStorage only when saving or loading, and those calls reject if localStorage is unavailable. Restored geometry is constrained by the current workspace and applies in the profile where it was requested.

Calling `configure()` changes the live layout, which the layout then saves like any other change unless `autoSave` is `false`.

## Installation

Use Node.js 24 or later. The package declares `vue`, `quasar`, `vue-i18n`, `@kalisio/common-core`, `@kalisio/quasar-core` and the `ajv`, `ajv-formats`, `ajv-i18n` and `ajv-keywords` packages used by its configuration validation as peer dependencies.

::: code-group

```bash [pnpm]
pnpm add @kalisio/quasar-layout vue-i18n ajv ajv-formats ajv-i18n ajv-keywords
```

```bash [npm]
npm install @kalisio/quasar-layout vue-i18n ajv ajv-formats ajv-i18n ajv-keywords
```

```bash [yarn]
yarn add @kalisio/quasar-layout vue-i18n ajv ajv-formats ajv-i18n ajv-keywords
```

:::

## Usage

Create an element with `id="app"` in your HTML. Install Vue I18n in composition mode, register the page and wait for [setupLayout](./runtime/layout.md#setuplayout) once before mounting.

```js
import { createApp, h } from 'vue'
import { Quasar } from 'quasar'
import { createI18n } from 'vue-i18n'
import { QeLayout, setupLayout } from '@kalisio/quasar-layout'
import 'quasar/dist/quasar.css'
import '@kalisio/quasar-layout/style.css'

const app = createApp(QeLayout)
app.use(Quasar)
app.use(createI18n({ legacy: false, locale: 'en' }))
app.component('WorkspacePage', { render: () => h('main', 'My workspace') })
await setupLayout({ page: { component: 'WorkspacePage' } })
app.mount('#app')
```

To add a floating window, run this code after initialization. `configure` replaces the configuration, so include the page again.

```js
import { getLayout } from '@kalisio/quasar-layout'

const layout = getLayout()
await layout.configure({
  page: {
    component: 'WorkspacePage',
    windows: [{
      id: 'notes',
      label: 'Notes',
      presentation: { draggable: true, resizable: true },
      widgets: [{ id: 'editor', component: 'textarea', props: { placeholder: 'Write a note' } }]
    }]
  }
})
layout.focus('page.windows.notes')
```

For a larger example, see [Layout Designer](https://github.com/kalisio/quasar-ekosystem/tree/master/examples/layout-designer).

### Keeping a dock above windows

Import `QeWindowDock` from `@kalisio/quasar-layout`, register it with `app.component('QeWindowDock', QeWindowDock)` and include this descriptor in `page.fabs` when configuring the layout.

```js
const fab = {
  id: 'window-dock',
  component: 'QeWindowDock',
  presentation: {
    position: 'bottom',
    draggable: true,
    alwaysOnTop: true
  }
}
```

### Translating labels

The components translate their tooltips, accessible names and messages with the global Vue I18n instance of the application. Provide these keys in its locale messages. Their default messages are in English. `{label}` is the title of the window and `{count}` the number of minimized windows.

| Key | Default message |
| --- | --- |
| `QeWindow.minimize` | Minimize |
| `QeWindow.maximize` | Maximize |
| `QeWindow.restore` | Restore |
| `QeWindow.minimizeWindow` | Minimize {label} |
| `QeWindow.maximizeWindow` | Maximize {label} |
| `QeWindow.restoreWindow` | Restore {label} |
| `QeWindow.closeWindow` | Close {label} |
| `QeWindow.resizeWindow` | Resize {label} |
| `QeWindowDock.minimizedWindows` | Minimized windows |
| `QeWindowDock.minimizedWindowCount` | Minimized windows ({count}) |
| `QeWindowDock.restoreWindow` | Restore {label} |
| `QeWindowDock.empty` | No minimized windows |
| `QeSticky.move` | Move sticky |

```js
import { createI18n } from 'vue-i18n'

const i18n = createI18n({
  legacy: false,
  locale: 'fr',
  messages: {
    fr: {
      QeWindow: { closeWindow: 'Fermer {label}' },
      QeWindowDock: { minimizedWindowCount: 'Fenêtres réduites ({count})' }
    }
  }
})
app.use(i18n)
```

### Saving and restoring a layout

Choose one initialization example per application. The first uses local storage and the second supplies an in-memory provider.

```js
import { setupLayout } from '@kalisio/quasar-layout'

const layout = await setupLayout()
await layout.save()
const restored = await layout.load()
```

```js
import { setupLayout } from '@kalisio/quasar-layout'

const preferences = new Map()
const layout = await setupLayout({
  persistence: {
    load: () => preferences.get('workspace-layout'),
    save: configuration => preferences.set('workspace-layout', configuration)
  }
})
```
