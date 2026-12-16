import { assert, is, optional } from '@kalisio/common-core/predicates'
import { getLogger } from '@kalisio/common-core/runtime'

const logger = getLogger(['quasar-core', 'v-drop-file'])

// Overlay texts, each a string or a function of a count
const MESSAGES = {
  drop: count => count > 1 ? 'Drop files here' : 'Drop file here',
  unsupported: count => count > 1 ? 'None of the files are supported' : 'File is not supported',
  partial: 'Some files will be ignored due to unsupported types',
  tooMany: maxFiles => maxFiles > 1 ? `You can only drop up to ${maxFiles} files at once` : 'You can only drop one file'
}

// Inline styles, so that each zone keeps its own font size and nothing is added to the document head
const OVERLAY_STYLE = {
  display: 'none',
  position: 'absolute',
  inset: '0',
  justifyContent: 'center',
  alignItems: 'center',
  zIndex: '9999',
  pointerEvents: 'none',
  background: '#0007'
}
const BOX_STYLE = {
  display: 'flex',
  width: '95%',
  height: '95%',
  boxSizing: 'border-box',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '20px',
  border: '3px dashed',
  borderRadius: '5px',
  color: 'white',
  textAlign: 'center',
  textShadow: '-2px -2px 0 black, 2px -2px 0 black, -2px 2px 0 black, 2px 2px 0 black',
  pointerEvents: 'none'
}
const LIMITS = ['maxFiles', 'maxFileSize', 'maxTotalSize']

const zones = new WeakMap()

function readOptions (value = {}) {
  assert.that(value.onDrop, is.function, 'onDrop must be a function')
  assert.that(value.onReject, optional(is.function), 'onReject must be a function')
  assert.that(value.group, optional(is.function), 'group must be a function')
  assert.that(value.accept, optional(accept => is.nonEmptyString(accept) || is.arrayOf(accept, is.nonEmptyString)), 'accept must be a string or an array of strings')
  for (const limit of LIMITS) {
    assert.that(value[limit], optional(is.positiveInteger), `${limit} must be a positive integer`)
  }
  return {
    fontSize: '2rem',
    enabled: true,
    ...value,
    accept: parseAccept(value.accept),
    messages: { ...MESSAGES, ...value.messages }
  }
}

// Same syntax as the accept attribute of file inputs: extensions, MIME types and MIME wildcards
function parseAccept (accept) {
  if (accept === undefined) return
  return (is.string(accept) ? accept.split(',') : accept)
    .map(pattern => pattern.trim().toLowerCase())
    .filter(pattern => pattern.length > 0)
}

function matchesType (pattern, type) {
  return pattern.endsWith('/*') ? type.startsWith(pattern.slice(0, -1)) : pattern === type
}

function accepts ({ accept }, file) {
  if (!accept) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return accept.some(pattern => pattern.startsWith('.') ? name.endsWith(pattern) : matchesType(pattern, type))
}

// Dragged items have no name and may have no type, so they are only refused when a known type matches no pattern
function mayAccept ({ accept }, item) {
  if (!accept || !item.type || accept.some(pattern => pattern.startsWith('.'))) return true
  const type = item.type.toLowerCase()
  return accept.some(pattern => matchesType(pattern, type))
}

function format (message, count) {
  return is.function(message) ? message(count) : message
}

// Text drags or links are left to the other handlers
function hasFiles (event) {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files')
}

function preview (options, items) {
  const { maxFiles, messages } = options
  if (maxFiles && items.length > maxFiles) return { color: 'negative', text: format(messages.tooMany, maxFiles) }
  const rejected = items.filter(item => !mayAccept(options, item)).length
  const accepted = items.length - rejected
  if (accepted === 0) return { color: 'negative', text: format(messages.unsupported, rejected) }
  if (rejected === 0) return { color: 'positive', text: format(messages.drop, accepted) }
  return { color: 'warning', text: format(messages.partial, rejected) }
}

function show (zone, { color, text }) {
  zone.box.textContent = text
  zone.box.style.borderColor = `var(--q-${color})`
  zone.box.style.fontSize = zone.options.fontSize
  zone.overlay.style.display = 'flex'
}

function hide (zone) {
  zone.depth = 0
  zone.overlay.style.display = 'none'
}

function reject (options, rejection) {
  const { reason, files, error } = rejection
  logger.debug('Rejected {count} file(s) on {reason}', { count: files.length, reason })
  if (options.onReject) options.onReject(rejection)
  // Without handler, a failure would otherwise go unnoticed
  else if (reason === 'error') logger.error('Failed to handle {files}: {error}', { files: files.map(file => file.name), error })
}

// Files that belong together, such as the parts of a shapefile, are handed over at once
async function groupFiles (options, files) {
  if (!options.group) return files.map(file => [file])
  let groups
  try {
    groups = await options.group(files)
  } catch (error) {
    reject(options, { reason: 'error', files, error })
    return []
  }
  assert.that(groups, value => is.arrayOf(value, is.nonEmptyArray), 'group must return an array of non-empty arrays')
  const grouped = new Set(groups.flat())
  const ungrouped = files.filter(file => !grouped.has(file))
  if (ungrouped.length > 0) reject(options, { reason: 'group', files: ungrouped })
  return groups
}

// Too many files or a too large total rejects the whole drop, other rejections only skip the files concerned
async function drop (options, files) {
  const { accept, maxFiles, maxFileSize, maxTotalSize } = options
  if (maxFiles && files.length > maxFiles) return reject(options, { reason: 'count', files, limit: maxFiles })
  const supported = files.filter(file => accepts(options, file))
  if (supported.length < files.length) {
    reject(options, { reason: 'type', files: files.filter(file => !supported.includes(file)), limit: accept })
  }
  if (maxTotalSize && supported.reduce((size, file) => size + file.size, 0) > maxTotalSize) {
    return reject(options, { reason: 'totalSize', files: supported, limit: maxTotalSize })
  }
  const accepted = maxFileSize ? supported.filter(file => file.size <= maxFileSize) : supported
  if (accepted.length < supported.length) {
    reject(options, { reason: 'size', files: supported.filter(file => !accepted.includes(file)), limit: maxFileSize })
  }
  if (accepted.length === 0) return
  // A failing group, e.g. a file that cannot be read, does not prevent the next ones
  for (const group of await groupFiles(options, accepted)) {
    try {
      await options.onDrop(group)
    } catch (error) {
      reject(options, { reason: 'error', files: group, error })
    }
  }
}

export const vDropFile = {
  mounted (el, binding) {
    const overlay = document.createElement('div')
    const box = document.createElement('div')
    Object.assign(overlay.style, OVERLAY_STYLE)
    Object.assign(box.style, BOX_STYLE)
    overlay.appendChild(box)
    // The overlay is laid out against the element, whose own positioning is kept
    const positioned = !['', 'static'].includes(window.getComputedStyle(el).position)
    if (!positioned) el.style.position = 'relative'
    el.appendChild(overlay)
    const zone = { options: readOptions(binding.value), overlay, box, positioned, depth: 0 }
    // Entering a child element raises a new dragenter before the dragleave of its parent, hence the depth
    zone.listeners = {
      dragenter (event) {
        if (!zone.options.enabled || !hasFiles(event)) return
        event.preventDefault()
        if (zone.depth++ === 0) show(zone, preview(zone.options, Array.from(event.dataTransfer.items).filter(item => item.kind === 'file')))
      },
      dragover (event) {
        if (zone.depth > 0) event.preventDefault()
      },
      dragleave () {
        if (zone.depth > 0 && --zone.depth === 0) hide(zone)
      },
      async drop (event) {
        if (zone.depth === 0) return
        event.preventDefault()
        hide(zone)
        await drop(zone.options, Array.from(event.dataTransfer.files))
      }
    }
    for (const [type, listener] of Object.entries(zone.listeners)) el.addEventListener(type, listener)
    zones.set(el, zone)
  },

  updated (el, binding) {
    const zone = zones.get(el)
    zone.options = readOptions(binding.value)
    if (!zone.options.enabled) hide(zone)
  },

  beforeUnmount (el) {
    const zone = zones.get(el)
    for (const [type, listener] of Object.entries(zone.listeners)) el.removeEventListener(type, listener)
    zone.overlay.remove()
    if (!zone.positioned) el.style.position = ''
    zones.delete(el)
  }
}
