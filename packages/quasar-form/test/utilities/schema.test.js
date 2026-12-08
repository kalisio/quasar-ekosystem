import { computed, ref } from 'vue'
import { AssertionError } from '@kalisio/common-core/predicates'
import { validate } from '@kalisio/common-core/operators/validate'
import { schema as formSchema } from '../../src/utilities/schema.js'

function text (label) {
  return { component: 'QInput', props: { label } }
}

function getPaths (fields) {
  return fields.map(field => field.path)
}

function deepFreeze (value) {
  if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}

async function getErrors (schema, data) {
  const { errors } = await validate(schema)(data)
  return errors
}

describe('formSchema.getFields', () => {
  it('collects fields with their data path and props', () => {
    const schema = {
      type: 'object',
      properties: {
        name: { type: 'string', field: text('Name') },
        age: { type: 'number', field: { component: 'QInput' } }
      }
    }
    expect(formSchema.getFields(schema)).toEqual([
      { component: 'QInput', props: { label: 'Name' }, path: '/name' },
      { component: 'QInput', props: {}, path: '/age' }
    ])
  })
  it('keeps the other field options and replaces a declared path', () => {
    const schema = { properties: { name: { field: { component: 'QInput', path: '/other', dense: true } } } }
    expect(formSchema.getFields(schema)).toEqual([{ component: 'QInput', dense: true, path: '/name', props: {} }])
  })
  it('extracts custom messages as field metadata and omits them from the validation schema', () => {
    const messages = { required: 'Enter a name', minLength: 'form.nameTooShort' }
    const schema = deepFreeze({ properties: { name: { type: 'string', field: { component: 'QInput', messages } } } })
    expect(formSchema.getFields(schema)).toEqual([{ component: 'QInput', messages, path: '/name', props: {} }])
    expect(formSchema.omitMetadata(schema)).toEqual({ properties: { name: { type: 'string' } } })
  })
  it('collects nested fields with paths relative to the data', () => {
    const schema = {
      type: 'object',
      properties: {
        properties: {
          type: 'object',
          properties: { name: { type: 'string', field: text('Name') } }
        },
        geometry: {
          type: 'object',
          properties: {
            location: {
              type: 'object',
              properties: { altitude: { type: 'number', field: text('Altitude') } }
            }
          }
        }
      }
    }
    expect(getPaths(formSchema.getFields(schema))).toEqual(['/properties/name', '/geometry/location/altitude'])
  })
  it('does not traverse a property that declares a field', () => {
    const schema = {
      properties: {
        address: {
          type: 'object',
          field: { component: 'AddressField' },
          properties: { city: { type: 'string', field: text('City') } }
        }
      }
    }
    expect(getPaths(formSchema.getFields(schema))).toEqual(['/address'])
  })
  it('escapes property names in field paths', () => {
    const schema = {
      properties: {
        'a.b': { field: text('Dot') },
        'a/b': { field: text('Slash') },
        'a~b': { field: text('Tilde') },
        '': { field: text('Empty') },
        'c/d': { properties: { 'e~f': { field: text('Nested') } } }
      }
    }
    expect(getPaths(formSchema.getFields(schema))).toEqual(['/a.b', '/a~1b', '/a~0b', '/', '/c~1d/e~0f'])
  })
  it('orders fields by declaration, depth first', () => {
    const schema = {
      properties: {
        a: { field: text('A') },
        b: {
          properties: {
            d: { field: text('D') },
            c: { field: text('C') }
          }
        },
        e: { field: text('E') }
      }
    }
    expect(getPaths(formSchema.getFields(schema))).toEqual(['/a', '/b/d', '/b/c', '/e'])
  })
  it('follows the JavaScript property order, where integer-like names come first', () => {
    const schema = {
      properties: {
        b: { field: text('B') },
        10: { field: text('Ten') },
        a: { field: text('A') },
        2: { field: text('Two') }
      }
    }
    expect(getPaths(formSchema.getFields(schema))).toEqual(['/2', '/10', '/b', '/a'])
  })
  it('ignores subschemas without fields or properties', () => {
    const schema = {
      properties: {
        flag: true,
        empty: null,
        title: { type: 'string' },
        disabled: { type: 'string', field: null },
        list: { type: 'array', items: { properties: { name: { field: text('Name') } } } },
        invalid: { properties: [{ field: text('Item') }] }
      }
    }
    expect(formSchema.getFields(schema)).toEqual([])
    expect(formSchema.getFields({})).toEqual([])
    expect(formSchema.getFields({ properties: null })).toEqual([])
  })
  it('does not modify the schema', () => {
    const schema = deepFreeze({ properties: { name: { field: text('Name') }, nested: { properties: { age: { field: { component: 'QInput' } } } } } })
    expect(getPaths(formSchema.getFields(schema))).toEqual(['/name', '/nested/age'])
  })
  it('asserts that fields are objects with a component', () => {
    expect(() => formSchema.getFields({ properties: { name: { field: 'QInput' } } })).toThrow(new AssertionError("Invalid field at '/name'"))
    expect(() => formSchema.getFields({ properties: { name: { field: {} } } })).toThrow(new AssertionError("Missing component at '/name'"))
    expect(() => formSchema.getFields({ properties: { 'a/b': { field: { component: 1 } } } })).toThrow(new AssertionError("Missing component at '/a~1b'"))
  })
})

describe('formSchema.getGroups', () => {
  const schema = {
    properties: {
      a: { field: text('A') },
      b: { field: text('B') },
      c: { field: text('C') },
      d: { field: text('D') }
    }
  }
  const fields = formSchema.getFields(schema)
  it('returns every field as ungrouped when no group is declared', () => {
    expect(formSchema.getGroups(schema, fields)).toEqual({ groups: [], ungrouped: fields })
    expect(formSchema.getGroups({ ...schema, groups: [] }, fields)).toEqual({ groups: [], ungrouped: fields })
  })
  it('orders groups by declaration and their fields as listed', () => {
    const groups = [
      { label: 'Second', fields: ['/d', '/b'] },
      { label: 'First', icon: 'las la-star', fields: ['/a'] }
    ]
    const result = formSchema.getGroups({ ...schema, groups }, fields)
    expect(result.groups.map(group => group.label)).toEqual(['Second', 'First'])
    expect(result.groups.map(group => getPaths(group.fields))).toEqual([['/d', '/b'], ['/a']])
    expect(result.groups[1]).toEqual({ label: 'First', icon: 'las la-star', fields: [fields[0]] })
  })
  it('keeps the ungrouped fields in schema order', () => {
    const result = formSchema.getGroups({ ...schema, groups: [{ label: 'Group', fields: ['/d', '/b'] }] }, fields)
    expect(getPaths(result.ungrouped)).toEqual(['/a', '/c'])
  })
  it('returns the field objects themselves', () => {
    const result = formSchema.getGroups({ ...schema, groups: [{ label: 'Group', fields: ['/b'] }] }, fields)
    expect(result.groups[0].fields[0]).toBe(fields[1])
    expect(result.ungrouped[0]).toBe(fields[0])
  })
  it('ignores references to missing fields and drops empty groups', () => {
    const groups = [
      { label: 'Missing', fields: ['/missing'] },
      { label: 'Partial', fields: ['/missing', '/c'] },
      { label: 'Empty', fields: [] }
    ]
    const result = formSchema.getGroups({ ...schema, groups }, fields)
    expect(result.groups.map(group => group.label)).toEqual(['Partial'])
    expect(getPaths(result.groups[0].fields)).toEqual(['/c'])
  })
  it('assigns a field to the first group referencing it', () => {
    const groups = [
      { label: 'First', fields: ['/a', '/a'] },
      { label: 'Second', fields: ['/a', '/b'] },
      { label: 'Third', fields: ['/b'] }
    ]
    const result = formSchema.getGroups({ ...schema, groups }, fields)
    expect(result.groups.map(group => [group.label, getPaths(group.fields)])).toEqual([['First', ['/a']], ['Second', ['/b']]])
    expect(getPaths(result.ungrouped)).toEqual(['/c', '/d'])
  })
  it('matches group references against field paths exactly', () => {
    const result = formSchema.getGroups({ ...schema, groups: [{ label: 'Group', fields: ['a', '/b/', '/c'] }] }, fields)
    expect(getPaths(result.groups[0].fields)).toEqual(['/c'])
    expect(getPaths(result.ungrouped)).toEqual(['/a', '/b', '/d'])
  })
  it('matches escaped field paths', () => {
    const escaped = { properties: { 'a/b': { field: text('Slash') }, 'a~b': { field: text('Tilde') } }, groups: [{ label: 'Group', fields: ['/a~0b', '/a~1b'] }] }
    const result = formSchema.getGroups(escaped, formSchema.getFields(escaped))
    expect(getPaths(result.groups[0].fields)).toEqual(['/a~0b', '/a~1b'])
  })
  it('does not modify its inputs', () => {
    const groups = deepFreeze([{ label: 'Group', fields: ['/b', '/a'] }])
    const frozenFields = deepFreeze(formSchema.getFields(schema))
    const result = formSchema.getGroups({ ...schema, groups }, frozenFields)
    expect(getPaths(result.groups[0].fields)).toEqual(['/b', '/a'])
    expect(result.groups[0]).not.toBe(groups[0])
  })
})

describe('formSchema.getFieldErrors', () => {
  const schema = {
    type: 'object',
    required: ['name'],
    minProperties: 1,
    properties: {
      name: { type: 'string', minLength: 3 },
      names: { type: 'string' },
      address: {
        type: 'object',
        required: ['city', 'zip/code'],
        properties: { city: { type: 'string' }, 'zip/code': { type: 'string' } }
      },
      geometry: {
        type: 'object',
        properties: { coordinates: { type: 'array', items: { type: 'number' } } }
      },
      'a.b': { type: 'string' },
      'a/b': { type: 'string' },
      'a~b': { type: 'string' }
    }
  }
  it('returns the errors located at the field', async () => {
    const errors = await getErrors(schema, { name: 'P' })
    expect(formSchema.getFieldErrors(errors, '/name')).toMatchObject([{ instancePath: '/name', keyword: 'minLength' }])
  })
  it('associates required errors with the missing property', async () => {
    const errors = await getErrors(schema, { names: 'x' })
    expect(formSchema.getFieldErrors(errors, '/name')).toMatchObject([{ instancePath: '', keyword: 'required', params: { missingProperty: 'name' } }])
    expect(formSchema.getFieldErrors(errors, '/names')).toEqual([])
  })
  it('associates nested required errors with the missing property', async () => {
    const errors = await getErrors(schema, { name: 'Paris', address: {} })
    expect(formSchema.getFieldErrors(errors, '/address/city')).toMatchObject([{ instancePath: '/address', params: { missingProperty: 'city' } }])
    expect(formSchema.getFieldErrors(errors, '/address/zip~1code')).toMatchObject([{ instancePath: '/address', params: { missingProperty: 'zip/code' } }])
  })
  it('includes the errors of nested values', async () => {
    const errors = await getErrors(schema, { name: 'Paris', geometry: { coordinates: [1, 'x', 'y'] } })
    expect(formSchema.getFieldErrors(errors, '/geometry')).toMatchObject([{ instancePath: '/geometry/coordinates/1' }, { instancePath: '/geometry/coordinates/2' }])
    expect(formSchema.getFieldErrors(errors, '/geometry/coordinates/2')).toMatchObject([{ instancePath: '/geometry/coordinates/2' }])
  })
  it('excludes the errors located at an ancestor of the field', async () => {
    const errors = await getErrors(schema, { name: 'Paris', address: 'Lyon' })
    expect(formSchema.getFieldErrors(errors, '/address')).toMatchObject([{ instancePath: '/address', keyword: 'type' }])
    expect(formSchema.getFieldErrors(errors, '/address/city')).toEqual([])
    const rootErrors = await getErrors(schema, {})
    expect(formSchema.getFieldErrors(rootErrors, '/address')).toEqual([])
  })
  it('matches whole path segments', async () => {
    const errors = await getErrors(schema, { name: 'Paris', names: 1 })
    expect(formSchema.getFieldErrors(errors, '/name')).toEqual([])
    expect(formSchema.getFieldErrors(errors, '/names')).toMatchObject([{ instancePath: '/names' }])
  })
  it('matches property names containing dots, slashes and tildes', async () => {
    const errors = await getErrors(schema, { name: 'Paris', 'a.b': 1, 'a/b': 2, 'a~b': 3 })
    const fields = formSchema.getFields({ properties: { 'a.b': { field: text('Dot') }, 'a/b': { field: text('Slash') }, 'a~b': { field: text('Tilde') } } })
    expect(fields.map(field => formSchema.getFieldErrors(errors, field.path).map(error => error.instancePath))).toEqual([['/a.b'], ['/a~1b'], ['/a~0b']])
  })
  it('returns an empty array without errors', () => {
    expect(formSchema.getFieldErrors([], '/name')).toEqual([])
  })
  it('does not modify the errors', async () => {
    const errors = deepFreeze(await getErrors(schema, {}))
    expect(formSchema.getFieldErrors(errors, '/name')).toHaveLength(1)
  })
  it('updates computed field errors when the errors change', async () => {
    const errors = ref([])
    const fieldErrors = computed(() => formSchema.getFieldErrors(errors.value, '/name'))
    expect(fieldErrors.value).toEqual([])
    errors.value = await getErrors(schema, { name: 'P' })
    expect(fieldErrors.value).toMatchObject([{ keyword: 'minLength' }])
    errors.value = await getErrors(schema, { name: 'Paris' })
    expect(fieldErrors.value).toEqual([])
  })
})

describe('formSchema.omitMetadata', () => {
  it('removes the field metadata of named properties and the root groups', () => {
    const source = deepFreeze({
      type: 'object',
      field: text('Root'),
      properties: {
        name: { type: 'string', minLength: 1, field: text('Name') },
        address: { type: 'object', field: text('Address'), properties: { street: { type: 'string', field: text('Street') } } },
        any: true
      },
      groups: [{ label: 'Group', fields: ['/name'] }]
    })
    expect(formSchema.omitMetadata(source)).toEqual({
      type: 'object',
      properties: {
        name: { type: 'string', minLength: 1 },
        address: { type: 'object', properties: { street: { type: 'string' } } },
        any: true
      }
    })
  })
  it('returns a copy and keeps the keywords outside named properties', () => {
    const source = { type: 'array', items: { field: text('Item') }, $defs: { item: { field: text('Definition') } } }
    const result = formSchema.omitMetadata(source)
    expect(result).toEqual(source)
    expect(result.items).not.toBe(source.items)
  })
  it('produces a schema accepted by validators in strict mode', async () => {
    const source = { type: 'object', properties: { name: { type: 'string', field: text('Name') } }, groups: [] }
    await expect(validate(formSchema.omitMetadata(source))({ name: 'Alice' })).resolves.toEqual({ valid: true, errors: [] })
  })
})

describe('formSchema.projectValues', () => {
  it('copies the values at the given paths', () => {
    const source = deepFreeze({ name: 'Alice', age: 42, address: { street: 'Main street', city: 'Paris', geo: { lat: 1 } } })
    const result = formSchema.projectValues(source, ['/name', '/address/street', '/address/geo'])
    expect(result).toEqual({ name: 'Alice', address: { street: 'Main street', geo: { lat: 1 } } })
    expect(result.address.geo).not.toBe(source.address.geo)
  })
  it('leaves the missing properties missing', () => {
    expect(formSchema.projectValues({ address: {} }, ['/name', '/address/street', '/other/street'])).toEqual({ address: {} })
  })
  it.each([
    [{ address: 'Main street' }, { address: 'Main street' }],
    [{ address: null }, { address: null }],
    [{ address: ['Main street'] }, { address: ['Main street'] }]
  ])('copies the first value that is not a plain object in %j', (source, expected) => {
    expect(formSchema.projectValues(source, ['/address/street'])).toEqual(expected)
  })
  it('keeps null and undefined values', () => {
    const result = formSchema.projectValues({ name: null, note: undefined }, ['/name', '/note'])
    expect(result).toEqual({ name: null, note: undefined })
    expect(Object.hasOwn(result, 'note')).toBe(true)
  })
  it('creates objects for index-like property names', () => {
    const result = formSchema.projectValues({ items: { 0: { label: 'First', value: 1 } } }, ['/items/0/label'])
    expect(result).toEqual({ items: { 0: { label: 'First' } } })
    expect(Array.isArray(result.items)).toBe(false)
  })
  it('supports escaped JSON Pointers', () => {
    expect(formSchema.projectValues({ 'a/b': { '~c': 1, d: 2 } }, ['/a~1b/~0c'])).toEqual({ 'a/b': { '~c': 1 } })
  })
})
