import { ref, readonly } from 'vue'
import { assert, is } from '@kalisio/common-core/predicates'
import { object } from '@kalisio/common-core/utilities'
import { getLogger } from '@kalisio/common-core/runtime'
import { getScreen } from './screen.js'

const logger = getLogger(['quasar-layout', 'layout'])
const screen = getScreen()
const state = ref(null)

function createPresentation (presentation = {}) {
  assert.that(presentation, is.plainObject, 'Presentation must be a plain object')
  const profiles = ['desktop', 'mobile-portrait', 'mobile-landscape']
  if (profiles.some(profile => Object.hasOwn(presentation, profile))) {
    assert.that(presentation.desktop, is.plainObject, 'Desktop presentation is required')
    profiles.forEach(profile => {
      if (Object.hasOwn(presentation, profile)) {
        assert.that(presentation[profile], is.plainObject, `Invalid presentation: ${profile}`)
      }
    })
  }
  return presentation
}

function createElement (element) {
  assert.that(element, is.plainObject, 'Element must be a plain object')
  return {
    ...element,
    visible: element.visible ?? true,
    props: element.props ?? {},
    presentation: createPresentation(element.presentation)
  }
}

function createWidget (widget) {
  return {
    ...widget,
    props: widget.props ?? {}
  }
}

function createElements (elements, create, name) {
  assert.that(elements, is.array, `${name} must be an array`)
  const ids = new Set()
  return elements.map(element => {
    assert.that(element, is.plainObject, `${name} element must be a plain object`)
    assert.that(element.id, value => typeof value === 'string' && value.trim().length > 0, `${name} element must have an id`)
    assert.that(element.id, value => !ids.has(value), `Duplicate ${name} id: ${element.id}`)
    ids.add(element.id)
    return create(element)
  })
}

function createWindow (window) {
  const widgets = createElements(window.widgets ?? [], createWidget, 'Widgets')
  const current = window.current ?? widgets[0]?.id ?? null
  assert.that(current, value => {
    return widgets.length === 0
      ? value === null
      : widgets.some(widget => widget.id === value)
  }, `Invalid current widget: ${current}`)
  return {
    ...createElement(window),
    widgets,
    current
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
      windows: createElements(page.windows ?? [], createWindow, 'Windows'),
      stickies: createElements(page.stickies ?? [], createElement, 'Stickies')
    }
  }
}

function getPageElements (page) {
  return [...page.windows, ...page.stickies]
}

function configure (configuration = {}) {
  assert.that(configuration, is.plainObject, 'Layout configuration must be a plain object')
  const nextState = createState(object.clone(configuration))
  getPageElements(nextState.page).forEach((element, index) => {
    element.zIndex = index + 1
  })
  state.value = nextState
  logger.debug('Layout configured')
}

function getPresentation (element) {
  const presentation = element.presentation
  if (!Object.hasOwn(presentation, 'desktop')) return presentation
  if (!screen.dense) return presentation.desktop
  const profile = `mobile-${screen.orientation}`
  return presentation[profile] ?? presentation.desktop
}

function getElement (path) {
  let element = state.value
  for (const key of path.split('.')) {
    if (is.array(element)) {
      element = element.find(item => item.id === key)
    } else {
      element = element && Object.hasOwn(element, key) ? element[key] : undefined
    }
    if (!element) break
  }
  assert.that(element, is.plainObject, `Invalid layout path: ${path}`)
  return element
}

function show (path) {
  getElement(path).visible = true
}

function hide (path) {
  getElement(path).visible = false
}

function toggle (path) {
  const element = getElement(path)
  element.visible = !element.visible
}

function setCurrent (windowId, widgetId) {
  const window = getElement(`page.windows.${windowId}`)
  assert.that(widgetId, value => window.widgets.some(widget => widget.id === value), `Invalid widget id: ${widgetId}`)
  window.current = widgetId
}

function focus (path) {
  const element = getElement(path)
  const elements = getPageElements(state.value.page)
  assert.that(element, value => elements.includes(value), `Element cannot be focused: ${path}`)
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
  getPresentation,
  show,
  hide,
  toggle,
  setCurrent,
  focus
})

export function setupLayout (configuration = {}) {
  assert.that(state.value, value => value === null, 'Layout is already initialized')
  configure(configuration)
  return layout
}

export function getLayout () {
  assert.that(state.value, value => value !== null, 'Layout is not initialized')
  return layout
}
