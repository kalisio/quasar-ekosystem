import { ref, readonly } from 'vue'
import { assert, ensure, has, is } from '@kalisio/common-core/predicates'
import { object } from '@kalisio/common-core/utilities'
import { getLogger } from '@kalisio/common-core/runtime'
import { validate } from '@kalisio/common-core/operators/validate'
import { configurationSchema } from '../schemas/configuration.js'
import { getScreen } from './screen.js'

const logger = getLogger(['quasar-layout', 'layout'])
const screen = getScreen()
const state = ref(null)
let initialized = false
let persistence
let validator

function getValidator () {
  // Compiled on first use, then shared by all configurations
  validator ??= validate(configurationSchema, { ajvOptions: { allowUnionTypes: true } })
  return validator
}

// Ajv messages name neither unknown properties nor allowed values
function describeError ({ instancePath, message, params }) {
  const detail = params.additionalProperty ?? params.allowedValues?.map(value => JSON.stringify(value)).join(', ')
  return is.defined(detail) ? `${instancePath} ${message}: ${detail}` : `${instancePath} ${message}`
}

// Ajv reports a failing "if" keyword besides the errors of its "then" schema
function describeErrors (errors) {
  return errors
    .filter(({ keyword }) => keyword !== 'if')
    .map(describeError)
    .join(', ')
}

// Developer configurations are asserted, persisted snapshots are ensured even in production
async function checkConfiguration (configuration, check, description) {
  const { valid, errors } = await getValidator()(configuration)
  check.that(valid, is.booleanTrue, `Invalid ${description}: ${describeErrors(errors)}`)
  // Constraints between items, which the schema cannot express
  for (const { id, widgets = [], current } of configuration.page?.windows ?? []) {
    check.that(current, value => is.nil(value) || widgets.some(widget => widget.id === value),
      `Invalid current widget of window ${id}: ${current}`)
  }
}

// A persisted stacking order must number all page elements from 1
function checkStackingOrder (page = {}) {
  const elements = [...(page.windows ?? []), ...(page.stickies ?? []), ...(page.fabs ?? [])]
  if (!elements.some(element => has.key(element, 'zIndex'))) return
  const indexes = new Set(elements.map(({ zIndex }) => zIndex))
  ensure.that(indexes.size, value => value === elements.length, 'Duplicate persisted stacking order')
  for (const index of indexes) {
    ensure.that(index, value => is.integer(value) && is.inRange(value, 1, elements.length), 'Invalid persisted stacking order')
  }
}

function createElement (element) {
  return {
    ...element,
    visible: element.visible ?? true,
    props: element.props ?? {},
    presentation: element.presentation ?? {}
  }
}

function createWidget (widget) {
  return {
    ...widget,
    props: widget.props ?? {}
  }
}

function createWindow (window) {
  const element = createElement(window)
  const widgets = (window.widgets ?? []).map(createWidget)
  return {
    ...element,
    minimized: element.visible && window.minimized === true,
    maximized: window.maximized === true,
    widgets,
    current: window.current ?? widgets[0]?.id ?? null
  }
}

function createState (configuration) {
  const page = configuration.page ?? {}
  return {
    ...configuration,
    header: configuration.header ? createElement(configuration.header) : null,
    footer: configuration.footer ? createElement(configuration.footer) : null,
    drawers: {
      left: configuration.drawers?.left ? createElement(configuration.drawers.left) : null,
      right: configuration.drawers?.right ? createElement(configuration.drawers.right) : null
    },
    page: {
      ...createElement(page),
      windows: (page.windows ?? []).map(createWindow),
      stickies: (page.stickies ?? []).map(createElement),
      fabs: (page.fabs ?? []).map(createElement)
    }
  }
}

function getPageElements (page) {
  return [...page.windows, ...page.stickies, ...page.fabs]
}

async function configure (configuration = {}) {
  assert.that(configuration, is.plainObject, 'Layout configuration must be a plain object')
  await checkConfiguration(configuration, assert, 'layout configuration')
  applyConfiguration(configuration)
}

// Expects a checked configuration
function applyConfiguration (configuration, { restoreOrder = false } = {}) {
  const nextState = object.clone(createState(configuration))
  const elements = getPageElements(nextState.page)
  if (!restoreOrder || !elements.some(element => has.key(element, 'zIndex'))) {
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
  return {
    load: () => option.load(),
    save: configuration => option.save(configuration)
  }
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
  if (is.nil(configuration)) return false
  ensure.that(configuration, is.plainObject, 'Persisted layout configuration must be a plain object')
  const snapshot = serializableConfiguration(configuration)
  await checkConfiguration(snapshot, ensure, 'persisted layout configuration')
  checkStackingOrder(snapshot.page)
  applyConfiguration(snapshot, { restoreOrder: true })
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

export async function setupLayout (configuration = {}) {
  assert.that(initialized, is.booleanFalse, 'Layout is already initialized')
  assert.that(configuration, is.plainObject, 'Layout configuration must be a plain object')
  const { persistence: option, ...initialConfiguration } = configuration
  const implementation = is.booleanFalse(option) ? null : createPersistence(option)
  // Set before awaiting, so that concurrent setups are rejected
  initialized = true
  try {
    await configure(initialConfiguration)
  } catch (error) {
    initialized = false
    throw error
  }
  persistence = implementation
  return layout
}

export function getLayout () {
  assert.that(state.value, is.defined, 'Layout is not initialized')
  return layout
}
