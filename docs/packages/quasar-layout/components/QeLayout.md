---
title: QeLayout
---

# QeLayout

Renders [QLayout](https://quasar.dev/layout/layout/) from the shared [layout runtime](../runtime/layout.md). Initialize it before mounting. Supply content through the [configuration](../runtime/configuration.md). Drawer visibility changes update the runtime. Hiding the page removes its hosted component while windows and stickies remain available.

The workspace reserves space for panes. Floating windows, sheets and stickies use the remaining content area. Page content and widget panels provide [container breakpoints](../composables/use-breakpoint.md) to descendants.

## CSS variables

See the [workspace defaults](../styles/styling.md#css-custom-properties).

## Examples

```js
import { createApp, h } from 'vue'
import { Quasar } from 'quasar'
import { QeLayout, setupLayout } from '@kalisio/quasar-layout'
import 'quasar/dist/quasar.css'
import '@kalisio/quasar-layout/style.css'

const app = createApp(QeLayout)
app.use(Quasar)
app.component('WorkspacePage', { render: () => h('main', 'My workspace') })
setupLayout({ page: { component: 'WorkspacePage', presentation: { padding: true } } })
app.mount('#app')
```
