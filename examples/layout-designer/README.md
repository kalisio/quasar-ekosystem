# layout-designer

## Running the example

```shell
pnpm dev
```

## Themes

Open **Elements** and select **Ocean** or **Orchard** under **Theme**. The presets change Quasar’s accent colors and the layout window title bars and corner radii. Select **Default** to restore the original appearance.

## Window dock

- Minimize Release assets and Production deployments to put both windows in the dock. The Release assets pane releases its workspace space until restored.
- Minimize Release handoff as well, then resize the viewport to see the dock switch automatically between a row and a column. The example uses `clamp(180px, 30%, 300px)` for the nominal width.
- Drag the grip above the dock to move it. Select either window in the dock to restore it individually.
- On desktop, maximize Release handoff while another window is in the dock. The dock stays accessible above the maximized window. Minimize Release handoff, then restore it from the dock. It opens maximized. Use its title-bar restore button to return to its previous size.
- Close a window with × to hide it. Reopen it from Elements. Minimized windows can also be reopened directly from the dock.

## Container breakpoints

The counters show the active breakpoint and their panel's content dimensions. Resize or maximize Release handoff or Production deployments on desktop to see the values change without resizing the browser.

## Widget navigation

- Release assets shows icons or initials in its vertical tabs on desktop and in landscape, and full labels in the mobile portrait profile.
- Production deployments switches between horizontal and vertical tabs as you resize the window through 480 px of content width. Increment a counter to verify that switching orientation preserves it.
- Release handoff uses a dropdown in its title bar to switch widgets.

Shrink Production deployments to inspect scrolling and truncated tab labels. Shrink or minimize Release handoff to see the long title truncate in its title bar or dock button. Hover a label to read the full text.

## Saving a layout

The designer automatically remembers the current layout and restores it when the page loads. **Save layout** keeps a separate snapshot, and **Restore layout** makes that snapshot current again. **Reset layout** returns the current layout to its defaults and preserves the saved snapshot.

## License

Licensed under the [MIT license](LICENSE).

Copyright (c) 2026-present [KALISIO](https://github.com/kalisio)

[<img src="https://kalisio.github.io/kalisioscope/kalisio/kalisio-logo-light.svg" alt="KALISIO" height="96">](https://github.com/kalisio)
