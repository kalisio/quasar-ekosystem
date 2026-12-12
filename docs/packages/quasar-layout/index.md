---
title: quasar-layout
description: An extended Quasar layout for Kalisio applications
---

# quasar-layout

_An extended Quasar layout for Kalisio applications_

## Overview

[QeLayout](./components/QeLayout.md) renders a Quasar layout from a [configuration](./runtime/configuration.md). Register Vue components by name for the page, header, footer and drawers. Windows group widgets in a [horizontal bar or vertical rail](./runtime/configuration.md#widget-navigation). Stickies keep tools such as [QeWindowDock](./components/QeWindowDock.md) within reach as the page scrolls.

The [layout runtime](./runtime/layout.md) manages visibility, focus, widget selection and optional persistence. Use [screen settings](./runtime/screen.md) to switch presentations with the viewport and [container breakpoints](./composables/use-breakpoint.md) to adapt each widget to its available space.

Apply [presentation styles](./styles/styling.md) to individual elements or [change the theme](./runtime/theme.md) across the application.

## Installation

Use Node.js 24 or later. The package declares `vue`, `quasar`, `vue-i18n` and `@kalisio/common-core` as peer dependencies.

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

## Usage

Create an element with `id="app"` in your HTML. Register the page and call [setupLayout](./runtime/layout.md#setuplayout) once before mounting.

```js
import { createApp, h } from 'vue'
import { Quasar } from 'quasar'
import { QeLayout, setupLayout } from '@kalisio/quasar-layout'
import 'quasar/dist/quasar.css'
import '@kalisio/quasar-layout/style.css'

const app = createApp(QeLayout)
app.use(Quasar)
app.component('WorkspacePage', { render: () => h('main', 'My workspace') })
setupLayout({ page: { component: 'WorkspacePage' } })
app.mount('#app')
```

To add a floating window, run this code after initialization. `configure` replaces the configuration, so include the page again.

```js
import { getLayout } from '@kalisio/quasar-layout'

const layout = getLayout()
layout.configure({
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
