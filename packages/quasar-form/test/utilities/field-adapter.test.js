import { defineAsyncComponent, defineComponent, h, nextTick } from 'vue'
import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import { QIcon, QInput } from 'quasar'
import { AssertionError } from '@kalisio/common-core/predicates'
import QeForm from '../../src/components/QeForm.vue'
import { ComponentRegistry } from '../../src/models/component-registry.js'
import { fieldAdapter } from '../../src/index.js'

enableAutoUnmount(afterEach)

// A component that knows nothing of the field contract
const Input = defineComponent({
  name: 'Input',
  props: {
    modelValue: { type: null, default: undefined },
    label: { type: String, default: undefined },
    error: { type: Boolean, default: false }
  },
  emits: ['update:modelValue', 'update:loading', 'blur'],
  setup (props, { slots }) {
    return () => h('div', { class: 'input' }, [`${props.label}=${props.modelValue ?? ''}${props.error ? '!' : ''}`, slots.default?.(), slots.hint?.({ text: 'hint' })])
  }
})

function mountField (options, props = {}, slots) {
  const Field = fieldAdapter(options)(Input)
  return mount(Field, { props, slots })
}

describe('fieldAdapter', () => {
  it.each([
    [null, 'options must be a plain object'],
    [[], 'options must be a plain object'],
    [{ props: { label: 'Name' } }, 'props must be a function']
  ])('rejects the options %j', (options, message) => {
    expect(() => fieldAdapter(options)).toThrow(new AssertionError(message))
  })
  it('returns an adapter for ComponentRegistry', () => {
    const registry = new ComponentRegistry()
    const adapted = registry.register('Input', Input, fieldAdapter())
    expect(adapted).not.toBe(Input)
    expect(registry.get('Input')).toBe(adapted)
    expect(adapted.props).toEqual({ modelValue: { type: null, default: undefined }, errors: { type: Array, default: expect.any(Function) }, values: { type: Object, default: undefined } })
    expect(adapted.emits).toEqual(['update:modelValue', 'update:loading'])
  })
  it('creates a field for each adapted component', () => {
    const adapter = fieldAdapter()
    const Other = defineComponent({ name: 'Other', setup: () => () => h('span') })
    expect(adapter(Input)).not.toBe(adapter(Input))
    expect(mount(adapter(Other)).findComponent(Other).exists()).toBe(true)
  })
  it('forwards the model value and its updates', async () => {
    const wrapper = mountField(undefined, { modelValue: 'Alice' })
    const input = wrapper.findComponent(Input)
    expect(input.props('modelValue')).toBe('Alice')
    input.vm.$emit('update:modelValue', 'Bob')
    expect(wrapper.emitted('update:modelValue')).toEqual([['Bob']])
    await wrapper.setProps({ modelValue: 'Bob' })
    expect(input.props('modelValue')).toBe('Bob')
  })
  it('forwards the loading state', () => {
    const wrapper = mountField()
    wrapper.findComponent(Input).vm.$emit('update:loading', true)
    expect(wrapper.emitted('update:loading')).toEqual([[true]])
  })
  it('forwards the attributes and listeners once', () => {
    const onBlur = vi.fn()
    const wrapper = mountField(undefined, { class: 'custom', style: 'color: red', 'data-test': 'name', label: 'Name', onBlur })
    const input = wrapper.findComponent(Input)
    expect(wrapper.findAll('.custom')).toHaveLength(1)
    expect(input.classes()).toEqual(['input', 'custom'])
    expect(input.attributes('style')).toBe('color: red;')
    expect(input.attributes('data-test')).toBe('name')
    expect(input.props('label')).toBe('Name')
    input.vm.$emit('blur')
    expect(onBlur).toHaveBeenCalledTimes(1)
  })
  it('forwards the slots', () => {
    const wrapper = mountField(undefined, { label: 'Name' }, { default: () => 'content', hint: ({ text }) => `scoped ${text}` })
    expect(wrapper.text()).toBe('Name=contentscoped hint')
  })
  it('consumes the errors and values', () => {
    const wrapper = mountField(undefined, { errors: [{ message: 'Required' }], values: { name: 'Alice' } })
    const input = wrapper.findComponent(Input)
    expect(input.vm.$attrs).toEqual({})
    expect(input.attributes('errors')).toBeUndefined()
    expect(input.attributes('values')).toBeUndefined()
  })
  it('maps props from the model value, the errors and the values during rendering', async () => {
    const props = vi.fn(({ modelValue, errors, values }) => ({ error: errors.length > 0, label: `${values.country}:${modelValue}` }))
    const wrapper = mountField({ props }, { modelValue: 'Paris', errors: [], values: { country: 'FR' } })
    const input = wrapper.findComponent(Input)
    expect(props).toHaveBeenLastCalledWith({ modelValue: 'Paris', errors: [], values: { country: 'FR' } })
    expect([input.props('label'), input.props('error')]).toEqual(['FR:Paris', false])
    await wrapper.setProps({ errors: [{ message: 'Unknown city' }], values: { country: 'DE' }, modelValue: 'Berlin' })
    expect([input.props('label'), input.props('error')]).toEqual(['DE:Berlin', true])
  })
  it('defaults the errors to an empty array for the props mapping', () => {
    const wrapper = mountField({ props: ({ errors }) => ({ error: errors.length > 0 }) })
    expect(wrapper.findComponent(Input).props('error')).toBe(false)
  })
  it('gives the mapped props precedence over the attributes', () => {
    const wrapper = mountField({ props: () => ({ label: 'Mapped' }) }, { label: 'Attribute' })
    expect(wrapper.findComponent(Input).props('label')).toBe('Mapped')
  })
  it('never lets the attributes or the mapped props override the field contract', () => {
    const mapped = vi.fn()
    const wrapper = mountField({ props: () => ({ modelValue: 'Mapped', 'onUpdate:modelValue': mapped, 'onUpdate:loading': mapped }) }, { modelValue: 'Field' })
    const input = wrapper.findComponent(Input)
    expect(input.props('modelValue')).toBe('Field')
    input.vm.$emit('update:modelValue', 'Bob')
    input.vm.$emit('update:loading', true)
    expect(mapped).not.toHaveBeenCalled()
    expect(wrapper.emitted('update:modelValue')).toEqual([['Bob']])
    expect(wrapper.emitted('update:loading')).toEqual([[true]])
  })
  it('emits each update once to the parent listeners', () => {
    const onUpdate = vi.fn()
    const onLoading = vi.fn()
    const wrapper = mountField(undefined, { 'onUpdate:modelValue': onUpdate, 'onUpdate:loading': onLoading })
    const input = wrapper.findComponent(Input)
    input.vm.$emit('update:modelValue', 'Bob')
    input.vm.$emit('update:loading', true)
    expect(onUpdate.mock.calls).toEqual([['Bob']])
    expect(onLoading.mock.calls).toEqual([[true]])
  })
  it('adapts asynchronous components', async () => {
    const Field = fieldAdapter({ props: ({ errors }) => ({ error: errors.length > 0 }) })(defineAsyncComponent(() => Promise.resolve(Input)))
    const wrapper = mount(Field, { props: { modelValue: 'Alice', errors: [{ message: 'Invalid' }] }, attrs: { label: 'Name' } })
    await flushPromises()
    const input = wrapper.findComponent(Input)
    expect(wrapper.text()).toBe('Name=Alice!')
    input.vm.$emit('update:modelValue', 'Bob')
    expect(wrapper.emitted('update:modelValue')).toEqual([['Bob']])
  })
})

describe('fieldAdapter with QeForm', () => {
  it('renders a QInput as a field through ComponentRegistry', async () => {
    const registry = new ComponentRegistry()
    registry.register('QInput', QInput, fieldAdapter({ props: ({ errors }) => ({ error: errors.length > 0, errorMessage: errors[0]?.message }) }))
    const schema = { type: 'object', properties: { name: { type: 'string', minLength: 3, field: { component: 'QInput', props: { label: 'Name', dense: true } } } }, required: ['name'] }
    const wrapper = mount(QeForm, { props: { registry, schema, initialValues: { name: 'A' } } })
    const input = wrapper.findComponent(QInput)
    expect([input.props('modelValue'), input.props('label'), input.props('dense'), input.props('error')]).toEqual(['A', 'Name', true, false])
    expect(input.attributes('errors')).toBeUndefined()
    expect((await wrapper.vm.validate()).valid).toBe(false)
    await nextTick()
    expect(input.props('error')).toBe(true)
    expect(input.props('errorMessage')).toMatch(/3 characters/)
    expect(input.classes()).toContain('q-field--error')
    await wrapper.find('input').setValue('Alice')
    await flushPromises()
    expect(wrapper.vm.values).toEqual({ name: 'Alice' })
    expect([wrapper.vm.valid, input.props('modelValue'), input.props('error'), input.props('errorMessage')]).toEqual([true, 'Alice', false, undefined])
  })
  it('renders the components injected into the slots of a QInput', async () => {
    const registry = new ComponentRegistry()
    registry.register('QInput', QInput, fieldAdapter({ props: ({ errors }) => ({ error: errors.length > 0 }) }))
    registry.register('QIcon', QIcon)
    const slots = { prepend: { component: 'QIcon', props: { name: 'person' } }, append: [{ component: 'QIcon', props: { name: 'info' } }, { component: 'QIcon', props: { name: 'help' } }] }
    const schema = { type: 'object', properties: { name: { type: 'string', minLength: 3, field: { component: 'QInput', props: { label: 'Name' }, slots } } } }
    const wrapper = mount(QeForm, { props: { registry, schema, initialValues: { name: 'A' } } })
    const icons = selector => wrapper.findAll(`${selector} .q-icon`).map(icon => icon.text())
    expect([icons('.q-field__prepend'), icons('.q-field__append')]).toEqual([['person'], ['info', 'help']])
    await wrapper.vm.validate()
    await nextTick()
    expect(wrapper.findComponent(QInput).classes()).toContain('q-field--error')
    // Next to the error icon of QInput
    expect([icons('.q-field__prepend'), icons('.q-field__append')]).toEqual([['person'], ['error', 'info', 'help']])
    await wrapper.vm.patchSchema('/name', { field: { slots: { prepend: { props: { name: 'badge' } } } } })
    await nextTick()
    expect(icons('.q-field__prepend')).toEqual(['badge'])
  })
})
