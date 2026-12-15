---
title: Styling layout elements
---

# Styling layout elements

Import Quasar CSS and `@kalisio/quasar-layout/style.css` before your application styles. The same import works with workspace-linked source and published packages. With the `development` export condition, the stylesheet loads the shared layout and theme rules and Vue loads scoped styles from the source components. The published stylesheet bundles all three.

Set optional `class` and `style` fields on the [presentation](./configuration.md#presentation) for a header, footer, drawer, page, window, sticky or FAB. The bindings apply to the element container. For a drawer this is Quasar's scrolling content root inside the positioned drawer. For a page it is `.qe-page-content`, the grid cell that hosts page content.

- `class` accepts a string, a class-to-condition object, or an array of these values.
- `style` accepts a CSS declaration string, a property-to-value object, or an array of these values. Object keys can use camelCase, kebab-case or CSS custom property names. Property values can be strings, finite numbers, or arrays of fallback strings or numbers.
- Both bindings accept nested arrays, with `null` and `false` as empty entries. Class conditions accept nested JSON values. A style property can also be `null`. Configuration rejects cycles before copying the layout. Responsive profiles carry their own bindings. The active profile replaces the desktop presentation when present and falls back to desktop when absent. Saving and loading a layout preserves the bindings in every profile.
- The layout reserves inline properties for positioning, sizing, stacking, grid and flex placement, visibility, transforms, and related behavior. Those declarations are filtered from `presentation.style`, including shorthands and declarations marked `!important`. The filter also reserves custom properties starting with `--q-drawer-` and the exact name `--qe-window-dock-width` on all elements. Set geometry using presentation fields such as `width`, `height`, `placement` and `alwaysOnTop`. Classes follow the normal CSS cascade, so keep geometry rules out of theme classes.

```js
const presentation = {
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

## Public CSS classes

| Surface | Classes |
| --- | --- |
| Layout | `qe-layout`, `qe-page-container`, `qe-page`, `qe-page-workspace`, `qe-page-content` |
| Marginals | `qe-header`, `qe-footer`, `qe-drawer` |
| Window | `qe-window`, `qe-window--floating`, `qe-window--pane`, `qe-window--bottom-sheet`, `qe-window--side-sheet`, `qe-window-body` |
| Window title | `qe-window-titlebar`, `qe-window-title-area`, `qe-window-title`, `qe-window-label`, `qe-window-icon` |
| Window controls | `qe-window-controls`, `qe-window-control`, `qe-window-control--minimize`, `qe-window-control--maximize` (also restores), `qe-window-control--close`, `qe-window-control-icon` |
| Window navigation | `qe-window-tabs`, `qe-window-tab`, `qe-window-panels`, `qe-window-panel` (also `qe-window-widget`) |
| Sticky | `qe-sticky` |
| FAB | `qe-fab`, with `qe-sticky` and `qe-sticky--unclipped` on the same element. FABs use the sticky custom properties. |
| Drag handles | `qe-window-draggable` (interactive title area), `qe-window-grip` (visual indicator), `qe-drag-handle` (sticky handle), `qe-dragging` (active handle) |
| Resize handles | `qe-resize-handle` and `qe-resize-{direction}`, where direction is `top`, `right`, `bottom`, `left`, `top-left`, `top-right`, `bottom-left` or `bottom-right` |
| Window dock | `qe-window-dock`, `qe-window-dock--collapsible`, `qe-window-dock-fab`, `qe-window-dock-badge`, `qe-window-dock-action`, `qe-window-dock--vertical`, `qe-window-dock--hidden`, `qe-window-dock-button`, `qe-window-dock-label`, `qe-window-dock-empty` |

## CSS custom properties

Set custom properties globally on `:root`, on a layout ancestor for one layout, or on an element through its presentation. CSS inheritance carries the value to the relevant parts. Use `.body--dark` to define dark-mode overrides. Header, footer and drawer retain Quasar's defaults and can be styled through their presentation bindings or public classes. Quasar popup menus and tooltips can render outside the layout tree, so style those using Quasar's APIs or application-level CSS.

Use [getTheme](./runtime/theme.md) to set variables at runtime. For dock buttons, paired defaults list expanded mode first and collapsible mode second.

| Name | Default | Description |
| --- | --- | --- |
| `--qe-window-background` | `white (dark mode uses var(--q-dark, #1d1d1d))` | Window background. |
| `--qe-window-color` | `inherit` | Window color. |
| `--qe-window-border-color` | `rgba(127, 127, 127, 0.3)` | Color of the 1 px window border. Use `transparent` to hide it, the border keeps its width so the window geometry does not change. |
| `--qe-window-radius` | `0` | Window radius. |
| `--qe-window-shadow` | `0 2px 8px rgba(0, 0, 0, 0.15)` | Floating window shadow. Panes and sheets fall back to no shadow. |
| `--qe-pane-radius` | `var(--qe-window-radius, 0)` | Pane radius. |
| `--qe-pane-shadow` | `var(--qe-window-shadow, none)` | Pane shadow. |
| `--qe-bottom-sheet-radius` | `var(--qe-window-radius, 0)` | Bottom sheet radius. |
| `--qe-bottom-sheet-shadow` | `var(--qe-window-shadow, none)` | Bottom sheet shadow. |
| `--qe-side-sheet-radius` | `var(--qe-window-radius, 0)` | Side sheet radius. |
| `--qe-side-sheet-shadow` | `var(--qe-window-shadow, none)` | Side sheet shadow. |
| `--qe-page-content-background` | `transparent` | Page content background. |
| `--qe-page-content-color` | `inherit` | Page content color. |
| `--qe-sticky-background` | `transparent` | Sticky background. |
| `--qe-sticky-color` | `inherit` | Sticky color. |
| `--qe-sticky-border` | `none` | Sticky border. |
| `--qe-sticky-radius` | `0` | Sticky radius. |
| `--qe-sticky-shadow` | `none` | Sticky shadow. |
| `--qe-window-titlebar-background` | `rgba(127, 127, 127, 0.1)` | Window title bar background. |
| `--qe-window-titlebar-color` | `inherit` | Window title bar color. |
| `--qe-window-titlebar-border` | `1px solid rgba(127, 127, 127, 0.3)` | Bottom border of the window title bar. |
| `--qe-window-title-font-size` | `0.875rem` | Window title font size. |
| `--qe-window-title-font-weight` | `500` | Window title font weight. |
| `--qe-window-control-background` | `transparent` | Window control background. |
| `--qe-window-control-color` | `inherit` | Window control color. |
| `--qe-window-control-radius` | `50%` | Window control radius. |
| `--qe-window-control-stroke-width` | `1.5` | Window control stroke width. |
| `--qe-drag-handle-background` | `currentColor` | Drag handle background. |
| `--qe-drag-handle-radius` | `2px` | Drag handle radius. |
| `--qe-drag-handle-opacity` | `0.3` | Drag handle opacity. |
| `--qe-drag-handle-active-opacity` | `0.7` | Grip opacity on hover or during dragging. |
| `--qe-window-dock-color` | `inherit` | Window dock color. |
| `--qe-window-dock-background` | `transparent` | Window dock background. |
| `--qe-window-dock-border` | `none` | Window dock border. |
| `--qe-window-dock-radius` | `0` | Window dock radius. |
| `--qe-window-dock-shadow` | `none` | Window dock shadow. |
| `--qe-window-dock-button-color` | `inherit / dock color or trigger color` | Window dock button color. |
| `--qe-window-dock-button-background` | `transparent / trigger background` | Window dock button background. |
| `--qe-window-dock-button-border` | `1px solid currentColor / none` | Window dock button border. |
| `--qe-window-dock-empty-font-size` | `0.75rem` | Window dock empty font size. |
| `--qe-window-dock-trigger-background` | `#26394d` | Window dock trigger background. |
| `--qe-window-dock-trigger-color` | `white` | Window dock trigger color. |
| `--qe-window-dock-badge-background` | `var(--q-primary)` | Window dock badge background. |
| `--qe-window-dock-badge-color` | `white` | Window dock badge color. |

```css
:root {
  --qe-window-radius: 8px;
  --qe-window-titlebar-background: #eef4fa;
}

.body--dark {
  --qe-window-titlebar-background: #263648;
}

.review-window {
  --qe-window-border-color: currentColor;
}
```
