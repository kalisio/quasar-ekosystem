import { normalizeStyle } from 'vue'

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
    if (key.startsWith('--')) return !key.startsWith('--q-drawer-')
    const name = key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
      .replace(/^-?(webkit|moz|ms|o)-/, '')
    return !structuralProperties.some(prefix => name === prefix || name.startsWith(`${prefix}-`))
  }))
}

export function getPresentationBindings ({ class: classes, style, ...props }) {
  return { ...props, class: classes, style: filterStyle(style) }
}
