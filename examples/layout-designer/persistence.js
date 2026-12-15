import { ref, watch } from 'vue'
import { has, is } from '@kalisio/common-core/predicates'
import { getLayout, setupLayout } from '@kalisio/quasar-layout'
import { initialLayout } from './layout.js'

const currentKey = 'qe-layout-designer:current'
// Keep snapshots written by earlier versions of the example.
const savedKey = 'qe-layout-designer'
let restoringSavedLayout = false

export const hasSavedLayout = ref(false)

const previousWindowLabels = {
  toolbox: ['Toolbox'],
  notes: ['Note', 'Notes', 'Project notes and cross-functional handoff decisions for the upcoming release'],
  activity: ['Activity']
}
const previousWidgetLabels = {
  toolbox: { tools: ['Toolbox'], favorites: ['Favorites'] },
  notes: { notes: ['Note', 'Notes'], scratch: ['Scratchpad'] },
  activity: { first: ['First'], second: ['Second'] }
}

function updateExampleLabels (windows) {
  for (const window of windows) {
    const example = initialLayout.page.windows.find(({ id }) => id === window.id)
    if (!example) continue
    if (!window.label || previousWindowLabels[window.id]?.includes(window.label)) {
      window.label = example.label
    }
    window.icon ??= example.icon
    for (const widget of window.widgets ?? []) {
      const sample = example.widgets.find(({ id }) => id === widget.id)
      if (!sample) continue
      const previousLabels = previousWidgetLabels[window.id]?.[widget.id]
      if (!widget.label || previousLabels?.includes(widget.label)) widget.label = sample.label
      if (!widget.props?.label || previousLabels?.includes(widget.props.label)) {
        widget.props = { ...widget.props, label: widget.label }
      }
      widget.icon ??= sample.icon
    }
  }
}

// Older snapshots keep the example sheets at a fixed size.
function updateExampleSheets (windows) {
  for (const window of windows) {
    const example = initialLayout.page.windows.find(({ id }) => id === window.id)
    for (const [profile, defaults] of Object.entries(example?.presentation ?? {})) {
      const saved = window.presentation?.[profile]
      if (has.key(defaults, 'resizable') && saved?.type === defaults.type) saved.resizable ??= defaults.resizable
    }
  }
}

function updateExampleComponents (configuration) {
  const regions = [
    [configuration?.header, 'DesignerToolbar', initialLayout.header.component],
    [configuration?.footer, 'ScreenStatus', initialLayout.footer.component],
    [configuration?.drawers?.left, 'DrawerControls', initialLayout.drawers.left.component],
    [configuration?.drawers?.right, 'StateInspector', initialLayout.drawers.right.component]
  ]
  for (const [region, previous, current] of regions) {
    if (region?.component === previous) region.component = current
  }
}

// Older snapshots host the window dock and the quick actions in stickies, lack the quick actions,
// or configure them without an orientation.
function updateFabs (configuration) {
  if (is.nil(configuration) || configuration.designerVersion === initialLayout.designerVersion) return
  configuration.designerVersion = initialLayout.designerVersion
  const page = configuration.page ??= {}
  const fabs = page.fabs ?? []
  // The dock keeps its saved state, the quick actions take the current defaults.
  const dock = (page.stickies ?? []).find(sticky => sticky.id === 'window-dock')
  if (dock) {
    if (dock.props) delete dock.props.mode
    fabs.unshift(dock)
  }
  const stickies = (page.stickies ?? []).filter(sticky => !is.oneOf(sticky.id, ['window-dock', 'quick-actions']))
  const floatingElements = [...(page.windows ?? []), ...stickies, ...fabs]
  const quickActions = { ...initialLayout.page.fabs.find(fab => fab.id === 'quick-actions') }
  const savedQuickActions = fabs.find(fab => fab.id === 'quick-actions')
  if (savedQuickActions) savedQuickActions.presentation = quickActions.presentation
  // Keep the persisted stacking order contiguous once the sticky is removed.
  if (floatingElements.some(element => has.key(element, 'zIndex'))) {
    floatingElements.sort((first, second) => first.zIndex - second.zIndex)
    floatingElements.forEach((element, index) => { element.zIndex = index + 1 })
    quickActions.zIndex = floatingElements.length + 1
  }
  page.stickies = stickies
  page.fabs = fabs.some(fab => fab.id === 'quick-actions') ? fabs : [...fabs, quickActions]
}

function loadConfiguration () {
  const key = restoringSavedLayout ? savedKey : currentKey
  const configuration = JSON.parse(globalThis.localStorage.getItem(key))
  updateExampleComponents(configuration)
  updateFabs(configuration)
  const footerStyle = configuration?.footer?.presentation?.style
  if (configuration?.footer?.component === 'Footer' && footerStyle?.backgroundColor === '#17253b') {
    delete footerStyle.backgroundColor
  }
  const dock = configuration?.page?.fabs?.find(fab => fab.id === 'window-dock' && fab.component === 'QeWindowDock')
  const dockStyle = dock?.presentation?.style
  // Older Designer snapshots painted the entire sticky behind the dock.
  if (dockStyle?.['--qe-sticky-background'] === 'var(--designer-surface)') {
    delete dockStyle['--qe-sticky-background']
  }
  const windows = configuration?.page?.windows ?? []
  updateExampleLabels(windows)
  updateExampleSheets(windows)
  const activity = windows.find(window => window.id === 'activity')
  if (!activity) return configuration

  // Keep Activity adaptive even when a snapshot contains an older orientation.
  const presentation = activity.presentation ??= {}
  const defaults = initialLayout.page.windows.find(window => window.id === 'activity').presentation
  if (has.key(presentation, 'desktop')) {
    for (const [profile, { navigation }] of Object.entries(defaults)) {
      const savedProfile = presentation[profile]
      if (savedProfile) {
        savedProfile.navigation = { ...navigation, ...savedProfile.navigation, orientation: navigation.orientation }
      }
    }
  } else {
    const navigation = defaults.desktop.navigation
    presentation.navigation = { ...navigation, ...presentation.navigation, orientation: navigation.orientation }
  }
  return configuration
}

export async function initializeLayout () {
  const layout = await setupLayout({
    ...initialLayout,
    persistence: {
      load: loadConfiguration,
      save: configuration => globalThis.localStorage.setItem(currentKey, JSON.stringify(configuration))
    }
  })

  try {
    hasSavedLayout.value = is.defined(globalThis.localStorage.getItem(savedKey))
    await layout.load()
  } catch {
    // Keep the defaults if the current layout cannot be loaded.
  }

  watch(() => layout.state, () => {
    if (!restoringSavedLayout) layout.save().catch(() => {})
  }, { deep: true })
}

export async function saveLayout () {
  await getLayout().save()
  const current = globalThis.localStorage.getItem(currentKey)
  globalThis.localStorage.setItem(savedKey, current)
  hasSavedLayout.value = true
}

export async function restoreLayout () {
  const layout = getLayout()
  restoringSavedLayout = true
  try {
    const restored = await layout.load()
    if (restored) await layout.save()
    else hasSavedLayout.value = false
    return restored
  } finally {
    restoringSavedLayout = false
  }
}
