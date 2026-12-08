import { computed, isProxy, isReadonly, watch } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { AssertionError } from '@kalisio/common-core/predicates'
import { validate as createValidator } from '@kalisio/common-core/operators/validate'
import { useForm } from '../../src/composables/use-form.js'

// The real validator, observed so that compilations can be counted or replaced by a controlled one
vi.mock('@kalisio/common-core/operators/validate', async importOriginal => {
  const actual = await importOriginal()
  return { ...actual, validate: vi.fn(actual.validate) }
})

const VALID = { valid: true, errors: [] }

function field (component = 'QInput', props) {
  return props === undefined ? { component } : { component, props }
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

// Validators whose results are resolved by the test, in the order of the validations
function controlValidators () {
  const pending = []
  createValidator.mockImplementation(() => data => {
    const deferred = Promise.withResolvers()
    pending.push({ data, ...deferred })
    return deferred.promise
  })
  return pending
}

function createSchema () {
  return {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 2, field: field('QInput', { label: 'Name' }) },
      country: { type: 'string', field: field('QSelect', { label: 'Country', options: ['FR', 'DE'] }) },
      city: { type: 'string', field: field('QSelect', { label: 'City', options: [] }) },
      quantity: { type: 'number', default: 1, field: field('QInput') },
      address: {
        type: 'object',
        properties: {
          street: { type: 'string', field: field('QInput', { dense: true }) },
          postcode: { type: 'string', field: field('QInput') }
        }
      },
      'a/b': { type: 'string', field: field('QInput') },
      any: true
    },
    groups: [{ label: 'Location', fields: ['/country', '/city'] }]
  }
}

beforeEach(async () => {
  const actual = await vi.importActual('@kalisio/common-core/operators/validate')
  createValidator.mockReset()
  createValidator.mockImplementation(actual.validate)
})

describe('useForm initialization', () => {
  it.each([
    [[null, {}, {}], 'The form schema must be a plain object'],
    [[{}, 'values', {}], 'The initial form values must be a plain object'],
    [[{}, {}, null], 'The form options must be a plain object'],
    [[{}, {}, { fields: ['name'] }], 'The selected fields must be an array of JSON Pointers'],
    [[{}, {}, { fields: '/name' }], 'The selected fields must be an array of JSON Pointers'],
    [[{ properties: { a: { field: field() } } }, {}, { fields: ['/missing'] }], "No field at '/missing'"],
    [[{}, {}, { handlers: [] }], 'The change handlers must be a plain object'],
    [[{}, {}, { handlers: { a: () => {} } }], "The change handler path 'a' must be a JSON Pointer"],
    [[{}, {}, { handlers: { '/a': 'handler' } }], "The change handler for '/a' must be a function"]
  ])('rejects invalid arguments %#', (args, message) => {
    expect(() => useForm(...args)).toThrow(message)
  })
  it('applies the defaults to a copy of the initial values', () => {
    const initialValues = deepFreeze({ name: 'Alice', address: {} })
    const form = useForm(createSchema(), initialValues)
    expect(form.values).toEqual({ name: 'Alice', quantity: 1, address: {} })
    expect(initialValues).toEqual({ name: 'Alice', address: {} })
  })
  it.each([[undefined], [null]])('starts from the defaults without initial values (%s)', initialValues => {
    expect(useForm(createSchema(), initialValues).values).toEqual({ quantity: 1 })
  })
  it('lists the fields, the groups and the ungrouped fields', () => {
    const form = useForm(createSchema(), {})
    expect(getPaths(form.fields)).toEqual(['/name', '/country', '/city', '/quantity', '/address/street', '/address/postcode', '/a~1b'])
    expect(form.groups.map(group => [group.label, getPaths(group.fields)])).toEqual([['Location', ['/country', '/city']]])
    expect(getPaths(form.ungrouped)).toEqual(['/name', '/quantity', '/address/street', '/address/postcode', '/a~1b'])
    expect(form.groups[0].fields[0]).toBe(form.fields[1])
    expect(form.ungrouped[0]).toBe(form.fields[0])
  })
  it('completes the field objects with their path and default props', () => {
    const form = useForm(createSchema(), {})
    expect(form.fields[3]).toEqual({ component: 'QInput', path: '/quantity', props: {} })
    expect(form.fields[0]).toEqual({ component: 'QInput', props: { label: 'Name' }, path: '/name' })
  })
  it('selects fields by their path or the path of a parent property', () => {
    const form = useForm(createSchema(), {}, { fields: ['/name', '/address'] })
    expect(getPaths(form.fields)).toEqual(['/name', '/address/street', '/address/postcode'])
    expect(form.groups).toEqual([])
    expect(Object.keys(form.effectiveSchema.properties)).toEqual(['name', 'address'])
  })
  it('keeps the caller schema untouched', async () => {
    const source = deepFreeze(createSchema())
    const form = useForm(source, {})
    await form.patchSchema('/city', { enum: ['Paris'], field: { props: { options: ['Paris'] } } })
    await form.setValue('/city', 'Paris')
    expect(source).toEqual(createSchema())
    expect(form.getSchema('/city').field).not.toBe(source.properties.city.field)
  })
  it('compiles the effective validation schema, without UI metadata', () => {
    const form = useForm(createSchema(), {}, { fields: ['/name'] })
    expect(createValidator).toHaveBeenCalledTimes(1)
    expect(createValidator).toHaveBeenCalledWith(form.effectiveSchema)
    expect(form.effectiveSchema).toEqual({ type: 'object', properties: { name: { type: 'string', minLength: 2 } } })
  })
})

describe('useForm values', () => {
  it('exposes read-only values', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const form = useForm(createSchema(), { name: 'Alice' })
    form.values.name = 'Bob'
    expect(form.values.name).toBe('Alice')
    expect(isReadonly(form.values)).toBe(true)
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })
  it('applies a change once its operation runs', async () => {
    const form = useForm(createSchema(), { name: 'Alice' })
    const change = form.setValue('/name', 'Bob')
    expect(form.getValue('/name')).toBe('Alice')
    expect(form.loading.value).toBe(true)
    await change
    expect(form.getValue('/name')).toBe('Bob')
    expect(form.loading.value).toBe(false)
  })
  it('supports escaped JSON Pointers', async () => {
    const form = useForm(createSchema(), {})
    await form.setValue('/a~1b', 'value')
    expect(form.values['a/b']).toBe('value')
    expect(form.getValue('/a~1b')).toBe('value')
  })
  it('creates a property holding undefined', async () => {
    const form = useForm(createSchema(), {})
    await form.setValue('/name', undefined)
    expect(Object.hasOwn(form.values, 'name')).toBe(true)
  })
  it('copies the written values', async () => {
    const form = useForm(createSchema(), {})
    const address = { street: 'Main street' }
    await form.setValue('/address', address)
    address.street = 'Other street'
    expect(form.values.address).toEqual({ street: 'Main street' })
  })
  it('ignores a change to an equal value', async () => {
    const handler = vi.fn()
    const form = useForm(createSchema(), { address: { street: 'Main street' } }, { handlers: { '/address': handler } })
    await form.validate()
    await form.setValue('/address', { street: 'Main street' })
    expect(handler).not.toHaveBeenCalled()
    expect(form.valid.value).toBe(true)
  })
  it('rejects malformed paths', async () => {
    const form = useForm(createSchema(), {})
    await expect(form.setValue('a..b', 1)).rejects.toThrow(TypeError)
  })
})

describe('useForm validation', () => {
  it('does not validate on creation', () => {
    const form = useForm(createSchema(), { name: 'A' })
    expect([form.valid.value, form.errors.value, form.validating.value]).toEqual([undefined, [], false])
  })
  it('validates the model and publishes the results', async () => {
    const form = useForm(createSchema(), { name: 'A' })
    const result = await form.validate()
    expect(result.valid).toBe(false)
    expect(form.valid.value).toBe(false)
    expect(form.errors.value.map(error => error.instancePath)).toEqual(['/name'])
    expect(form.getErrors('/name').map(error => error.keyword)).toEqual(['minLength'])
    expect(form.getErrors('/city')).toEqual([])
  })
  it('exposes read-only errors', async () => {
    const form = useForm(createSchema(), { name: 'A' })
    await form.validate()
    expect(isReadonly(form.errors.value)).toBe(true)
    expect(isReadonly(form.getErrors('/name'))).toBe(true)
    expect(isReadonly(form.getErrors('/name')[0])).toBe(true)
  })
  it('validates only the values of the selected fields', async () => {
    const source = createSchema()
    source.properties.address.additionalProperties = false
    const form = useForm(source, { name: 'A', address: { street: 'Main street', postcode: 1, other: true } }, { fields: ['/address/street'] })
    expect(await form.validate()).toEqual({ ...VALID, values: { address: { street: 'Main street' } } })
  })
  it('invalidates the results when a value changes', async () => {
    const form = useForm(createSchema(), { name: 'A' })
    await form.validate()
    await form.setValue('/name', 'Alice')
    expect([form.valid.value, form.errors.value]).toEqual([undefined, []])
  })
  it('waits for the queued operations before validating', async () => {
    const gate = Promise.withResolvers()
    const form = useForm(createSchema(), { name: 'A' }, { handlers: { '/country': async ({ setValue }) => { await gate.promise; await setValue('/name', 'Alice') } } })
    form.setValue('/country', 'FR')
    const validation = form.validate()
    await flushPromises()
    expect(form.validating.value).toBe(false)
    gate.resolve()
    expect(await validation).toEqual({ ...VALID, values: { name: 'Alice', country: 'FR', quantity: 1 } })
    expect(form.values).toEqual({ name: 'Alice', country: 'FR', quantity: 1 })
  })
  it('takes the snapshot synchronously when no operation is queued', () => {
    const pending = controlValidators()
    const form = useForm(createSchema(), { name: 'A' })
    form.validate()
    form.setValue('/name', 'Alice')
    expect(pending[0].data).toEqual({ name: 'A', quantity: 1 })
  })
  it('returns the values received by the validator with the result', async () => {
    const pending = controlValidators()
    const form = useForm(createSchema(), { name: 'Alice', address: { street: 'Main street' } })
    const validation = form.validate()
    pending[0].resolve(VALID)
    const result = await validation
    expect(result).toEqual({ ...VALID, values: { name: 'Alice', address: { street: 'Main street' }, quantity: 1 } })
    expect(result.values).toBe(pending[0].data)
  })
  it('returns validated values independent of the model', async () => {
    const form = useForm(createSchema(), { name: 'Alice', address: { street: 'Main street' } })
    const { values } = await form.validate()
    expect(isProxy(values)).toBe(false)
    await form.setValue('/address/street', 'Other street')
    expect(values.address.street).toBe('Main street')
    values.name = 'Bob'
    values.address.postcode = '31000'
    expect(form.values).toEqual({ name: 'Alice', address: { street: 'Other street' }, quantity: 1 })
  })
  it('returns the projected values with a field selection', async () => {
    const form = useForm(createSchema(), { name: 'Alice', country: 'FR', address: { street: 'Main street', postcode: '31000' } }, { fields: ['/name', '/address/postcode'] })
    const result = await form.validate()
    expect(result.values).toEqual({ name: 'Alice', address: { postcode: '31000' } })
    expect(result.values).not.toHaveProperty('quantity')
  })
  it('returns undefined for a validation made obsolete by a change', async () => {
    const pending = controlValidators()
    const form = useForm(createSchema(), { name: 'A' })
    const validation = form.validate()
    await form.setValue('/name', 'Alice')
    pending[0].resolve(VALID)
    expect(await validation).toBeUndefined()
    expect(form.valid.value).toBeUndefined()
  })
  it('returns undefined when an operation is queued at publication', async () => {
    const pending = controlValidators()
    const form = useForm(createSchema(), { name: 'A' })
    const validation = form.validate()
    pending[0].resolve(VALID)
    form.setValue('/name', 'A')
    form.setValue('/name', 'Alice')
    expect(await validation).toBeUndefined()
    expect(form.valid.value).toBeUndefined()
  })
  it('makes running validations obsolete with resetValidation()', async () => {
    const pending = controlValidators()
    const form = useForm(createSchema(), {})
    const validation = form.validate()
    form.resetValidation()
    pending[0].resolve(VALID)
    expect(await validation).toBeUndefined()
    expect([form.valid.value, form.validating.value]).toEqual([undefined, false])
  })
  it.each([
    ['a change', form => form.setValue('/name', 'Alice')],
    ['resetValidation()', form => form.resetValidation()]
  ])('ignores the validator rejection of a validation made obsolete by %s', async (cause, makeObsolete) => {
    const pending = controlValidators()
    const form = useForm(createSchema(), { name: 'A' })
    const validation = form.validate()
    await makeObsolete(form)
    pending[0].reject(new Error('Validator failure'))
    expect(await validation).toBeUndefined()
    expect([form.valid.value, form.validating.value]).toEqual([undefined, false])
  })
  it('ignores the validator rejection when an operation is queued at publication', async () => {
    const pending = controlValidators()
    const form = useForm(createSchema(), { name: 'A' })
    const validation = form.validate()
    pending[0].reject(new Error('Validator failure'))
    form.setValue('/name', 'A')
    form.setValue('/name', 'Alice')
    expect(await validation).toBeUndefined()
    expect(form.valid.value).toBeUndefined()
  })
  it('restores the validation state after a validator failure', async () => {
    const pending = controlValidators()
    const form = useForm(createSchema(), {})
    const validation = form.validate()
    expect(form.validating.value).toBe(true)
    pending[0].reject(new Error('Validator failure'))
    await expect(validation).rejects.toThrow('Validator failure')
    expect(form.validating.value).toBe(false)
  })
  it('restores the validation state when a synchronous effect fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const form = useForm(createSchema(), {})
    const stop = watch(form.validating, value => { if (value) throw new Error('Effect failure') }, { flush: 'sync' })
    await expect(form.validate()).rejects.toThrow('Effect failure')
    stop()
    expect(form.validating.value).toBe(false)
    warn.mockRestore()
  })
  it('propagates the failure of a synchronous effect that makes the validation obsolete', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const form = useForm(createSchema(), { name: 'Alice' })
    const stop = watch(form.valid, valid => { if (valid) { form.resetValidation(); throw new Error('Effect failure') } }, { flush: 'sync' })
    await expect(form.validate()).rejects.toThrow('Effect failure')
    stop()
    expect([form.valid.value, form.validating.value]).toEqual([undefined, false])
    warn.mockRestore()
  })
  it('publishes consistent states to synchronous observers', async () => {
    const form = useForm(createSchema(), { name: 'A' })
    const seen = []
    const stop = watch(form.errors, () => seen.push([form.valid.value, form.validating.value]), { flush: 'sync' })
    await form.validate()
    stop()
    expect(seen).toEqual([[false, false]])
  })
  it('does not return a result made obsolete by an effect of its publication', async () => {
    const form = useForm(createSchema(), { name: 'A' })
    let nested
    const stop = watch(form.errors, () => { nested ??= form.validate() }, { flush: 'sync' })
    expect(await form.validate()).toBeUndefined()
    stop()
    expect((await nested).valid).toBe(false)
  })
})

describe('useForm change handlers', () => {
  it('runs the handlers of overlapping paths with their context', async () => {
    const contexts = []
    const form = useForm(createSchema(), { address: { street: 'Main street' } }, {
      handlers: {
        '/address': context => { contexts.push(context) },
        '/address/street': context => { contexts.push(context) },
        '/name': context => { contexts.push(context) }
      }
    })
    await form.setValue('/address/street', 'Other street')
    expect(contexts.map(context => [context.path, context.value, context.previousValue])).toEqual([
      ['/address', { street: 'Other street' }, { street: 'Main street' }],
      ['/address/street', 'Other street', 'Main street']
    ])
    expect(Object.keys(contexts[0])).toEqual(['path', 'value', 'previousValue', 'values', 'getValue', 'getSchema', 'setValue', 'patchSchema'])
    expect(contexts[0].values).toBe(form.values)
  })
  it('processes nested changes before the handler resumes', async () => {
    const order = []
    const form = useForm(createSchema(), {}, {
      handlers: {
        '/country': async ({ setValue }) => { order.push('country'); await setValue('/city', 'Paris'); order.push('country done') },
        '/city': async ({ value }) => { await Promise.resolve(); order.push(`city ${value}`) }
      }
    })
    await form.setValue('/country', 'FR')
    expect(order).toEqual(['country', 'city Paris', 'country done'])
  })
  it('keeps the earliest previous value of a pending handler', async () => {
    const calls = []
    const form = useForm(createSchema(), { address: { street: 'Main street', postcode: '69' } }, {
      handlers: {
        '/address/street': async ({ value, previousValue, setValue }) => { calls.push(`street ${previousValue}→${value}`); await setValue('/address/postcode', '75') },
        '/address/postcode': ({ value, previousValue }) => { calls.push(`postcode ${previousValue}→${value}`) }
      }
    })
    await form.setValue('/address', { street: 'Other street', postcode: '13' })
    expect(calls).toEqual(['street Main street→Other street', 'postcode 69→75'])
  })
  it('skips a pending handler whose value is back to its previous value', async () => {
    const postcode = vi.fn()
    const form = useForm(createSchema(), { address: { street: 'Main street', postcode: '69' } }, {
      handlers: {
        '/address/street': async ({ setValue }) => { await setValue('/address/postcode', '69') },
        '/address/postcode': postcode
      }
    })
    await form.setValue('/address', { street: 'Other street', postcode: '13' })
    expect(postcode).not.toHaveBeenCalled()
    expect(form.values.address).toEqual({ street: 'Other street', postcode: '69' })
  })
  it('serializes external changes in arrival order', async () => {
    const gate = Promise.withResolvers()
    const order = []
    const form = useForm(createSchema(), {}, {
      handlers: {
        '/country': async ({ value }) => { order.push(`country ${value}`); if (value === 'FR') await gate.promise; order.push(`country ${value} done`) },
        '/name': ({ value }) => { order.push(`name ${value}`) }
      }
    })
    const changes = [form.setValue('/country', 'FR'), form.setValue('/name', 'Bob'), form.setValue('/country', 'DE')]
    await flushPromises()
    expect(form.getValue('/name')).toBeUndefined()
    gate.resolve()
    await Promise.all(changes)
    expect(order).toEqual(['country FR', 'country FR done', 'name Bob', 'country DE', 'country DE done'])
  })
  it('detects cycles across asynchronous handlers', async () => {
    const form = useForm(createSchema(), { name: 'A', city: 'A' }, {
      handlers: {
        '/name': async ({ value, setValue }) => { await Promise.resolve(); await setValue('/city', `${value}+`) },
        '/city': async ({ value, setValue }) => { await Promise.resolve(); await setValue('/name', `${value}+`) }
      }
    })
    const error = await form.setValue('/name', 'B').catch(error => error)
    expect(error).toBeInstanceOf(AssertionError)
    expect(error.message).toBe('Circular change handlers: /name → /city → /name')
    expect(form.loading.value).toBe(false)
  })
  it('propagates handler failures and runs the next operations', async () => {
    const form = useForm(createSchema(), {}, { handlers: { '/country': async ({ setValue }) => { await setValue('/city', 'Paris'); throw new Error('Unavailable') } } })
    const failed = form.setValue('/country', 'FR')
    const next = form.setValue('/name', 'Alice')
    await expect(failed).rejects.toThrow('Unavailable')
    await expect(next).resolves.toBeUndefined()
    expect(form.values).toEqual({ country: 'FR', city: 'Paris', name: 'Alice', quantity: 1 })
  })
  it('rejects a second internal change before the first one completes', async () => {
    const form = useForm(createSchema(), {}, { handlers: { '/country': ({ setValue }) => Promise.all([setValue('/city', 'Paris'), setValue('/name', 'Alice')]) } })
    const error = await form.setValue('/country', 'FR').catch(error => error)
    expect(error).toBeInstanceOf(AssertionError)
    expect(error.message).toBe("The change handler for '/country' must await each setValue() or patchSchema() call before the next one")
    expect(form.values).toEqual({ country: 'FR', city: 'Paris', quantity: 1 })
  })
  it('expires the context of a synchronous handler as soon as it returns', async () => {
    const attempts = []
    const form = useForm(createSchema(), {}, {
      handlers: {
        '/country': ({ setValue }) => {
          Promise.resolve().then(() => {
            try { setValue('/city', 'Paris') } catch (error) { attempts.push(error.message) }
          })
        }
      }
    })
    await form.setValue('/country', 'FR')
    expect(attempts).toEqual(["The change handler for '/country' has completed and can no longer change the form"])
    expect(form.getValue('/city')).toBeUndefined()
  })
  it('rejects internal changes once the handler has completed', async () => {
    let context
    const form = useForm(createSchema(), {}, { handlers: { '/country': async current => { context = current } } })
    await form.setValue('/country', 'FR')
    expect(() => context.setValue('/city', 'Paris')).toThrow(AssertionError)
    expect(() => context.patchSchema('/city', { field: { props: { options: [] } } })).toThrow(AssertionError)
    await flushPromises()
    expect(form.getValue('/city')).toBeUndefined()
  })
  it('rejects reentrant internal changes from synchronous effects', async () => {
    let context
    const attempts = []
    const form = useForm(createSchema(), {}, { handlers: { '/country': async current => { context = current; await current.setValue('/city', 'Paris') } } })
    const stop = watch(() => form.values.city, () => {
      try { context.setValue('/name', 'Alice') } catch (error) { attempts.push(error.message) }
    }, { flush: 'sync' })
    await form.setValue('/country', 'FR')
    stop()
    expect(attempts).toEqual(["The change handler for '/country' must await each setValue() or patchSchema() call before the next one"])
    expect(form.getValue('/name')).toBeUndefined()
  })
  it('settles an internal change that was not awaited before the cascade goes on', async () => {
    const gate = Promise.withResolvers()
    const order = []
    const form = useForm(createSchema(), {}, {
      handlers: {
        '/country': ({ setValue }) => { order.push('country'); setValue('/city', 'Paris') },
        '/city': async () => { order.push('city'); await gate.promise; order.push('city done') },
        '/name': () => { order.push('name') }
      }
    })
    const changes = [form.setValue('/country', 'FR'), form.setValue('/name', 'Alice')]
    await flushPromises()
    gate.resolve()
    await Promise.all(changes)
    expect(order).toEqual(['country', 'city', 'city done', 'name'])
  })
  it.each([
    ['before', ({ setValue }) => { setValue('a..b', 1) }, TypeError],
    ['after', ({ setValue }) => { setValue('/city', 'Paris') }, 'City failure']
  ])('fails the cascade with an internal change that was not awaited and fails %s the handler completes', async (_, handler, error) => {
    const form = useForm(createSchema(), {}, { handlers: { '/country': handler, '/city': async () => { await Promise.resolve(); throw new Error('City failure') } } })
    await expect(form.setValue('/country', 'FR')).rejects.toThrow(error)
  })
  it('fails the cascade with the first failed internal change', async () => {
    const form = useForm(createSchema(), {}, {
      handlers: {
        '/country': async ({ setValue }) => {
          await setValue('/city', 'Paris').catch(() => {})
          await setValue('/name', 'Alice').catch(() => {})
        },
        '/city': () => { throw new Error('City failure') },
        '/name': () => { throw new Error('Name failure') }
      }
    })
    await expect(form.setValue('/country', 'FR')).rejects.toThrow('City failure')
    expect(form.values).toEqual({ country: 'FR', city: 'Paris', name: 'Alice', quantity: 1 })
  })
  it('fails the cascade even when the handler catches a failed internal change', async () => {
    const caught = []
    const form = useForm(createSchema(), {}, {
      handlers: {
        '/country': async ({ setValue }) => { try { await setValue('/city', 'Paris') } catch (error) { caught.push(error.message) } },
        '/city': () => { throw new Error('City failure') }
      }
    })
    await expect(form.setValue('/country', 'FR')).rejects.toThrow('City failure')
    expect(caught).toEqual(['City failure'])
  })
  it('reports loading from the first queued operation until the last one completes', async () => {
    const gate = Promise.withResolvers()
    const transitions = []
    const form = useForm(createSchema(), {}, { handlers: { '/country': async () => { await gate.promise; throw new Error('Unavailable') } } })
    const stop = watch(form.loading, value => transitions.push(value), { flush: 'sync' })
    const operations = Promise.allSettled([form.setValue('/country', 'FR'), form.patchSchema('/city', { field: { props: { options: ['Paris'] } } }), form.reset(), form.setValue('/name', 'Alice')])
    gate.resolve()
    const results = await operations
    stop()
    expect(transitions).toEqual([true, false])
    expect(results.map(result => result.status)).toEqual(['rejected', 'fulfilled', 'fulfilled', 'fulfilled'])
    expect(form.values).toEqual({ name: 'Alice', quantity: 1 })
  })
})

describe('useForm schema access', () => {
  it.each([
    ['', 'object'],
    ['/name', 'string'],
    ['/address/street', 'string'],
    ['/a~1b', 'string']
  ])('returns the read-only schema node at %j', (schemaPath, type) => {
    const form = useForm(createSchema(), {})
    const node = form.getSchema(schemaPath)
    expect(node.type).toBe(type)
    expect(isReadonly(node)).toBe(true)
  })
  it.each([['/unknown'], ['/address/unknown'], ['/name/x'], ['/toString']])('rejects the unknown schema path %j', schemaPath => {
    const form = useForm(createSchema(), {})
    expect(() => form.getSchema(schemaPath)).toThrow(RangeError)
    expect(() => form.getSchema(schemaPath)).toThrow(`No schema at '${schemaPath}'`)
  })
  it.each([['name'], ['address.street'], [undefined]])('rejects the schema path %j that is not a canonical JSON Pointer', schemaPath => {
    const form = useForm(createSchema(), {})
    expect(() => form.getSchema(schemaPath)).toThrow(AssertionError)
  })
  it('returns boolean subschemas as is', () => {
    expect(useForm(createSchema(), {}).getSchema('/any')).toBe(true)
  })
  it('keeps the read-only schema nodes untouched', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const form = useForm(createSchema(), {})
    form.getSchema('/name').field.props.label = 'Changed'
    expect(form.getSchema('/name').field.props.label).toBe('Name')
    warn.mockRestore()
  })
  it('returns live nodes that follow the schema patches', async () => {
    const form = useForm(createSchema(), {})
    const options = computed(() => form.getSchema('/city').field.props.options)
    expect(options.value).toEqual([])
    await form.patchSchema('/city', { field: { props: { options: ['Paris'] } } })
    expect(options.value).toEqual(['Paris'])
  })
  it('completes the field metadata of the schema with their path and default props', () => {
    const form = useForm(createSchema(), {})
    expect(form.getSchema('/quantity').field).toEqual({ component: 'QInput', path: '/quantity', props: {} })
    expect(isProxy(form.fields[3])).toBe(true)
  })
})

describe('useForm UI schema patches', () => {
  it('merges field metadata and props recursively', async () => {
    const form = useForm(createSchema(), {})
    await form.patchSchema('/city', { field: { class: 'col-6', props: { options: ['Paris'], dense: true } } })
    expect(form.getSchema('/city').field).toEqual({ component: 'QSelect', props: { label: 'City', options: ['Paris'], dense: true }, path: '/city', class: 'col-6' })
  })
  it('replaces arrays', async () => {
    const form = useForm(createSchema(), {})
    await form.patchSchema('/country', { field: { props: { options: ['IT'] } } })
    expect(form.getSchema('/country').field.props.options).toEqual(['IT'])
  })
  it('applies the patch once the queued operations have completed', async () => {
    const gate = Promise.withResolvers()
    const order = []
    const form = useForm(createSchema(), {}, { handlers: { '/country': async () => { await gate.promise; order.push('cascade') } } })
    const change = form.setValue('/country', 'FR')
    const patching = form.patchSchema('/city', { field: { props: { options: ['Paris'] } } }).then(() => order.push('patch'))
    await flushPromises()
    expect(form.getSchema('/city').field.props.options).toEqual([])
    gate.resolve()
    await Promise.all([change, patching])
    expect(order).toEqual(['cascade', 'patch'])
  })
  it('copies the supplied patch', async () => {
    const form = useForm(createSchema(), {})
    const cities = [{ label: 'Paris' }]
    await form.patchSchema('/city', { field: { props: { options: cities } } })
    cities[0].label = 'Changed'
    cities.push({ label: 'Lyon' })
    expect(form.getSchema('/city').field.props.options).toEqual([{ label: 'Paris' }])
  })
  it.each([
    [{}],
    [{ field: {} }],
    [{ field: { component: 'QSelect', props: { label: 'City' } } }],
    [{ field: { props: { options: [] } } }]
  ])('ignores the ineffective patch %j', async patch => {
    const form = useForm(createSchema(), {})
    const runs = vi.fn()
    const stop = watch(() => form.getSchema('/city').field, runs, { flush: 'sync', deep: true })
    await form.patchSchema('/city', patch)
    stop()
    expect(runs).not.toHaveBeenCalled()
  })
  it('accepts undefined in optional metadata and props', async () => {
    const form = useForm(createSchema(), {})
    await form.patchSchema('/city', { field: { class: undefined, props: { label: undefined, hint: undefined } } })
    const { field: metadata } = form.getSchema('/city')
    expect([Object.hasOwn(metadata, 'class'), metadata.class]).toEqual([true, undefined])
    expect([Object.hasOwn(metadata.props, 'label'), Object.hasOwn(metadata.props, 'hint'), metadata.props.label]).toEqual([true, true, undefined])
  })
  it.each([
    [{ field: undefined }, "The schema patch for '/city' cannot remove field metadata or validation keywords"],
    [{ field: { component: undefined } }, "Missing component at '/city'"],
    [{ field: { component: 3 } }, "Missing component at '/city'"],
    [{ field: { props: undefined } }, "Invalid field props at '/city'"],
    [{ field: { props: ['dense'] } }, "Invalid field props at '/city'"],
    [{ field: { path: '/other' } }, "The schema patch for '/city' cannot change the field path"],
    [{ field: { path: undefined } }, "The schema patch for '/city' cannot change the field path"]
  ])('protects the mandatory field metadata from %j', async (patch, message) => {
    const form = useForm(createSchema(), {})
    await expect(form.patchSchema('/city', patch)).rejects.toThrow(new TypeError(message))
    expect(form.getSchema('/city').field).toEqual({ component: 'QSelect', props: { label: 'City', options: [] }, path: '/city' })
  })
  it('keeps the identity of the field objects, group references and schema nodes', async () => {
    const form = useForm(createSchema(), {})
    const [fields, group, ungrouped, node, props] = [[...form.fields], form.groups[0].fields[1], form.ungrouped[0], form.getSchema('/address'), form.fields[2].props]
    await form.patchSchema('/city', { enum: ['Paris'], field: { component: 'QInput', props: { options: ['Paris'] } } })
    await form.patchSchema('/address', { required: ['street'] })
    expect(form.fields.every((field, index) => field === fields[index])).toBe(true)
    expect(form.groups[0].fields[1]).toBe(group)
    expect(form.ungrouped[0]).toBe(ungrouped)
    expect(form.getSchema('/address')).toBe(node)
    expect(form.fields[2].props).toBe(props)
  })
  it('updates the field objects, which only patches can change', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const form = useForm(createSchema(), {})
    const city = form.fields[2]
    const component = computed(() => city.component)
    await form.patchSchema('/city', { field: { component: 'QInput' } })
    expect(component.value).toBe('QInput')
    city.component = 'QSelect'
    expect(city.component).toBe('QInput')
    expect(isReadonly(city)).toBe(true)
    warn.mockRestore()
  })
  it('patches the schema of unselected fields', async () => {
    const form = useForm(createSchema(), {}, { fields: ['/name'] })
    await form.patchSchema('/city', { field: { props: { label: 'Town' } } })
    expect(form.getSchema('/city').field.props.label).toBe('Town')
    expect(getPaths(form.fields)).toEqual(['/name'])
  })
  it('keeps the validation results and the validator', async () => {
    const form = useForm(createSchema(), { name: 'A' })
    await form.validate()
    const effectiveSchema = form.effectiveSchema
    await form.patchSchema('/name', { field: { props: { label: 'Full name' } } })
    expect(form.valid.value).toBe(false)
    expect(form.effectiveSchema).toBe(effectiveSchema)
    expect(createValidator).toHaveBeenCalledTimes(1)
  })
  it('rejects patches on unknown paths and on properties without field', async () => {
    const form = useForm(createSchema(), {})
    await expect(form.patchSchema('/unknown', { field: {} })).rejects.toThrow(new RangeError("No schema at '/unknown'"))
    await expect(form.patchSchema('/address', { field: field() })).rejects.toThrow(new RangeError("No field at '/address'"))
    await expect(form.patchSchema('', { field: field() })).rejects.toThrow(new RangeError("No field at ''"))
    expect(form.getSchema('/address').field).toBeUndefined()
  })
})

describe('useForm validation schema patches', () => {
  it('updates the constraints of fields, parent objects and the root', async () => {
    const form = useForm(createSchema(), { name: 'Alice', quantity: 150, address: {} })
    await form.patchSchema('/quantity', { maximum: 100 })
    await form.patchSchema('/address', { required: ['postcode'] })
    await form.patchSchema('', { required: ['city'] })
    expect(form.getSchema('/quantity').maximum).toBe(100)
    expect(form.effectiveSchema.properties.address.required).toEqual(['postcode'])
    const { errors } = await form.validate()
    expect(errors.map(error => [error.instancePath, error.keyword])).toHaveLength(3)
    expect(errors.map(error => [error.instancePath, error.keyword])).toEqual(expect.arrayContaining([['', 'required'], ['/quantity', 'maximum'], ['/address', 'required']]))
  })
  it('replaces the value of validation keywords', async () => {
    const source = createSchema()
    source.properties.mode = { const: { a: 1, b: 2 }, enum: [{ a: 1, b: 2 }], field: field() }
    const form = useForm(source, {})
    await form.patchSchema('/mode', { const: { a: 3 }, enum: [{ a: 3 }] })
    expect(form.getSchema('/mode').const).toEqual({ a: 3 })
    expect(form.getSchema('/mode').enum).toEqual([{ a: 3 }])
  })
  it('accepts null as the value of a validation keyword', async () => {
    const form = useForm(createSchema(), { name: 'Alice' })
    await form.patchSchema('/name', { type: ['string', 'null'], const: null })
    expect(form.getSchema('/name').const).toBeNull()
    expect((await form.validate()).errors.map(error => error.keyword)).toEqual(['const'])
  })
  it('applies mixed UI and validation patches', async () => {
    const form = useForm(createSchema(), { city: 'Lyon' })
    await form.patchSchema('/city', { enum: ['Paris'], field: { props: { options: ['Paris'] } } })
    expect(form.getSchema('/city').enum).toEqual(['Paris'])
    expect(form.fields[2].props.options).toEqual(['Paris'])
    expect((await form.validate()).errors.map(error => error.keyword)).toEqual(['enum'])
  })
  it('recompiles the validator only when the effective schema changes', async () => {
    const form = useForm(createSchema(), {}, { fields: ['/name', '/city'] })
    await form.patchSchema('/quantity', { maximum: 10 })
    await form.patchSchema('/city', { field: { props: { options: ['Paris'] } } })
    await form.patchSchema('/name', { minLength: 2 })
    expect(createValidator).toHaveBeenCalledTimes(1)
    await form.patchSchema('/name', { minLength: 3 })
    expect(createValidator).toHaveBeenCalledTimes(2)
    expect(createValidator).toHaveBeenLastCalledWith(form.effectiveSchema)
  })
  it('keeps the validation results for changes outside the effective schema', async () => {
    const form = useForm(createSchema(), { name: 'Alice' }, { fields: ['/name'] })
    await form.validate()
    await form.patchSchema('/quantity', { maximum: 0 })
    expect(form.valid.value).toBe(true)
  })
  it('invalidates the validation results before publishing the schema', async () => {
    const form = useForm(createSchema(), { quantity: 150 })
    await form.validate()
    const seen = []
    const stops = [
      watch(() => form.getSchema('/quantity').maximum, maximum => seen.push(['schema', maximum, form.valid.value]), { flush: 'sync' }),
      watch(() => form.effectiveSchema, effective => seen.push(['effective', effective.properties.quantity.maximum, form.valid.value]), { flush: 'sync' })
    ]
    await form.patchSchema('/quantity', { maximum: 100 })
    stops.forEach(stop => stop())
    expect(seen).toEqual([['schema', 100, undefined], ['effective', 100, undefined]])
  })
  it('makes running validations obsolete and validates with the new validator', async () => {
    const pending = controlValidators()
    const form = useForm(createSchema(), {})
    const validation = form.validate()
    await form.patchSchema('/name', { maxLength: 3 })
    pending[0].resolve(VALID)
    expect(await validation).toBeUndefined()
    const next = form.validate()
    pending[1].resolve(VALID)
    expect(await next).toEqual({ ...VALID, values: { quantity: 1 } })
    expect(createValidator.mock.calls[1][0].properties.name.maxLength).toBe(3)
  })
  it.each([
    ['/address', { properties: { zip: { type: 'string' } } }, new TypeError("The schema patch for '/address' cannot change the schema structure")],
    ['', { groups: [] }, new TypeError("The schema patch for '' cannot change the schema structure")],
    ['/address', JSON.parse('{ "__proto__": { "polluted": true } }'), new TypeError("The schema patch for '/address' cannot change the schema structure")],
    ['/any', { minLength: 1 }, new TypeError("The boolean schema at '/any' cannot be patched")],
    ['/name', { minLength: undefined }, new TypeError("The schema patch for '/name' cannot remove field metadata or validation keywords")],
    ['/name', [], new TypeError("The schema patch for '/name' cannot change the schema structure")]
  ])('rejects the structural change of %j', async (schemaPath, patch, error) => {
    const form = useForm(createSchema(), {})
    const before = JSON.stringify(form.getSchema(''))
    await expect(form.patchSchema(schemaPath, patch)).rejects.toThrow(error)
    expect(JSON.stringify(form.getSchema(''))).toBe(before)
    expect({}.polluted).toBeUndefined()
  })
  it.each([
    ['/quantity', { maximum: 'x' }, /schema is invalid/],
    ['/city', { minLength: -1, field: { props: { label: 'Town' } } }, /schema is invalid/],
    ['/quantity', { maximun: 3 }, /unknown keyword/]
  ])('rejects the invalid schema of %j without changing the form', async (schemaPath, patch, error) => {
    const form = useForm(createSchema(), { name: 'A' })
    await form.validate()
    const [schema, effectiveSchema, errors] = [JSON.stringify(form.getSchema('')), form.effectiveSchema, form.errors.value]
    await expect(form.patchSchema(schemaPath, patch)).rejects.toThrow(error)
    expect(JSON.stringify(form.getSchema(''))).toBe(schema)
    expect(form.effectiveSchema).toBe(effectiveSchema)
    expect([form.valid.value, form.errors.value]).toEqual([false, errors])
    expect((await form.validate()).errors).toEqual(errors)
  })
  it('rejects patches that the field selection cannot project', async () => {
    const form = useForm(createSchema(), { name: 'Alice' }, { fields: ['/name'] })
    await form.validate()
    await expect(form.patchSchema('', { anyOf: [{ required: ['name'] }] })).rejects.toThrow('Unsupported JSON Schema keyword for projection: anyOf')
    expect(form.getSchema('').anyOf).toBeUndefined()
    expect(form.valid.value).toBe(true)
  })
  it('protects the publication from changes of the supplied patch', async () => {
    const form = useForm(createSchema(), { quantity: 50 })
    await form.validate()
    const patch = { maximum: 100, field: { props: { label: 'Quantity' } } }
    const stop = watch(form.valid, () => { patch.maximum = 10; patch.field.props.label = 'Changed' }, { flush: 'sync' })
    await form.patchSchema('/quantity', patch)
    stop()
    expect(form.getSchema('/quantity').maximum).toBe(100)
    expect(form.getSchema('/quantity').field.props.label).toBe('Quantity')
    expect(form.effectiveSchema.properties.quantity.maximum).toBe(100)
  })
  it('changes no value, applies no default and runs no handler', async () => {
    const handler = vi.fn()
    const form = useForm(createSchema(), { address: {} }, { handlers: { '/address': handler, '/name': handler } })
    await form.patchSchema('/address/postcode', { default: '75000', maxLength: 5 })
    await form.patchSchema('/name', { default: 'Alice' })
    expect(form.values).toEqual({ quantity: 1, address: {} })
    expect(handler).not.toHaveBeenCalled()
  })
})

describe('useForm effective schema', () => {
  it('exposes a read-only snapshot replaced when the effective schema changes', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const form = useForm(createSchema(), {})
    const { effectiveSchema } = form
    expect(isReadonly(effectiveSchema)).toBe(true)
    form.effectiveSchema.properties.name.type = 'number'
    expect(form.effectiveSchema.properties.name.type).toBe('string')
    await form.patchSchema('/name', { field: { props: { label: 'Full name' } } })
    expect(form.effectiveSchema).toBe(effectiveSchema)
    await form.patchSchema('/name', { maxLength: 10 })
    expect(form.effectiveSchema).not.toBe(effectiveSchema)
    expect(effectiveSchema.properties.name.maxLength).toBeUndefined()
    warn.mockRestore()
  })
  it('is reactive when read through the form', async () => {
    const form = useForm(createSchema(), {})
    const maxLength = computed(() => form.effectiveSchema.properties.name.maxLength)
    expect(maxLength.value).toBeUndefined()
    await form.patchSchema('/name', { maxLength: 10 })
    expect(maxLength.value).toBe(10)
  })
})

describe('useForm schema patches from handlers', () => {
  it('gives handlers access to the schema', async () => {
    const seen = []
    const form = useForm(createSchema(), {}, {
      handlers: {
        '/country': async ({ value, getSchema, patchSchema, setValue }) => {
          const cities = value === 'DE' ? ['Berlin'] : ['Paris']
          await patchSchema('/city', { enum: cities, field: { props: { options: cities } } })
          seen.push(getSchema('/city').field.props.options)
          await setValue('/city', cities[0])
        }
      }
    })
    await form.setValue('/country', 'DE')
    expect(seen).toEqual([['Berlin']])
    expect(form.values).toEqual({ country: 'DE', city: 'Berlin', quantity: 1 })
    expect(form.getSchema('/city').enum).toEqual(['Berlin'])
    expect((await form.validate()).valid).toBe(true)
  })
  it('applies internal patches within the cascade, before the next operations', async () => {
    const gate = Promise.withResolvers()
    const order = []
    const form = useForm(createSchema(), {}, {
      handlers: { '/country': async ({ patchSchema }) => { await gate.promise; await patchSchema('/city', { field: { props: { options: ['Paris'] } } }); order.push('internal patch') } }
    })
    const change = form.setValue('/country', 'FR')
    const external = form.patchSchema('/city', { field: { props: { options: ['Lyon'] } } }).then(() => order.push('external patch'))
    gate.resolve()
    await Promise.all([change, external])
    expect(order).toEqual(['internal patch', 'external patch'])
    expect(form.getSchema('/city').field.props.options).toEqual(['Lyon'])
  })
  it('fails the cascade with a rejected internal patch', async () => {
    const form = useForm(createSchema(), {}, { handlers: { '/country': async ({ patchSchema }) => { await patchSchema('/city', { properties: {} }) } } })
    await expect(form.setValue('/country', 'FR')).rejects.toThrow("The schema patch for '/city' cannot change the schema structure")
  })
})

describe('useForm reset', () => {
  it('restores the initial values and defaults without running handlers', async () => {
    const handler = vi.fn()
    const form = useForm(createSchema(), { name: 'Alice' }, { handlers: { '/name': handler, '/quantity': handler } })
    await form.setValue('/name', 'Bob')
    await form.setValue('/quantity', 5)
    handler.mockClear()
    await form.reset()
    expect(form.values).toEqual({ name: 'Alice', quantity: 1 })
    expect(handler).not.toHaveBeenCalled()
  })
  it('restores the initial schema, removing the added metadata and keywords', async () => {
    const form = useForm(createSchema(), {})
    const schema = JSON.stringify(form.getSchema(''))
    await form.patchSchema('/city', { enum: ['Paris'], field: { component: 'QInput', class: 'col-6', props: { label: undefined, options: ['Paris'], dense: true } } })
    await form.patchSchema('/address', { required: ['street'] })
    await form.reset()
    expect(JSON.stringify(form.getSchema(''))).toBe(schema)
    expect(Object.hasOwn(form.fields[2], 'class')).toBe(false)
    expect(form.fields[2]).toEqual({ component: 'QSelect', props: { label: 'City', options: [] }, path: '/city' })
  })
  it('restores the initial effective schema and validator without recompilation', async () => {
    const form = useForm(createSchema(), { quantity: 150 })
    const effectiveSchema = form.effectiveSchema
    await form.patchSchema('/quantity', { maximum: 100 })
    expect(createValidator).toHaveBeenCalledTimes(2)
    await form.reset()
    await form.setValue('/quantity', 150)
    expect(form.effectiveSchema).toBe(effectiveSchema)
    expect(createValidator).toHaveBeenCalledTimes(2)
    expect((await form.validate()).valid).toBe(true)
  })
  it('keeps the identity of the values, fields, groups and schema nodes', async () => {
    const form = useForm(createSchema(), {})
    const [values, fields, group, ungrouped, node, props] = [form.values, [...form.fields], form.groups[0].fields[1], form.ungrouped[0], form.getSchema('/address'), form.fields[2].props]
    await form.patchSchema('/city', { field: { props: { options: ['Paris'] } } })
    await form.setValue('/city', 'Paris')
    await form.reset()
    expect(form.values).toBe(values)
    expect(form.fields.every((field, index) => field === fields[index])).toBe(true)
    expect(form.groups[0].fields[1]).toBe(group)
    expect(form.ungrouped[0]).toBe(ungrouped)
    expect(form.getSchema('/address')).toBe(node)
    expect(form.fields[2].props).toBe(props)
  })
  it('restores the unvalidated state and makes running validations obsolete', async () => {
    const pending = controlValidators()
    const form = useForm(createSchema(), {})
    const validation = form.validate()
    await form.reset()
    pending[0].resolve(VALID)
    expect(await validation).toBeUndefined()
    expect([form.valid.value, form.errors.value, form.validating.value]).toEqual([undefined, [], false])
  })
  it('invalidates the validation before the values and schema are restored', async () => {
    const form = useForm(createSchema(), { quantity: 1 })
    await form.patchSchema('/quantity', { maximum: 10 })
    await form.setValue('/quantity', 5)
    await form.validate()
    const seen = []
    const stops = [
      watch(() => form.values.quantity, () => seen.push(['value', form.valid.value]), { flush: 'sync' }),
      watch(() => form.getSchema('/quantity').maximum, () => seen.push(['schema', form.valid.value]), { flush: 'sync' })
    ]
    await form.reset()
    stops.forEach(stop => stop())
    expect(seen.length).toBeGreaterThan(0)
    expect(seen.every(([, valid]) => valid === undefined)).toBe(true)
  })
  it('waits for the running cascade', async () => {
    const gate = Promise.withResolvers()
    const form = useForm(createSchema(), { country: 'FR' }, {
      handlers: { '/country': async ({ patchSchema, setValue }) => { await gate.promise; await patchSchema('/city', { enum: ['Berlin'] }); await setValue('/city', 'Berlin') } }
    })
    const change = form.setValue('/country', 'DE')
    const resetting = form.reset()
    gate.resolve()
    await Promise.all([change, resetting])
    expect(form.values).toEqual({ country: 'FR', quantity: 1 })
    expect(form.getSchema('/city').enum).toBeUndefined()
  })
})
