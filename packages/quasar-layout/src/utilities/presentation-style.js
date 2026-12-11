import { normalizeStyle } from 'vue'
import { is } from '@kalisio/common-core/predicates'

// These properties can override the layout's grid, overlay geometry or visibility.
const structuralProperty = /^(all|position|display|visibility|inset|top|right|bottom|left|z-index|isolation|float|clear|transform|translate|rotate|scale|perspective|offset|zoom|(?:min-|max-)?(?:width|height|inline-size|block-size)|aspect-ratio|box-sizing|grid|flex|order|align-self|justify-self|place-self|margin|overflow|contain|container|content-visibility|writing-mode|direction|transition|animation|will-change)(?:-|$)/

export function visualStyle (style) {
  // Wrapping a CSS string in an array makes Vue normalize it to a property map.
  return Object.fromEntries(Object.entries(normalizeStyle([style])).filter(([property]) => {
    const key = property.trim()
    if (key.startsWith('--')) return !/^--(?:q-drawer-|qe-window-dock-width$)/.test(key)
    const name = key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
      .replace(/^-?(webkit|moz|ms|o)-/, '')
    return !structuralProperty.test(name)
  }))
}

export function presentationBindings ({ class: classes, style, ...props }) {
  return { ...props, class: classes, style: visualStyle(style) }
}

function isScalar (value) {
  return value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)
}

function isBinding (value, ancestors, objectValue) {
  if (value === null || value === false || typeof value === 'string') return true
  if (ancestors.has(value)) return false
  ancestors.add(value)
  const valid = Array.isArray(value)
    ? value.every(item => isBinding(item, ancestors, objectValue))
    : is.plainObject(value) && Object.values(value).every(item => objectValue(item, ancestors))
  ancestors.delete(value)
  return valid
}

function isSerializable (value, ancestors) {
  if (isScalar(value)) return true
  if (!Array.isArray(value) && !is.plainObject(value)) return false
  if (ancestors.has(value)) return false
  ancestors.add(value)
  const valid = Object.values(value).every(item => isSerializable(item, ancestors))
  ancestors.delete(value)
  return valid
}

function isStyleValue (value) {
  return value === null || typeof value === 'string' || Number.isFinite(value) ||
    (Array.isArray(value) && value.every(item => typeof item === 'string' || Number.isFinite(item)))
}

export function isPresentationClass (value) {
  return isBinding(value, new Set(), isSerializable)
}

export function isPresentationStyle (value) {
  return isBinding(value, new Set(), isStyleValue)
}
