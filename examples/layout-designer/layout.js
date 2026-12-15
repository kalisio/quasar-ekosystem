function counter (id, label, description, icon) {
  return { id, label, icon, component: 'CounterWidget', props: { label, description } }
}

const gridIcon = 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'
const notesIcon = 'M4 3h16v18H4z M7 7v2h10V7z M7 11v2h10v-2z M7 15v2h7v-2z'
const chartIcon = 'M3 19h18v2H3z M5 10h3v7H5z M10 3h3v14h-3z M15 7h3v10h-3z'
const checklistIcon = 'M3 4h3v3H3z M8 4h13v3H8z M3 10h3v3H3z M8 10h13v3H8z M3 16h3v3H3z M8 16h13v3H8z'
const clockIcon = 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M11 6h2v5h5v2h-7z'

const toolboxWidgets = [
  counter('tools', 'Asset catalog', 'Count assets reviewed for this release.', gridIcon),
  counter('favorites', 'Frequently used assets and saved references for the release team', 'Count references added to the release checklist.')
]

export const initialLayout = {
  designerVersion: 4,
  view: 'hHh LpR fFf',
  header: { component: 'Header' },
  footer: { component: 'Footer' },
  drawers: {
    left: {
      component: 'LeftDrawer',
      visible: false,
      presentation: {
        desktop: { behavior: 'desktop', width: 256, bordered: true },
        'mobile-portrait': { behavior: 'mobile', width: 232, bordered: true },
        'mobile-landscape': { behavior: 'mobile', width: 288, bordered: true }
      }
    },
    right: {
      component: 'RightDrawer',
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
        label: 'Release assets',
        icon: gridIcon,
        widgets: toolboxWidgets,
        presentation: {
          desktop: { type: 'pane', width: 208, minimizable: true, navigation: { orientation: 'vertical', props: { dense: true } } },
          'mobile-portrait': { type: 'pane', placement: 'top', height: 152, minimizable: true, navigation: { props: { dense: true } } },
          'mobile-landscape': { type: 'pane', width: 172, minimizable: true, navigation: { orientation: 'vertical', props: { dense: true } } }
        }
      },
      {
        id: 'notes',
        label: 'Release handoff: outstanding decisions, approval owners and partner commitments',
        icon: notesIcon,
        widgets: [
          counter('notes', 'Meeting notes', 'Count meetings summarized for the release team.', notesIcon),
          counter('scratch', 'Unresolved handoff questions and decisions awaiting approval from partner teams', 'Count open questions the team has reviewed.', checklistIcon)
        ],
        presentation: {
          desktop: { placement: 'left', width: '59%', height: 252, draggable: true, resizable: true, minimizable: true, minWidth: 200, minHeight: 160, navigation: { orientation: 'auto', props: { dense: true } } },
          'mobile-portrait': { type: 'side-sheet', width: '58%', resizable: true, minimizable: true, navigation: { orientation: 'vertical', props: { dense: true } } },
          'mobile-landscape': { type: 'side-sheet', width: '45%', resizable: true, minimizable: true, navigation: { orientation: 'vertical', props: { dense: true } } }
        }
      },
      {
        id: 'activity',
        label: 'Production deployments and release readiness',
        icon: chartIcon,
        widgets: [
          counter('first', 'Overview', 'Count milestones reviewed today.', chartIcon),
          counter('second', 'Release checklist and outstanding cross-team dependencies', 'Count release dependencies the team has reviewed.'),
          counter('history', 'Deployment history for production and staging environments', 'Count deployment records investigated.', clockIcon)
        ],
        presentation: {
          desktop: { width: '51%', height: 310, draggable: true, resizable: true, minimizable: true, minWidth: 220, minHeight: 180, navigation: { orientation: 'auto', props: { dense: true } } },
          'mobile-portrait': { type: 'bottom-sheet', height: '55%', resizable: true, minimizable: true, navigation: { orientation: 'auto', props: { dense: true } } },
          'mobile-landscape': { type: 'bottom-sheet', height: '58%', resizable: true, minimizable: true, navigation: { orientation: 'auto', props: { dense: true } } }
        }
      }
    ],
    stickies: [
      {
        id: 'drag-note',
        component: 'StickyNote',
        props: { label: 'Drag this sticky' },
        presentation: { offset: [88, 12], draggable: true }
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
    ],
    fabs: [
      {
        id: 'window-dock',
        component: 'QeWindowDock',
        presentation: {
          position: 'bottom',
          offset: [0, 12],
          draggable: true,
          alwaysOnTop: true
        }
      },
      {
        id: 'quick-actions',
        component: 'QuickActions',
        presentation: {
          offset: [16, 16],
          orientation: 'horizontal',
          alwaysOnTop: true,
          draggable: true,
          class: 'designer-quick-actions-fab'
        }
      }
    ]
  }
}
