// JSON Schema of the layout configurations accepted by setupLayout(), layout.configure() and layout.load().
// It describes JSON data, so the layout expects trees of plain objects, arrays and JSON values. Constraints between
// items, such as the current widget of a window, are checked by the layout runtime.

const profiles = ['desktop', 'mobile-portrait', 'mobile-landscape']

// Class and style bindings accept false but not true
const bindingTypes = ['null', 'boolean', 'string', 'array', 'object']
const onlyFalse = { if: { type: 'boolean' }, then: { const: false } }

const flag = { type: 'boolean' }
// Pixels or CSS size
const size = { type: ['number', 'string'], minimum: 0 }

const floatingOptions = {
  alwaysOnTop: flag,
  draggable: flag
}

const windowOptions = {
  ...floatingOptions,
  type: { enum: ['floating', 'pane', 'bottom-sheet', 'side-sheet'] },
  placement: { enum: ['left', 'right', 'top', 'bottom'] },
  width: size,
  height: size,
  resizable: flag,
  minWidth: { type: 'number', minimum: 0 },
  minHeight: { type: 'number', minimum: 0 },
  closable: flag,
  minimizable: flag,
  maximizable: flag,
  navigation: {
    type: 'object',
    properties: {
      orientation: { enum: ['horizontal', 'vertical', 'auto'] },
      props: { type: 'object' }
    },
    additionalProperties: false
  }
}

// Only panes are placed at the top or bottom, bottom sheets ignore their placement
const windowRules = [{
  if: { required: ['placement'], properties: { placement: { enum: ['top', 'bottom'] } } },
  then: { required: ['type'], properties: { type: { enum: ['pane', 'bottom-sheet'] } } }
}]

const stickyOptions = {
  ...floatingOptions,
  position: { enum: ['top', 'bottom', 'left', 'right', 'top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'] },
  offset: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
  expand: flag,
  dragHandle: { enum: ['always', 'hover', 'long-press', 'auto'] }
}

const fabOptions = {
  ...stickyOptions,
  orientation: { enum: ['vertical', 'horizontal'] }
}

// A flat presentation or a set of responsive profiles, which then requires the desktop one. Without options,
// other fields pass through to Quasar.
function presentation (options, rules) {
  const bindings = { class: { $ref: '#/$defs/class' }, style: { $ref: '#/$defs/style' } }
  const profile = options
    ? { type: 'object', properties: { ...bindings, ...options }, additionalProperties: false }
    : { type: 'object', properties: bindings }
  if (rules) profile.allOf = rules
  return {
    ...profile,
    properties: {
      ...profile.properties,
      ...Object.fromEntries(profiles.map(name => [name, profile]))
    },
    dependencies: Object.fromEntries(profiles.slice(1).map(name => [name, ['desktop']])),
    // The selected profile replaces the entire presentation, so other fields would be ignored
    if: { required: ['desktop'] },
    then: {
      properties: Object.fromEntries(profiles.map(name => [name, true])),
      additionalProperties: false
    }
  }
}

// Floating elements save their position, sheets only their size
const geometry = {
  type: 'object',
  dependencies: { x: ['y'], y: ['x'] },
  properties: {
    x: { type: 'number' },
    y: { type: 'number' },
    width: { type: 'number', minimum: 0 },
    height: { type: 'number', minimum: 0 },
    profile: { enum: [...profiles, null] }
  }
}

function element (type = 'object', properties = {}) {
  return {
    type,
    properties: {
      component: {},
      props: { type: 'object' },
      visible: flag,
      presentation: { $ref: '#/$defs/presentation' },
      ...properties
    }
  }
}

// Windows, stickies and FABs are stacked in the workspace and can be moved
function floatingElement (presentation, properties = {}) {
  return {
    ...element('object', {
      id: { $ref: '#/$defs/id' },
      requestedGeometry: geometry,
      zIndex: { type: 'integer', minimum: 1 },
      presentation: { $ref: `#/$defs/${presentation}` },
      ...properties
    }),
    required: ['id']
  }
}

function collection (items) {
  return { type: 'array', items, uniqueItemProperties: ['id'] }
}

const widget = {
  type: 'object',
  required: ['id'],
  properties: {
    id: { $ref: '#/$defs/id' },
    component: {},
    props: { type: 'object' },
    label: { type: ['string', 'number'] },
    icon: { type: 'string' },
    tab: { type: 'object' }
  }
}

const windowElement = floatingElement('windowPresentation', {
  label: { type: 'string' },
  icon: { type: 'string' },
  widgets: collection(widget),
  current: { type: ['string', 'null'] },
  minimized: flag,
  maximized: flag
})

export const configurationSchema = {
  type: 'object',
  properties: {
    view: { type: 'string' },
    header: element(['object', 'null']),
    footer: element(['object', 'null']),
    drawers: {
      type: 'object',
      properties: {
        left: element(['object', 'null']),
        right: element(['object', 'null'])
      }
    },
    page: element('object', {
      windows: collection(windowElement),
      stickies: collection(floatingElement('stickyPresentation')),
      fabs: collection(floatingElement('fabPresentation'))
    })
  },
  $defs: {
    // Nonblank, as IDs are path segments
    id: { type: 'string', pattern: '\\S' },
    presentation: presentation(),
    windowPresentation: presentation(windowOptions, windowRules),
    stickyPresentation: presentation(stickyOptions),
    fabPresentation: presentation(fabOptions),
    // Vue class binding, whose object values are conditions that can hold any JSON value
    class: {
      type: bindingTypes,
      ...onlyFalse,
      items: { $ref: '#/$defs/class' },
      additionalProperties: { $ref: '#/$defs/condition' }
    },
    condition: {
      type: ['null', 'boolean', 'number', 'string', 'array', 'object'],
      items: { $ref: '#/$defs/condition' },
      additionalProperties: { $ref: '#/$defs/condition' }
    },
    // Vue style binding, whose object values are CSS values or lists of fallback values
    style: {
      type: bindingTypes,
      ...onlyFalse,
      items: { $ref: '#/$defs/style' },
      additionalProperties: {
        type: ['null', 'number', 'string', 'array'],
        items: { type: ['number', 'string'] }
      }
    }
  }
}
