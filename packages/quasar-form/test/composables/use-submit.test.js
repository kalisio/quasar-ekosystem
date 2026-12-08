import { defineComponent, h, isProxy, isReadonly, nextTick, ref, shallowRef, watch } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { AssertionError } from '@kalisio/common-core/predicates'
import { validate as createValidator } from '@kalisio/common-core/operators/validate'
import { setLogger } from '@kalisio/common-core/runtime'
import QeForm from '../../src/components/QeForm.vue'
import { useForm } from '../../src/composables/use-form.js'
import { useSubmit } from '../../src/index.js'

// The real validator, observed so that it can be replaced by a controlled one
vi.mock('@kalisio/common-core/operators/validate', async importOriginal => {
  const actual = await importOriginal()
  return { ...actual, validate: vi.fn(actual.validate) }
})

const VALUES = { name: 'Alice', address: { street: 'Main street', city: 'Lyon' } }

// A field following the Quasar field contract, which displays its label, its value and ! when it is in error
const TestField = defineComponent({
  name: 'TestField',
  props: {
    modelValue: { type: null, default: undefined },
    error: { type: Boolean, default: false },
    errorMessage: { type: String, default: undefined },
    label: { type: String, default: undefined }
  },
  emits: ['update:modelValue'],
  setup: props => () => h('div', { class: 'test-field' }, `${props.label}=${props.modelValue ?? ''}${props.error ? '!' : ''}`)
})

function createSchema () {
  return {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 2, field: { component: 'TestField', props: { label: 'name' } } },
      address: {
        type: 'object',
        properties: {
          street: { type: 'string', field: { component: 'TestField', props: { label: 'street' } } },
          city: { type: 'string', field: { component: 'TestField', props: { label: 'city' } } }
        }
      }
    },
    required: ['name']
  }
}

function createForm (values = VALUES, options) {
  return useForm(createSchema(), values, options)
}

// A page holding a QeForm and its submission through a template ref, as applications do
function mountPage (props, options) {
  const Page = defineComponent({
    setup (_, { expose }) {
      const form = ref()
      const { submit, submitting } = useSubmit(form, options)
      expose({ form, submit, submitting })
      return () => h(QeForm, { ref: form, schema: createSchema(), ...props })
    }
  })
  return mount(Page, { global: { components: { TestField } } })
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

beforeEach(async () => {
  const actual = await vi.importActual('@kalisio/common-core/operators/validate')
  createValidator.mockReset()
  createValidator.mockImplementation(actual.validate)
})

describe('useSubmit options', () => {
  it.each([
    [undefined, { action: () => {} }, 'The form must be a form instance or a template ref to a form'],
    [{}, { action: () => {} }, 'The form must be a form instance or a template ref to a form'],
    [{ validate () {} }, undefined, 'The submission options must be a plain object'],
    [{ validate () {} }, {}, 'The submission action must be a function'],
    [{ validate () {} }, { action: () => {}, before: 'values' }, 'The before hook must be a function'],
    [{ validate () {} }, { action: () => {}, after: true }, 'The after hook must be a function']
  ])('rejects the form %j with the options %j', (form, options, message) => {
    expect(() => useSubmit(form, options)).toThrow(new AssertionError(message))
  })
})

describe('useSubmit', () => {
  it('submits the validated values and returns the result of the action', async () => {
    const form = createForm()
    const action = vi.fn(async values => ({ id: 1, values }))
    const { submit } = useSubmit(form, { action })
    const response = await submit()
    expect(action).toHaveBeenCalledTimes(1)
    const [payload] = action.mock.calls[0]
    expect(payload).toEqual(VALUES)
    expect([isProxy(payload), payload === form.values]).toEqual([false, false])
    expect(response).toEqual({ id: 1, values: payload })
  })
  it('submits only the selected values with a field selection', async () => {
    const action = vi.fn()
    const { submit } = useSubmit(createForm(VALUES, { fields: ['/name', '/address/city'] }), { action })
    await submit()
    expect(action.mock.calls[0][0]).toEqual({ name: 'Alice', address: { city: 'Lyon' } })
  })
  it('accepts a ref to a form instance', async () => {
    const action = vi.fn()
    const { submit } = useSubmit(shallowRef(createForm()), { action })
    await submit()
    expect(action.mock.calls[0][0]).toEqual(VALUES)
  })
  it('runs before, action and after in order', async () => {
    const calls = []
    const { submit } = useSubmit(createForm(), {
      before: values => { calls.push(['before', values.name]); return { profile: values } },
      action: payload => { calls.push(['action', payload.profile.name]); return 'saved' },
      after: response => { calls.push(['after', response]) }
    })
    expect(await submit()).toBe('saved')
    expect(calls).toEqual([['before', 'Alice'], ['action', 'Alice'], ['after', 'saved']])
  })
  it.each([
    ['synchronous', hook => hook],
    ['asynchronous', hook => async value => hook(value)]
  ])('supports %s hooks', async (kind, wrap) => {
    const before = vi.fn(wrap(values => ({ ...values, name: values.name.toUpperCase() })))
    const action = vi.fn(wrap(payload => `saved ${payload.name}`))
    const after = vi.fn(wrap(() => 'ignored'))
    const { submit } = useSubmit(createForm(), { before, action, after })
    expect(await submit()).toBe('saved ALICE')
    expect([before.mock.calls[0][0], action.mock.calls[0][0].name, after.mock.calls[0][0]]).toEqual([VALUES, 'ALICE', 'saved ALICE'])
  })
  it('does not submit an invalid form', async () => {
    const form = createForm({ name: 'A' })
    const before = vi.fn()
    const action = vi.fn()
    const { submit, submitting } = useSubmit(form, { before, action })
    expect(await submit()).toBeUndefined()
    expect([before.mock.calls.length, action.mock.calls.length, form.valid.value, submitting.value]).toEqual([0, 0, false, false])
  })
  it('does not submit a validation made obsolete by a change', async () => {
    const pending = controlValidators()
    const form = createForm()
    const action = vi.fn()
    const { submit, submitting } = useSubmit(form, { action })
    const submission = submit()
    // The validation starts after a microtask
    await flushPromises()
    expect(pending).toHaveLength(1)
    await form.setValue('/name', 'Bob')
    pending[0].resolve({ valid: true, errors: [] })
    expect(await submission).toBeUndefined()
    expect([action.mock.calls.length, submitting.value]).toEqual([0, false])
  })
  it('keeps the validated values while the submission runs', async () => {
    const form = createForm()
    const sent = Promise.withResolvers()
    const action = vi.fn(async payload => { await sent.promise; return payload })
    const { submit } = useSubmit(form, { before: values => values, action })
    const submission = submit()
    await flushPromises()
    await form.setValue('/name', 'Bob')
    await form.setValue('/address/city', 'Paris')
    sent.resolve()
    expect(await submission).toEqual(VALUES)
    expect(form.values).toEqual({ name: 'Bob', address: { street: 'Main street', city: 'Paris' } })
  })
  it('passes the validator snapshot to before after queued handler changes', async () => {
    const pending = controlValidators()
    const handler = Promise.withResolvers()
    const preparation = Promise.withResolvers()
    const form = createForm(VALUES, {
      fields: ['/address/city'],
      handlers: {
        '/name': async ({ setValue }) => {
          await handler.promise
          await setValue('/address/city', 'Paris')
        }
      }
    })
    const before = vi.fn(async values => {
      await preparation.promise
      values.address.city = values.address.city.toUpperCase()
      return values
    })
    const action = vi.fn(values => values)
    const { submit, submitting } = useSubmit(form, { before, action })
    const change = form.setValue('/name', 'Bob')
    const submission = submit()
    await flushPromises()
    expect([pending.length, before.mock.calls.length, submitting.value]).toEqual([0, 0, true])
    handler.resolve()
    await change
    await flushPromises()
    expect(pending[0].data).toEqual({ address: { city: 'Paris' } })
    pending[0].data.address.city = 'paris'
    pending[0].resolve({ valid: true, errors: [] })
    await flushPromises()
    expect(before.mock.calls[0][0]).toBe(pending[0].data)
    await form.setValue('/address/city', 'Nice')
    expect(before.mock.calls[0][0]).toEqual({ address: { city: 'paris' } })
    expect(action).not.toHaveBeenCalled()
    preparation.resolve()
    expect(await submission).toEqual({ address: { city: 'PARIS' } })
    expect(form.values.address.city).toBe('Nice')
  })
  it('keeps the action rejection when a synchronous watcher throws during cleanup', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const report = vi.fn()
    setLogger(() => ({ error: report }))
    const error = new Error('action failure')
    const observerError = new Error('observer failure')
    const action = vi.fn(() => { throw error })
    const { submit, submitting } = useSubmit(createForm(), { action })
    const stop = watch(submitting, value => { if (!value) throw observerError }, { flush: 'sync' })
    const failed = submit()
    await expect(failed).rejects.toBe(error)
    expect([submitting.value, report.mock.calls]).toEqual([false, [[observerError, 'submitting']]])
    const retry = submit()
    expect(retry).not.toBe(failed)
    await expect(retry).rejects.toBe(error)
    expect([action.mock.calls.length, report.mock.calls.length, submitting.value]).toEqual([2, 2, false])
    stop()
    setLogger()
    warn.mockRestore()
  })
  it('keeps the action result when a synchronous watcher throws during cleanup', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const report = vi.fn()
    setLogger(() => ({ error: report }))
    const observerError = new Error('observer failure')
    const { submit, submitting } = useSubmit(createForm(), { action: () => 'saved' })
    const stop = watch(submitting, value => { if (!value) throw observerError }, { flush: 'sync' })
    expect(await submit()).toBe('saved')
    expect([submitting.value, report.mock.calls]).toEqual([false, [[observerError, 'submitting']]])
    stop()
    setLogger()
    warn.mockRestore()
  })
  it('submits when a synchronous watcher throws as the submission starts', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const report = vi.fn()
    setLogger(() => ({ error: report }))
    const observerError = new Error('observer failure')
    const action = vi.fn(() => 'saved')
    const { submit, submitting } = useSubmit(createForm(), { action })
    const stop = watch(submitting, value => { if (value) throw observerError }, { flush: 'sync' })
    const submission = submit()
    expect([submitting.value, report.mock.calls, submit() === submission]).toEqual([true, [[observerError, 'submitting']], true])
    expect(await submission).toBe('saved')
    expect([action.mock.calls.length, report.mock.calls.length, submitting.value]).toEqual([1, 1, false])
    stop()
    setLogger()
    warn.mockRestore()
  })
  it('keeps the submission outcome when the logger throws while reporting an observer error', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const report = vi.fn(() => { throw new Error('logger failure') })
    setLogger(() => ({ error: report }))
    const observerError = new Error('observer failure')
    const action = vi.fn(() => 'saved')
    const { submit, submitting } = useSubmit(createForm(), { action })
    const stop = watch(submitting, () => { throw observerError }, { flush: 'sync' })
    const submission = submit()
    expect(submitting.value).toBe(true)
    expect(await submission).toBe('saved')
    expect([submitting.value, report.mock.calls]).toEqual([false, [[observerError, 'submitting'], [observerError, 'submitting']]])
    const next = submit()
    expect(next).not.toBe(submission)
    expect(await next).toBe('saved')
    expect([action.mock.calls.length, report.mock.calls.length, submitting.value]).toEqual([2, 4, false])
    stop()
    setLogger()
    warn.mockRestore()
  })
  it('shares the running submission instead of queueing another one', async () => {
    const sent = Promise.withResolvers()
    const action = vi.fn(() => sent.promise)
    const { submit, submitting } = useSubmit(createForm(), { action })
    const first = submit()
    const second = submit()
    expect([second === first, submitting.value]).toEqual([true, true])
    await flushPromises()
    sent.resolve('saved')
    expect(await Promise.all([first, second])).toEqual(['saved', 'saved'])
    expect([action.mock.calls.length, submitting.value]).toEqual([1, false])
    const third = submit()
    expect(third).not.toBe(first)
    expect(await third).toBe('saved')
    expect(action).toHaveBeenCalledTimes(2)
  })
  it('shares the submission with a request made by a synchronous watcher of the submitting state', async () => {
    const form = createForm()
    const validate = vi.spyOn(form, 'validate')
    const action = vi.fn(() => 'saved')
    const { submit, submitting } = useSubmit(form, { action })
    const requests = []
    const stop = watch(submitting, value => { if (value) requests.push(submit()) }, { flush: 'sync' })
    const submission = submit()
    expect([requests.length, requests[0] === submission, validate.mock.calls.length]).toEqual([1, true, 0])
    expect(await submission).toBe('saved')
    expect([action.mock.calls.length, validate.mock.calls.length, submitting.value]).toEqual([1, 1, false])
    stop()
  })
  it('starts a new submission from a synchronous watcher of the end of the previous one', async () => {
    const action = vi.fn(() => 'saved')
    const { submit, submitting } = useSubmit(createForm(), { action })
    const requests = []
    const stop = watch(submitting, value => { if (!value && requests.length === 1) requests.push(submit()) }, { flush: 'sync' })
    requests.push(submit())
    expect(await requests[0]).toBe('saved')
    expect([requests.length, requests[1] === requests[0], submitting.value]).toEqual([2, false, true])
    expect(await requests[1]).toBe('saved')
    expect([action.mock.calls.length, submitting.value]).toEqual([2, false])
    stop()
  })
  it('exposes the submitting state as read-only', async () => {
    const { submit, submitting } = useSubmit(createForm(), { action: () => {} })
    expect([submitting.value, isReadonly(submitting)]).toEqual([false, true])
    const submission = submit()
    expect(submitting.value).toBe(true)
    await submission
    expect(submitting.value).toBe(false)
  })
  it.each([
    ['validation', [0, 0, 0]],
    ['before', [1, 0, 0]],
    ['action', [1, 1, 0]],
    ['after', [1, 1, 1]]
  ])('propagates the errors of the %s and restores the submitting state', async (stage, calls) => {
    const error = new Error(`${stage} failure`)
    if (stage === 'validation') createValidator.mockImplementation(() => () => Promise.reject(error))
    const hooks = {
      before: vi.fn(values => { if (stage === 'before') throw error; return values }),
      action: vi.fn(async () => { if (stage === 'action') throw error; return 'saved' }),
      after: vi.fn(async () => { if (stage === 'after') throw error })
    }
    const { submit, submitting } = useSubmit(createForm(), hooks)
    const failed = submit()
    await expect(failed).rejects.toBe(error)
    expect(submitting.value).toBe(false)
    expect([hooks.before, hooks.action, hooks.after].map(hook => hook.mock.calls.length)).toEqual(calls)
    const retry = submit()
    expect(retry).not.toBe(failed)
    await expect(retry).rejects.toBe(error)
  })
  it('requires the form of a template ref to be mounted', async () => {
    const { submit, submitting } = useSubmit(ref(), { action: () => {} })
    await expect(submit()).rejects.toThrow(new AssertionError('The form to submit is not available'))
    expect(submitting.value).toBe(false)
  })
})

describe('useSubmit with QeForm', () => {
  it('submits the values validated by QeForm', async () => {
    const action = vi.fn(values => values)
    const wrapper = mountPage({ values: VALUES }, { action })
    expect(await wrapper.vm.submit()).toEqual(VALUES)
    expect(action).toHaveBeenCalledTimes(1)
  })
  it('does not submit an invalid QeForm, which displays its errors', async () => {
    const action = vi.fn()
    const wrapper = mountPage({ values: { name: 'A' } }, { action })
    expect(await wrapper.vm.submit()).toBeUndefined()
    await nextTick()
    expect([action.mock.calls.length, wrapper.find('.test-field').text()]).toEqual([0, 'name=A!'])
  })
  it('submits only the fields selected in QeForm', async () => {
    const action = vi.fn()
    const wrapper = mountPage({ values: VALUES, fields: ['/address'] }, { action })
    await wrapper.vm.submit()
    expect(action.mock.calls[0][0]).toEqual({ address: { street: 'Main street', city: 'Lyon' } })
  })
  it('retries when an obsolete validator rejects after a change', async () => {
    const pending = controlValidators()
    const action = vi.fn(values => values)
    const wrapper = mountPage({ values: VALUES }, { action })
    const submission = wrapper.vm.submit()
    await flushPromises()
    await wrapper.vm.form.setValue('/name', 'Bob')
    pending[0].reject(new Error('obsolete validation failure'))
    await flushPromises()
    expect([pending.length, action.mock.calls.length, wrapper.vm.submitting]).toEqual([2, 0, true])
    pending[1].resolve({ valid: true, errors: [] })
    expect(await submission).toEqual({ ...VALUES, name: 'Bob' })
    expect([pending[1].data, action.mock.calls.length]).toEqual([{ ...VALUES, name: 'Bob' }, 1])
    wrapper.unmount()
  })
  it('rejects when the validator of a current validation rejects', async () => {
    const pending = controlValidators()
    const action = vi.fn()
    const wrapper = mountPage({ values: VALUES }, { action })
    const submission = wrapper.vm.submit()
    await flushPromises()
    pending[0].reject(new Error('current validation failure'))
    await expect(submission).rejects.toThrow('current validation failure')
    expect([pending.length, action.mock.calls.length, wrapper.vm.submitting]).toEqual([1, 0, false])
    wrapper.unmount()
  })
  it('does not submit when unmount cancels the validation', async () => {
    const pending = controlValidators()
    const action = vi.fn()
    const wrapper = mountPage({ values: VALUES }, { action })
    const submission = wrapper.vm.submit()
    await flushPromises()
    wrapper.unmount()
    expect(await submission).toBeUndefined()
    expect(action).not.toHaveBeenCalled()
    pending[0].resolve({ valid: true, errors: [] })
  })
  it.each(['reset', 'unmount'])('finishes the running action and after hook following %s', async operation => {
    const sent = Promise.withResolvers()
    const processed = Promise.withResolvers()
    const action = vi.fn(() => sent.promise)
    const after = vi.fn(() => processed.promise)
    const wrapper = mountPage({ values: VALUES }, { action, after })
    const submission = wrapper.vm.submit()
    await flushPromises()
    expect(action).toHaveBeenCalledWith(VALUES)
    if (operation === 'reset') await wrapper.vm.form.reset()
    else wrapper.unmount()
    sent.resolve('saved')
    await flushPromises()
    expect(after).toHaveBeenCalledWith('saved')
    expect(wrapper.vm.submitting).toBe(true)
    processed.resolve()
    expect(await submission).toBe('saved')
    expect(wrapper.vm.submitting).toBe(false)
    if (operation === 'reset') wrapper.unmount()
  })
  it('does not submit when a reset cancels the validation', async () => {
    const pending = controlValidators()
    const action = vi.fn()
    const wrapper = mountPage({ values: VALUES }, { action })
    const submission = wrapper.vm.submit()
    await flushPromises()
    await wrapper.vm.form.reset()
    expect(await submission).toBeUndefined()
    expect([action.mock.calls.length, wrapper.vm.submitting]).toEqual([0, false])
    pending[0].resolve({ valid: true, errors: [] })
    wrapper.unmount()
  })
})
