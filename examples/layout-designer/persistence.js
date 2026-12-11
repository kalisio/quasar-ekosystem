import { ref, watch } from 'vue'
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

function loadConfiguration () {
  const key = restoringSavedLayout ? savedKey : currentKey
  const configuration = JSON.parse(globalThis.localStorage.getItem(key))
  updateExampleComponents(configuration)
  const dock = configuration?.page?.stickies?.find(sticky => sticky.id === 'window-dock')
  if (dock) {
    const defaults = initialLayout.page.stickies.find(sticky => sticky.id === 'window-dock')
    dock.props = { ...defaults.props, ...dock.props }
  }
  const windows = configuration?.page?.windows ?? []
  updateExampleLabels(windows)
  const activity = windows.find(window => window.id === 'activity')
  if (!activity) return configuration

  // Keep Activity adaptive even when a snapshot contains an older orientation.
  const presentation = activity.presentation ??= {}
  const defaults = initialLayout.page.windows.find(window => window.id === 'activity').presentation
  if (Object.hasOwn(presentation, 'desktop')) {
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
  const layout = setupLayout({
    ...initialLayout,
    persistence: {
      load: loadConfiguration,
      save: configuration => globalThis.localStorage.setItem(currentKey, JSON.stringify(configuration))
    }
  })

  try {
    hasSavedLayout.value = globalThis.localStorage.getItem(savedKey) !== null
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
