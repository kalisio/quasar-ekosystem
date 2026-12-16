import { AssertionError } from '@kalisio/common-core/predicates'
import { vDropFile } from '../../src/directives/v-drop-file.js'

// --- helpers ---

const elements = new Set()

function mount (value, style = {}) {
  const el = document.createElement('div')
  Object.assign(el.style, style)
  document.body.appendChild(el)
  vDropFile.mounted(el, { value })
  elements.add(el)
  return el
}

function unmount (el) {
  vDropFile.beforeUnmount(el)
  el.remove()
  elements.delete(el)
}

function createFile (name, type, size = 1) {
  return new File(['x'.repeat(size)], name, { type })
}

// Items carry the reported type of the files, which a browser can leave empty before the drop
function fire (el, type, files = [], { types = ['Files'], itemTypes } = {}) {
  const event = new Event(type, { cancelable: true })
  const items = files.map((file, index) => ({ kind: 'file', type: itemTypes ? itemTypes[index] : file.type }))
  Object.defineProperty(event, 'dataTransfer', { value: { types, items, files } })
  el.dispatchEvent(event)
  return event
}

async function dropFiles (el, files) {
  fire(el, 'dragenter', files)
  const event = fire(el, 'drop', files)
  await new Promise(resolve => setTimeout(resolve))
  return event
}

function overlay (el) {
  return el.lastElementChild
}

function box (el) {
  return overlay(el).firstElementChild
}

const TEXT = createFile('a.txt', 'text/plain')
const OTHER_TEXT = createFile('b.txt', 'text/plain')
const IMAGE = createFile('c.png', 'image/png')

// --- tests ---

describe('vDropFile', () => {
  let onDrop, onReject

  beforeEach(() => {
    onDrop = vi.fn()
    onReject = vi.fn()
  })
  afterEach(() => {
    for (const el of elements) unmount(el)
  })

  describe('mounting', () => {
    it('requires an onDrop handler', () => {
      const el = document.createElement('div')
      expect(() => vDropFile.mounted(el, { value: {} })).toThrow(AssertionError)
      expect(() => vDropFile.mounted(el, { value: undefined })).toThrow(AssertionError)
    })
    it.each([
      { onReject: 'handler' },
      { group: 'handler' },
      { accept: '' },
      { accept: ['.txt', ''] },
      { accept: 3 },
      { maxFiles: 0 },
      { maxFileSize: 1.5 },
      { maxTotalSize: -1 }
    ])('rejects the options %j', options => {
      const el = document.createElement('div')
      expect(() => vDropFile.mounted(el, { value: { onDrop, ...options } })).toThrow(AssertionError)
    })
    it('adds a hidden overlay and positions a static element', () => {
      const el = mount({ onDrop })
      expect(el.style.position).toBe('relative')
      expect(overlay(el).style.display).toBe('none')
      expect(box(el).textContent).toBe('')
    })
    it('keeps the positioning of a positioned element', () => {
      const el = mount({ onDrop }, { position: 'absolute' })
      expect(el.style.position).toBe('absolute')
    })
  })

  describe('dragging', () => {
    it('ignores drags without files', () => {
      const el = mount({ onDrop })
      const event = fire(el, 'dragenter', [], { types: ['text/plain'] })
      expect(event.defaultPrevented).toBe(false)
      const bare = new Event('dragenter', { cancelable: true })
      el.dispatchEvent(bare)
      expect(bare.defaultPrevented).toBe(false)
      expect(overlay(el).style.display).toBe('none')
    })
    it('ignores drags when disabled', () => {
      const el = mount({ onDrop, enabled: false })
      const event = fire(el, 'dragenter', [TEXT])
      expect(event.defaultPrevented).toBe(false)
      expect(overlay(el).style.display).toBe('none')
    })
    it.each([
      ['one accepted file', {}, [TEXT], undefined, 'positive', 'Drop file here'],
      ['accepted files', { accept: ['text/plain'] }, [TEXT, OTHER_TEXT], undefined, 'positive', 'Drop files here'],
      ['files of unknown type', { accept: ['text/plain'] }, [IMAGE], [''], 'positive', 'Drop file here'],
      ['some unsupported files', { accept: ['text/plain'] }, [TEXT, IMAGE], undefined, 'warning', 'Some files will be ignored due to unsupported types'],
      ['an unsupported file', { accept: ['text/plain'] }, [IMAGE], undefined, 'negative', 'File is not supported'],
      ['unsupported files', { accept: ['text/plain'] }, [IMAGE, IMAGE], undefined, 'negative', 'None of the files are supported'],
      ['too many files', { maxFiles: 1 }, [TEXT, OTHER_TEXT], undefined, 'negative', 'You can only drop one file'],
      ['far too many files', { maxFiles: 2 }, [TEXT, OTHER_TEXT, IMAGE], undefined, 'negative', 'You can only drop up to 2 files at once'],
      ['a file matching a wildcard', { accept: 'text/*' }, [TEXT], undefined, 'positive', 'Drop file here'],
      ['a file outside a wildcard', { accept: 'text/*' }, [IMAGE], undefined, 'negative', 'File is not supported'],
      ['files checked by extension on drop only', { accept: ['.geojson'] }, [IMAGE], undefined, 'positive', 'Drop file here']
    ])('shows the feedback for %s', (_, options, files, itemTypes, color, text) => {
      const el = mount({ onDrop, ...options })
      const event = fire(el, 'dragenter', files, { itemTypes })
      expect(event.defaultPrevented).toBe(true)
      expect(overlay(el).style.display).toBe('flex')
      expect(box(el).style.borderColor).toBe(`var(--q-${color})`)
      expect(box(el).textContent).toBe(text)
    })
    it('uses the supplied messages and font size', () => {
      const messages = { drop: count => `${count} files`, partial: 'Partial' }
      const el = mount({ onDrop, accept: ['text/plain'], messages, fontSize: '1rem' })
      fire(el, 'dragenter', [TEXT, OTHER_TEXT])
      expect(box(el).textContent).toBe('2 files')
      expect(box(el).style.fontSize).toBe('1rem')
      fire(el, 'dragleave')
      fire(el, 'dragenter', [TEXT, IMAGE])
      expect(box(el).textContent).toBe('Partial')
      fire(el, 'dragleave')
      fire(el, 'dragenter', [IMAGE])
      expect(box(el).textContent).toBe('File is not supported')
    })
    it('keeps the overlay while moving over child elements', () => {
      const el = mount({ onDrop })
      fire(el, 'dragenter', [TEXT])
      fire(el, 'dragenter', [TEXT])
      fire(el, 'dragleave')
      expect(overlay(el).style.display).toBe('flex')
      fire(el, 'dragleave')
      expect(overlay(el).style.display).toBe('none')
      fire(el, 'dragleave')
      fire(el, 'dragenter', [TEXT])
      expect(overlay(el).style.display).toBe('flex')
    })
    it('allows dropping only during a handled drag', () => {
      const el = mount({ onDrop })
      expect(fire(el, 'dragover', [TEXT]).defaultPrevented).toBe(false)
      fire(el, 'dragenter', [TEXT])
      expect(fire(el, 'dragover', [TEXT]).defaultPrevented).toBe(true)
    })
  })

  describe('dropping', () => {
    it('hands each accepted file to onDrop, one at a time and in order', async () => {
      const steps = []
      onDrop = vi.fn(async ([file]) => {
        steps.push(`start ${file.name}`)
        await Promise.resolve()
        steps.push(`end ${file.name}`)
      })
      const el = mount({ onDrop, onReject })
      const event = await dropFiles(el, [TEXT, OTHER_TEXT])
      expect(event.defaultPrevented).toBe(true)
      expect(steps).toEqual(['start a.txt', 'end a.txt', 'start b.txt', 'end b.txt'])
      expect(onReject).not.toHaveBeenCalled()
      expect(overlay(el).style.display).toBe('none')
    })
    it('rejects the whole drop with too many files', async () => {
      const el = mount({ onDrop, onReject, maxFiles: 1 })
      await dropFiles(el, [TEXT, OTHER_TEXT])
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'count', files: [TEXT, OTHER_TEXT], limit: 1 })
      expect(onDrop).not.toHaveBeenCalled()
    })
    it('skips the unsupported files', async () => {
      const el = mount({ onDrop, onReject, accept: ['text/plain'] })
      await dropFiles(el, [TEXT, IMAGE])
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'type', files: [IMAGE], limit: ['text/plain'] })
      expect(onDrop).toHaveBeenCalledExactlyOnceWith([TEXT])
    })
    it('rejects the whole drop above the total size', async () => {
      const files = [createFile('a.txt', 'text/plain', 2), createFile('b.txt', 'text/plain', 2)]
      const el = mount({ onDrop, onReject, maxTotalSize: 3 })
      await dropFiles(el, files)
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'totalSize', files, limit: 3 })
      expect(onDrop).not.toHaveBeenCalled()
    })
    it('applies the total size to a single file', async () => {
      const large = createFile('a.txt', 'text/plain', 4)
      const el = mount({ onDrop, onReject, maxTotalSize: 3 })
      await dropFiles(el, [large])
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'totalSize', files: [large], limit: 3 })
      expect(onDrop).not.toHaveBeenCalled()
    })
    it('skips the files above the file size', async () => {
      const small = createFile('a.txt', 'text/plain', 1)
      const large = createFile('b.txt', 'text/plain', 3)
      const el = mount({ onDrop, onReject, maxFileSize: 2 })
      await dropFiles(el, [small, large])
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'size', files: [large], limit: 2 })
      expect(onDrop).toHaveBeenCalledExactlyOnceWith([small])
    })
    it('checks the sizes of the supported files only', async () => {
      const largeImage = createFile('c.png', 'image/png', 4)
      const el = mount({ onDrop, onReject, accept: ['text/plain'], maxFileSize: 2, maxTotalSize: 2 })
      await dropFiles(el, [TEXT, largeImage])
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'type', files: [largeImage], limit: ['text/plain'] })
      expect(onDrop).toHaveBeenCalledExactlyOnceWith([TEXT])
    })
    it('drops without onReject', async () => {
      const el = mount({ onDrop, accept: ['text/plain'] })
      await dropFiles(el, [TEXT, IMAGE])
      expect(onDrop).toHaveBeenCalledExactlyOnceWith([TEXT])
    })
    it.each([
      ['extensions, whatever their case', '.geojson', createFile('Roads.GeoJSON', ''), ['.geojson']],
      ['MIME wildcards', ['image/*'], IMAGE, ['image/*']],
      ['a list in a string', 'text/csv, .PNG', IMAGE, ['text/csv', '.png']]
    ])('accepts files by %s', async (_, accept, file, limit) => {
      const el = mount({ onDrop, onReject, accept })
      await dropFiles(el, [file, TEXT])
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'type', files: [TEXT], limit })
      expect(onDrop).toHaveBeenCalledExactlyOnceWith([file])
    })
    it('hands the groups of accepted files to onDrop', async () => {
      const shp = createFile('roads.shp', '')
      const dbf = createFile('roads.dbf', '')
      const json = createFile('b.json', 'application/json')
      const group = vi.fn(files => [files.filter(file => file.name.startsWith('roads')), [json]])
      const el = mount({ onDrop, onReject, group, accept: ['.shp', '.dbf', '.json'] })
      await dropFiles(el, [shp, IMAGE, json, dbf])
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'type', files: [IMAGE], limit: ['.shp', '.dbf', '.json'] })
      expect(group).toHaveBeenCalledExactlyOnceWith([shp, json, dbf])
      expect(onDrop.mock.calls).toEqual([[[shp, dbf]], [[json]]])
    })
    it('reports the files left out by group', async () => {
      const el = mount({ onDrop, onReject, group: files => [[files[0]]] })
      await dropFiles(el, [TEXT, OTHER_TEXT])
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'group', files: [OTHER_TEXT] })
      expect(onDrop).toHaveBeenCalledExactlyOnceWith([TEXT])
    })
    it('reports a failing group', async () => {
      const error = new Error('Missing main file')
      const el = mount({ onDrop, onReject, group: async () => { throw error } })
      await dropFiles(el, [TEXT, OTHER_TEXT])
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'error', files: [TEXT, OTHER_TEXT], error })
      expect(onDrop).not.toHaveBeenCalled()
    })
    it('does not group when no file is accepted', async () => {
      const group = vi.fn()
      const el = mount({ onDrop, onReject, group, accept: ['image/png'] })
      await dropFiles(el, [TEXT])
      expect(group).not.toHaveBeenCalled()
      expect(onDrop).not.toHaveBeenCalled()
    })
    it('reports the failures of onDrop and goes on with the next groups', async () => {
      const error = new Error('Invalid JSON')
      onDrop = vi.fn(async ([file]) => {
        if (file === TEXT) throw error
      })
      const el = mount({ onDrop, onReject })
      await dropFiles(el, [TEXT, OTHER_TEXT])
      expect(onReject).toHaveBeenCalledExactlyOnceWith({ reason: 'error', files: [TEXT], error })
      expect(onDrop.mock.calls).toEqual([[[TEXT]], [[OTHER_TEXT]]])
    })
    it('catches the failures of onDrop without onReject', async () => {
      onDrop = vi.fn(() => { throw new Error('Invalid JSON') })
      const el = mount({ onDrop })
      await dropFiles(el, [TEXT, OTHER_TEXT])
      expect(onDrop).toHaveBeenCalledTimes(2)
    })
    it('ignores a drop outside a handled drag', async () => {
      const el = mount({ onDrop })
      const event = fire(el, 'drop', [TEXT])
      await new Promise(resolve => setTimeout(resolve))
      expect(event.defaultPrevented).toBe(false)
      expect(onDrop).not.toHaveBeenCalled()
    })
  })

  describe('updating', () => {
    it('applies the new options', async () => {
      const el = mount({ onDrop, accept: ['text/plain'] })
      vDropFile.updated(el, { value: { onDrop, accept: ['image/png'] } })
      await dropFiles(el, [TEXT, IMAGE])
      expect(onDrop).toHaveBeenCalledExactlyOnceWith([IMAGE])
    })
    it('hides the overlay and ignores the drop once disabled', async () => {
      const el = mount({ onDrop })
      fire(el, 'dragenter', [TEXT])
      vDropFile.updated(el, { value: { onDrop, enabled: false } })
      expect(overlay(el).style.display).toBe('none')
      fire(el, 'drop', [TEXT])
      await new Promise(resolve => setTimeout(resolve))
      expect(onDrop).not.toHaveBeenCalled()
    })
    it('validates the new options', () => {
      const el = mount({ onDrop })
      expect(() => vDropFile.updated(el, { value: {} })).toThrow(AssertionError)
    })
  })

  describe('unmounting', () => {
    it('removes the listeners, the overlay and the positioning', () => {
      const el = mount({ onDrop })
      unmount(el)
      expect(el.children).toHaveLength(0)
      expect(el.style.position).toBe('')
      expect(fire(el, 'dragenter', [TEXT]).defaultPrevented).toBe(false)
    })
    it('keeps the positioning of a positioned element', () => {
      const el = mount({ onDrop }, { position: 'fixed' })
      unmount(el)
      expect(el.style.position).toBe('fixed')
    })
  })
})
