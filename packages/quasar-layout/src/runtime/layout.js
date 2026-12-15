import { ref, readonly } from 'vue'
import { assert, ensure, has, is, optional } from '@kalisio/common-core/predicates'
import { object } from '@kalisio/common-core/utilities'
import { getLogger } from '@kalisio/common-core/runtime'
import { isPresentationClass, isPresentationStyle } from '../utilities/presentation.js'
import { getScreen } from './screen.js'

const logger = getLogger(['quasar-layout', 'layout'])
const screen = getScreen()
const state = ref(null)
const profiles = ['desktop', 'mobile-portrait', 'mobile-landscape']
let persistence

function createPresentation (presentation = {}, check) {
  check.that(presentation, is.plainObject, 'Presentation must be a plain object')
  validatePresentationStyle(presentation, check)
  if (profiles.some(profile => has.key(presentation, profile))) {
    check.that(presentation.desktop, is.plainObject, 'Desktop presentation is required')
    profiles.forEach(profile => {
      if (has.key(presentation, profile)) {
        check.that(presentation[profile], is.plainObject, `Invalid presentation: ${profile}`)
        validatePresentationStyle(presentation[profile], check)
      }
    })
  }
  return presentation
}

function validatePresentationStyle ({ class: classes, style }, check) {
  check.that(classes, optional(isPresentationClass), 'Invalid presentation class')
  check.that(style, optional(isPresentationStyle), 'Invalid presentation style')
}

function createElement (element, check) {
  check.that(element, is.plainObject, 'Element must be a plain object')
  return {
    ...element,
    visible: element.visible ?? true,
    props: element.props ?? {},
    presentation: createPresentation(element.presentation, check)
  }
}

function createWidget (widget) {
  return {
    ...widget,
    props: widget.props ?? {}
  }
}

function createElements (elements, create, name, check) {
  check.that(elements, is.array, `${name} must be an array`)
  const ids = new Set()
  return elements.map(element => {
    check.that(element, is.plainObject, `${name} element must be a plain object`)
    check.that(element.id, is.nonEmptyString, `${name} element must have an id`)
    check.that(element.id, value => !ids.has(value), `Duplicate ${name} id: ${element.id}`)
    ids.add(element.id)
    return create(element, check)
  })
}

function createFloatingElement (element, check) {
  const floating = createElement(element, check)
  const requested = floating.requestedGeometry
  check.that(requested, optional(is.plainObject), 'Requested geometry must be a plain object')
  if (is.defined(requested)) {
    const { x, y, width, height, profile = null } = requested
    check.that(x, is.number, 'Invalid requested x position')
    check.that(y, is.number, 'Invalid requested y position')
    check.that(profile, value => is.nil(value) || is.oneOf(value, profiles), 'Invalid geometry profile')
    for (const size of [width, height]) {
      check.that(size, optional(is.nonNegative), 'Invalid requested dimension')
    }
  }
  return floating
}

function createWindow (window, check) {
  const element = createFloatingElement(window, check)
  const widgets = createElements(window.widgets ?? [], createWidget, 'Widgets', check)
  const current = window.current ?? widgets[0]?.id ?? null
  check.that(current, value => {
    return is.emptyArray(widgets)
      ? is.nil(value)
      : widgets.some(widget => widget.id === value)
  }, `Invalid current widget: ${current}`)
  return {
    ...element,
    minimized: element.visible && window.minimized === true,
    maximized: window.maximized === true,
    widgets,
    current
  }
}

function createState (configuration, check) {
  const page = configuration.page ?? {}
  return {
    ...configuration,
    header: configuration.header ? createElement(configuration.header, check) : null,
    footer: configuration.footer ? createElement(configuration.footer, check) : null,
    drawers: {
      left: configuration.drawers?.left ? createElement(configuration.drawers.left, check) : null,
      right: configuration.drawers?.right ? createElement(configuration.drawers.right, check) : null
    },
    page: {
      ...createElement(page, check),
      windows: createElements(page.windows ?? [], createWindow, 'Windows', check),
      stickies: createElements(page.stickies ?? [], createFloatingElement, 'Stickies', check),
      fabs: createElements(page.fabs ?? [], createFloatingElement, 'Fabs', check)
    }
  }
}

function getPageElements (page) {
  return [...page.windows, ...page.stickies, ...page.fabs]
}

function configure (configuration = {}) {
  applyConfiguration(configuration)
}

// Developer configurations are asserted, persisted snapshots are ensured even in production.
function applyConfiguration (configuration, { restoreOrder = false, check = assert } = {}) {
  check.that(configuration, is.plainObject, 'Layout configuration must be a plain object')
  // Validate presentation bindings before cloning, so cyclic data is rejected explicitly.
  const nextState = object.clone(createState(configuration, check))
  const elements = getPageElements(nextState.page)
  if (restoreOrder && elements.some(element => has.key(element, 'zIndex'))) {
    const indexes = new Set(elements.map(element => element.zIndex))
    check.that(indexes.size, value => value === elements.length, 'Duplicate persisted stacking order')
    for (const index of indexes) {
      check.that(index, value => is.integer(value) && is.inRange(value, 1, elements.length), 'Invalid persisted stacking order')
    }
  } else {
    elements.forEach((element, index) => {
      element.zIndex = index + 1
    })
  }
  state.value = nextState
  logger.debug('Layout configured')
}

function getPresentation (element) {
  const profile = getPresentationProfile(element)
  return is.nil(profile) ? element.presentation : element.presentation[profile]
}

export function getPresentationProfile (element) {
  if (!has.key(element.presentation, 'desktop')) return null
  const { profile } = screen
  return has.key(element.presentation, profile) ? profile : 'desktop'
}

export function setRequestedGeometry (path, requested) {
  const element = getElement(path)
  if (is.nil(requested)) delete element.requestedGeometry
  else element.requestedGeometry = requested
}

function localStorage () {
  const storage = globalThis.localStorage
  if (!storage) throw new Error('localStorage is unavailable')
  return storage
}

function createPersistence (option = 'qe-layout') {
  if (is.string(option)) {
    assert.that(option.trim(), is.nonEmptyString, 'Persistence key must not be empty')
    return {
      load: () => JSON.parse(localStorage().getItem(option)),
      save: configuration => localStorage().setItem(option, JSON.stringify(configuration))
    }
  }
  assert.that(option, is.plainObject, 'Invalid layout persistence option')
  assert.that(option.load, is.function, 'Persistence load must be a function')
  assert.that(option.save, is.function, 'Persistence save must be a function')
  return option
}

function serializableConfiguration (configuration) {
  return JSON.parse(JSON.stringify(configuration, (key, value) => {
    if (is.function(value) || is.symbol(value)) {
      throw new TypeError(`Layout property "${key}" cannot be serialized`)
    }
    return value
  }))
}

async function save () {
  if (!persistence) return
  await persistence.save(serializableConfiguration(state.value))
}

async function load () {
  if (!persistence) return false
  const configuration = await persistence.load()
  if (configuration == null) return false
  ensure.that(configuration, is.plainObject, 'Persisted layout configuration must be a plain object')
  applyConfiguration(serializableConfiguration(configuration), { restoreOrder: true, check: ensure })
  return true
}

function getElement (path) {
  let element = state.value
  for (const key of path.split('.')) {
    if (is.array(element)) {
      element = element.find(item => item.id === key)
    } else {
      element = is.plainObject(element) && has.key(element, key) ? element[key] : undefined
    }
    if (!element) break
  }
  assert.that(element, is.plainObject, `Invalid layout path: ${path}`)
  return element
}

function show (path) {
  const element = getElement(path)
  if (isWindow(element)) clearMinimized(element)
  element.visible = true
}

function hide (path) {
  const element = getElement(path)
  element.visible = false
  if (isWindow(element)) element.minimized = false
}

function toggle (path) {
  const element = getElement(path)
  if (isWindow(element) && element.minimized) {
    clearMinimized(element)
    return
  }
  element.visible = !element.visible
}

function isWindow (element) {
  return state.value.page.windows.includes(element)
}

function getWindow (path) {
  const element = getElement(path)
  assert.that(element, isWindow, `Element is not a window: ${path}`)
  return element
}

function minimize (path) {
  const window = getWindow(path)
  if (window.visible && !window.minimized && getPresentation(window).minimizable === true) {
    window.minimized = true
  }
}

function maximize (path) {
  const window = getWindow(path)
  const presentation = getPresentation(window)
  if (window.visible && !window.minimized && !window.maximized &&
      (presentation.type ?? 'floating') === 'floating' && presentation.maximizable !== false) {
    window.maximized = true
    focusElement(window)
  }
}

function clearMinimized (window) {
  if (!window.minimized) return
  window.minimized = false
  focusElement(window)
}

function restore (path) {
  const window = getWindow(path)
  if (window.minimized) clearMinimized(window)
  else window.maximized = false
}

function setCurrent (windowId, widgetId) {
  const window = getElement(`page.windows.${windowId}`)
  assert.that(widgetId, value => window.widgets.some(widget => widget.id === value), `Invalid widget id: ${widgetId}`)
  window.current = widgetId
}

function focus (path) {
  const element = getElement(path)
  assert.that(element, value => getPageElements(state.value.page).includes(value), `Element cannot be focused: ${path}`)
  focusElement(element)
}

function focusElement (element) {
  const elements = getPageElements(state.value.page)
  elements.sort((a, b) => a.zIndex - b.zIndex)
  if (elements.at(-1) === element) return
  elements.splice(elements.indexOf(element), 1)
  elements.push(element)
  elements.forEach((element, index) => {
    element.zIndex = index + 1
  })
}

const layout = readonly({
  state,
  configure,
  save,
  load,
  getPresentation,
  show,
  hide,
  toggle,
  minimize,
  maximize,
  restore,
  setCurrent,
  focus
})

export function setupLayout (configuration = {}) {
  assert.that(state.value, is.nil, 'Layout is already initialized')
  assert.that(configuration, is.plainObject, 'Layout configuration must be a plain object')
  const { persistence: option, ...initialConfiguration } = configuration
  const implementation = is.booleanFalse(option) ? null : createPersistence(option)
  configure(initialConfiguration)
  persistence = implementation
  return layout
}

export function getLayout () {
  assert.that(state.value, is.defined, 'Layout is not initialized')
  return layout
}
