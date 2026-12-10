function counter (id, label, description) {
  return { id, label, component: 'CounterWidget', props: { label, description } }
}

export const initialLayout = {
  view: 'hHh LpR fFf',
  header: { component: 'DesignerToolbar' },
  footer: { component: 'ScreenStatus' },
  drawers: {
    left: {
      component: 'DrawerControls',
      visible: false,
      presentation: {
        desktop: { behavior: 'desktop', width: 256, bordered: true },
        'mobile-portrait': { behavior: 'mobile', width: 232, bordered: true },
        'mobile-landscape': { behavior: 'mobile', width: 288, bordered: true }
      }
    },
    right: {
      component: 'StateInspector',
      visible: false,
      presentation: {
        desktop: { behavior: 'desktop', width: 320, bordered: true },
        'mobile-portrait': { behavior: 'mobile', width: 280, bordered: true },
        'mobile-landscape': { behavior: 'mobile', width: 360, bordered: true }
      }
    }
  },
  page: {
    windows: [
      {
        id: 'toolbox',
        widgets: [counter('tools', 'Toolbox', 'This counter lives in a pane. Use Elements to hide and reopen it.')],
        presentation: {
          desktop: { type: 'pane', placement: 'left', width: 208 },
          'mobile-portrait': { type: 'pane', placement: 'top', height: 152 },
          'mobile-landscape': { type: 'pane', placement: 'left', width: 172 }
        }
      },
      {
        id: 'notes',
        widgets: [counter('notes', 'Notes', 'On desktop, drag the grip to move this window or drag an edge to resize it.')],
        presentation: {
          desktop: { type: 'floating', placement: 'left', width: '59%', height: 252, draggable: true, resizable: true, minWidth: 200, minHeight: 160 },
          'mobile-portrait': { type: 'side-sheet', placement: 'right', width: '58%' },
          'mobile-landscape': { type: 'side-sheet', placement: 'right', width: '45%' }
        }
      },
      {
        id: 'activity',
        widgets: [
          counter('first', 'First', 'Switch to the Second tab and back to see this count preserved.'),
          counter('second', 'Second', 'This tab has its own counter.')
        ],
        presentation: {
          desktop: { type: 'floating', placement: 'right', width: '51%', height: 310, draggable: true, resizable: true, minWidth: 220, minHeight: 180 },
          'mobile-portrait': { type: 'bottom-sheet', height: '55%' },
          'mobile-landscape': { type: 'bottom-sheet', height: '58%' }
        }
      }
    ],
    stickies: [
      {
        id: 'drag-note',
        component: 'StickyNote',
        props: { label: 'Drag this sticky' },
        presentation: { position: 'bottom-right', offset: [12, 12], draggable: true }
      },
      {
        id: 'pin',
        component: 'StickyNote',
        props: { label: 'Bottom left' },
        presentation: { position: 'bottom-left', offset: [12, 12] }
      },
      {
        id: 'marker',
        component: 'StickyNote',
        props: { label: 'Workspace marker' },
        presentation: {
          desktop: { position: 'top', offset: [0, 330] },
          'mobile-portrait': { position: 'top-left', offset: [12, 8] },
          'mobile-landscape': { position: 'top-left', offset: [12, 8] }
        }
      }
    ]
  }
}
