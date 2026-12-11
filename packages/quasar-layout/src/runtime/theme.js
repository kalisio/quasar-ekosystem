import { readonly, shallowRef } from 'vue'
import { assert, is } from '@kalisio/common-core/predicates'

const state = shallowRef(null)
const previous = new Map()

function apply (configuration) {
  assert.that(configuration, is.plainObject, 'Theme configuration must be a plain object')
  const entries = Object.entries(configuration)
  if (entries.length === 0) return reset()
  for (const [name, value] of entries) {
    assert.that(name, name => /^--[\w-]+$/.test(name), `Invalid theme property: ${name}`)
    assert.that(value, value => Number.isFinite(value) || (typeof value === 'string' && value.trim().length > 0),
      `Invalid value for theme property: ${name}`)
  }
  const style = globalThis.document?.body?.style
  if (!style) throw new Error('Applying a theme requires a document body')
  const next = Object.fromEntries(entries)
  for (const name of previous.keys()) {
    if (!Object.hasOwn(next, name)) restoreProperty(style, name)
  }
  for (const [name, value] of entries) {
    if (!previous.has(name)) {
      previous.set(name, {
        value: style.getPropertyValue(name),
        priority: style.getPropertyPriority(name)
      })
    }
    style.setProperty(name, String(value))
  }
  state.value = next
}

function restoreProperty (style, name) {
  const { value, priority } = previous.get(name)
  if (value) style.setProperty(name, value, priority)
  else style.removeProperty(name)
  previous.delete(name)
}

function reset () {
  if (state.value === null) return
  const style = globalThis.document.body.style
  for (const name of previous.keys()) restoreProperty(style, name)
  state.value = null
}

const theme = readonly({ state, apply, reset })

export function getTheme () {
  return theme
}
