# layout-designer

## Running the example

```shell
pnpm dev
```

## Themes

Open **Elements** and select **Ocean** or **Orchard** under **Theme**. The presets share Quasar’s primary color across the layout chrome, FABs and dock, and use the presentation-specific tokens to distinguish floating windows, panes and sheets. The toolbar’s **Dark** and **Light** controls work independently of the preset. Select **Default** to reset the theme and restore native Quasar and layout styling.

## Window dock

- Minimize Release assets and Production deployments to put both windows in the dock. The Release assets pane releases its workspace space until restored.
- Click the four-square launcher to open the Quasar FAB actions for minimized windows. Each action sizes to its label. Resize the viewport or move the dock to see the actions align toward the side with more room and truncate long labels as needed.
- Drag the grip above the dock to move it. Selecting a window restores it and closes the list.
- On desktop, maximize Release handoff while another window is in the dock. The dock stays accessible above the maximized window. Minimize Release handoff, then restore it from the dock. It opens maximized. Use its title-bar restore button to return to its previous size.
- Close a window with × to hide it. Reopen it from Elements.

## Quick actions

The lightning button in the bottom-right corner opens a Quasar FAB menu with actions for dark mode and the workspace elements drawer. The FAB, window dock, and draggable note use the default adaptive grip. Hover or hold with a touch pointer to reveal it. After a touch hold, release and drag from the grip. You can also focus the grip with Tab and move the sticky with the arrow keys.

The designer adds Quick Actions when it loads a layout saved before the FAB was introduced.

## Container breakpoints

The counters show the active breakpoint and their panel's content dimensions. Resize or maximize Release handoff or Production deployments on desktop to see the values change without resizing the browser.

## Widget navigation

- Release assets shows icons or initials in its vertical tabs on desktop and in landscape, and full labels in the mobile portrait profile.
- Production deployments switches between horizontal and vertical tabs as you resize the window through 480 px of content width. Increment a counter to verify that switching orientation preserves it.
- Release handoff uses automatic orientation on desktop and a compact vertical Activity Bar on mobile.

Shrink Production deployments to inspect scrolling and truncated tab labels. Shrink or minimize Release handoff to see the long title truncate in its title bar or dock button. Hover a label to read the full text.

## Saving a layout

The designer automatically remembers the current layout and restores it when the page loads. **Save layout** keeps a separate snapshot, and **Restore layout** makes that snapshot current again. **Reset layout** returns the current layout to its defaults and preserves the saved snapshot.

## License

Licensed under the [MIT license](LICENSE).

Copyright (c) 2026-present [KALISIO](https://github.com/kalisio)

[<img src="https://kalisio.github.io/kalisioscope/kalisio/kalisio-logo-light.svg" alt="KALISIO" height="96">](https://github.com/kalisio)
