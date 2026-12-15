import { normalizeStyle } from 'vue'
import { is } from '@kalisio/common-core/predicates'

// These properties can override the layout's grid, floating frames or visibility.
const structuralProperties = [
  'all', 'position', 'display', 'visibility', 'inset', 'top', 'right', 'bottom', 'left',
  'z-index', 'isolation', 'float', 'clear', 'transform', 'translate', 'rotate', 'scale',
  'perspective', 'offset', 'zoom',
  'width', 'height', 'inline-size', 'block-size',
  'min-width', 'min-height', 'min-inline-size', 'min-block-size',
  'max-width', 'max-height', 'max-inline-size', 'max-block-size',
  'aspect-ratio', 'box-sizing', 'grid', 'flex', 'order', 'align-self', 'justify-self',
  'place-self', 'margin', 'overflow', 'contain', 'container', 'content-visibility',
  'writing-mode', 'direction', 'transition', 'animation', 'will-change'
]

export function filterStyle (style) {
  // Wrapping a CSS string in an array makes Vue normalize it to a property map.
  return Object.fromEntries(Object.entries(normalizeStyle([style])).filter(([property]) => {
    const key = property.trim()
    if (key.startsWith('--')) return !key.startsWith('--q-drawer-') && key !== '--qe-window-dock-width'
    const name = key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
      .replace(/^-?(webkit|moz|ms|o)-/, '')
    return !structuralProperties.some(prefix => name === prefix || name.startsWith(`${prefix}-`))
  }))
}

export function getPresentationBindings ({ class: classes, style, ...props }) {
  return { ...props, class: classes, style: filterStyle(style) }
}

function isCssValue (value) {
  return is.string(value) || is.number(value)
}

function isStyleValue (value) {
  return value === null || isCssValue(value) || is.arrayOf(value, isCssValue)
}

function isBinding (value, kind, ancestors = new Set()) {
  if (value === null || is.booleanFalse(value) || is.string(value)) return true
  if (kind === 'condition' && (is.boolean(value) || is.number(value))) return true
  const array = is.array(value)
  if ((!array && !is.plainObject(value)) || ancestors.has(value)) return false
  if (!array && kind === 'style') return Object.values(value).every(isStyleValue)

  // Class conditions accept nested JSON values. Only cycles on the active path are invalid.
  const bindingArray = array && kind !== 'condition'
  const items = bindingArray ? value : Object.values(value)
  ancestors.add(value)
  const valid = items.every(item => isBinding(item, bindingArray ? kind : 'condition', ancestors))
  ancestors.delete(value)
  return valid
}

export function isPresentationClass (value) {
  return isBinding(value, 'class')
}

export function isPresentationStyle (value) {
  return isBinding(value, 'style')
}
