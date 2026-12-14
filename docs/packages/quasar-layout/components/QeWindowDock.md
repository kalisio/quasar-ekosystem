---
title: QeWindowDock
---

# QeWindowDock

`QeWindowDock` lists visible, minimized windows. Select a window in the dock to restore it. Initialize [the layout](../runtime/layout.md) before mounting the dock. Register it by name when a [sticky](../configuration.md#sticky-presentation) hosts it.

In expanded mode, the dock uses a row when all buttons fit and switches to a column otherwise. Percentage widths resolve against the workspace content width, or the screen width outside a workspace. Buttons align icons and labels to the left and fill the column in vertical mode. Hover over a truncated label to read its full text.

Collapsible mode uses Quasar's [QFab and QFabAction](https://quasar.dev/vue-components/floating-action-button/). Click the trigger or activate it with Enter or Space, then use Tab to reach the actions. The list opens above or below the trigger on the side with more room and scrolls within the workspace content area. It uses Quasar's action animations and honors reduced-motion preferences. Selecting a window restores it and closes the list. Escape closes the list and returns focus to the trigger. Clicking outside also closes it. The actions share the sticky's stacking level, the trigger stays in place, and the open state stays local to the dock.

Each action sizes to its label. The dock aligns the actions to the trigger edge that gives them more horizontal room and recalculates the available width after resizing or moving. Labels stay on one line and truncate only when they exceed the available width or an explicit cap. Tooltips show the full label.

When a sticky hosts the dock directly, the empty dock hides the whole sticky, including its drag handle. Its position and stacking level are preserved when it reappears. Pass `hideIfEmpty: false` in the sticky's component props to opt out.

## Props

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `hideIfEmpty` | `Boolean` | No | `true` | Hides the dock when no windows are minimized. Set to `false` to show the “No minimized windows” message. |
| `mode` | `String` | No | `'collapsible'` | Shows a 48 px launcher with a rounded grid icon, a count badge, and a vertical popup list. Set `'expanded'` to display the adaptive dock directly. |
| `width` | `Number or string` | No | Natural sizing in collapsible mode, `240` in expanded mode | Caps the collapsible action strip or sets the nominal expanded button or column width. Use positive finite numbers in CSS pixels or nonempty CSS strings. Strings accept browser-resolved widths such as `'15rem'`, `'30%'`, or `'clamp(180px, 30%, 300px)'`. |

## CSS variables

See the [dock and button defaults](../styling.md#css-custom-properties).

## Examples

```js
import { createApp } from 'vue'
import { Quasar } from 'quasar'
import { QeLayout, QeWindowDock, setupLayout } from '@kalisio/quasar-layout'
import 'quasar/dist/quasar.css'
import '@kalisio/quasar-layout/style.css'

const app = createApp(QeLayout).use(Quasar)
app.component('QeWindowDock', QeWindowDock)
setupLayout({
  page: {
    windows: [{
      id: 'notes',
      minimized: true,
      presentation: { minimizable: true },
      widgets: [{ id: 'editor', component: 'textarea' }]
    }],
    stickies: [{
      id: 'dock',
      component: 'QeWindowDock',
      props: { hideIfEmpty: false, width: 'clamp(180px, 30%, 300px)' },
      presentation: { position: 'bottom', alwaysOnTop: true }
    }]
  }
})
app.mount('#app')
```
