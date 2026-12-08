import { defineAsyncComponent, defineComponent, h, nextTick } from 'vue'
import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import { QField, QSlider, QToggle } from 'quasar'
import { AssertionError } from '@kalisio/common-core/predicates'
import QeForm from '../../src/components/QeForm.vue'
import { field } from '../../src/index.js'

enableAutoUnmount(afterEach)

// A control without the Quasar field contract, which displays its value and its states
const Control = defineComponent({
  name: 'Control',
  props: {
    modelValue: { type: null, default: undefined },
    color: { type: String, default: undefined },
    disable: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false }
  },
  emits: ['update:modelValue', 'update:loading'],
  setup: props => () => h('span', { class: 'control' }, [props.modelValue ?? '', props.disable ? ' disabled' : '', props.readonly ? ' readonly' : ''].join(''))
})

// A control that has neither disabled nor readonly state
const Switch = defineComponent({
  name: 'Switch',
  props: { modelValue: { type: null, default: undefined } },
  emits: ['update:modelValue'],
  setup: props => () => h('span', { class: 'switch' }, String(props.modelValue))
})

function mountField (props = {}, slots = undefined, component = Control) {
  return mount(field.adapt(component), { props, slots })
}

describe('field.adapt', () => {
  it.each([
    [undefined],
    ['Control'],
    [[]]
  ])('rejects %j as component', component => {
    expect(() => field.adapt(component)).toThrow(new AssertionError('component must be a Vue component'))
  })
  it('returns a field component for each adapted component', () => {
    const Field = field.adapt(Control)
    expect(Field).not.toBe(field.adapt(Control))
    expect(Object.keys(Field.props)).toEqual(['modelValue', 'controlProps', 'disable', 'readonly'])
    expect(Field.emits).toEqual(['update:modelValue', 'update:loading'])
  })
  it('renders the component in the control slot of a QField', () => {
    const wrapper = mountField({ modelValue: 'on' })
    const field = wrapper.findComponent(QField)
    expect(wrapper.find('.q-field__native .control').text()).toBe('on')
    expect([field.props('modelValue'), field.props('tag'), wrapper.element.tagName]).toEqual(['on', 'div', 'DIV'])
  })
  it('forwards the field attributes to QField', () => {
    const wrapper = mountField({ label: 'Name', hint: 'Hint', outlined: true, tag: 'label', class: 'custom', 'data-test': 'name' })
    const field = wrapper.findComponent(QField)
    expect([field.props('label'), field.props('hint'), field.props('outlined'), field.props('tag')]).toEqual(['Name', 'Hint', true, 'label'])
    expect(wrapper.classes()).toContain('custom')
    expect(wrapper.find('.q-field__native').attributes('data-test')).toBe('name')
    expect(wrapper.findComponent(Control).vm.$attrs).toEqual({})
  })
  it('displays the validation errors of the field', () => {
    const wrapper = mountField({ error: true, errorMessage: 'Required' })
    expect(wrapper.classes()).toContain('q-field--error')
    expect(wrapper.find('.q-field__messages').text()).toBe('Required')
  })
  it('configures the component with the control props', async () => {
    const wrapper = mountField({ controlProps: { color: 'red' } })
    expect(wrapper.findComponent(Control).props('color')).toBe('red')
    await wrapper.setProps({ controlProps: { color: 'blue' } })
    expect(wrapper.findComponent(Control).props('color')).toBe('blue')
  })
  it('never lets the control props override the field contract', () => {
    const listener = vi.fn()
    const wrapper = mountField({ modelValue: 'on', controlProps: { modelValue: 'off', disable: true, 'onUpdate:modelValue': listener, 'onUpdate:loading': listener } })
    const control = wrapper.findComponent(Control)
    expect([control.props('modelValue'), control.props('disable')]).toEqual(['on', false])
    control.vm.$emit('update:modelValue', 'off')
    control.vm.$emit('update:loading', true)
    expect(listener).not.toHaveBeenCalled()
    expect([wrapper.emitted('update:modelValue'), wrapper.emitted('update:loading')]).toEqual([[['off']], [[true]]])
  })
  it('forwards the model value and its updates', async () => {
    const wrapper = mountField({ modelValue: 'on' })
    wrapper.findComponent(Control).vm.$emit('update:modelValue', 'off')
    expect(wrapper.emitted('update:modelValue')).toEqual([['off']])
    await wrapper.setProps({ modelValue: 'off' })
    expect([wrapper.findComponent(Control).props('modelValue'), wrapper.findComponent(QField).props('modelValue')]).toEqual(['off', 'off'])
  })
  it('forwards the clearing of a clearable field', async () => {
    const wrapper = mountField({ modelValue: 'on', clearable: true })
    await wrapper.find('.q-field__append .q-icon').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[null]])
  })
  it('forwards the loading state of the component', () => {
    const wrapper = mountField()
    wrapper.findComponent(Control).vm.$emit('update:loading', true)
    expect(wrapper.emitted('update:loading')).toEqual([[true]])
  })
  it.each([
    [{ disable: true }, 'q-field--disabled', 'on disabled'],
    [{ readonly: true }, 'q-field--readonly', 'on readonly']
  ])('propagates the %j state to the component and ignores its updates', (state, className, text) => {
    const wrapper = mountField({ modelValue: 'on', ...state })
    const control = wrapper.findComponent(Control)
    expect(wrapper.classes()).toContain(className)
    expect(control.text()).toBe(text)
    control.vm.$emit('update:modelValue', 'off')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
  it('gives the disabled and readonly states as attributes only when set to the components without them', async () => {
    const wrapper = mountField({ modelValue: true }, undefined, Switch)
    const control = wrapper.findComponent(Switch)
    expect(control.attributes()).toEqual({ class: 'switch' })
    await wrapper.setProps({ readonly: true })
    expect(control.attributes()).toEqual({ class: 'switch', readonly: '' })
    control.vm.$emit('update:modelValue', false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
  it('forwards the native slots of QField', () => {
    const wrapper = mountField({ bottomSlots: true }, { before: () => 'b', prepend: () => 'p', append: () => 'a', after: () => 'f', hint: () => 'Hint' })
    expect(['before', 'prepend', 'append', 'after'].map(name => wrapper.find(`.q-field__${name}`).text())).toEqual(['b', 'p', 'a', 'f'])
    expect(wrapper.find('.q-field__messages').text()).toBe('Hint')
  })
  it('reserves the control slot for the component', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const options = { slots: { control: () => 'other' }, global: { config: { errorHandler: error => { throw error } } } }
    expect(() => mount(field.adapt(Control), options)).toThrow(new AssertionError('The control slot of an adapted field is reserved for its component'))
    warn.mockRestore()
  })
  it('adapts asynchronous components', async () => {
    const wrapper = mountField({ modelValue: 'on' }, undefined, defineAsyncComponent(() => Promise.resolve(Control)))
    await flushPromises()
    expect(wrapper.find('.control').text()).toBe('on')
    wrapper.findComponent(Control).vm.$emit('update:modelValue', 'off')
    expect(wrapper.emitted('update:modelValue')).toEqual([['off']])
  })
})

describe('field.adapt with QeForm', () => {
  it('renders adapted Quasar controls as fields', async () => {
    const schema = {
      type: 'object',
      properties: {
        terms: { type: 'boolean', const: true, default: false, field: { component: 'QToggleField', props: { label: 'Terms', controlProps: { label: 'I accept the terms' } } } },
        volume: { type: 'integer', minimum: 2, default: 0, field: { component: 'QSliderField', props: { label: 'Volume', controlProps: { min: 0, max: 10 } } } }
      }
    }
    const components = { QToggleField: field.adapt(QToggle), QSliderField: field.adapt(QSlider) }
    const wrapper = mount(QeForm, { props: { schema }, global: { components } })
    const messages = () => wrapper.findAll('.q-field').map(field => field.classes().includes('q-field--error') ? field.find('.q-field__messages').text() : '')
    expect([wrapper.findComponent(QToggle).props('label'), wrapper.findComponent(QSlider).props('max')]).toEqual(['I accept the terms', 10])
    expect((await wrapper.vm.validate()).valid).toBe(false)
    await nextTick()
    expect(messages()).toEqual(['must be equal to constant', 'must be >= 2'])
    await wrapper.findComponent(QToggle).trigger('click')
    wrapper.findComponent(QSlider).vm.$emit('update:modelValue', 5)
    await flushPromises()
    expect(wrapper.vm.values).toEqual({ terms: true, volume: 5 })
    expect([wrapper.vm.valid, messages()]).toEqual([true, ['', '']])
    await wrapper.vm.patchSchema('/terms', { field: { props: { disable: true } } })
    await nextTick()
    expect([wrapper.find('.q-field').classes().includes('q-field--disabled'), wrapper.findComponent(QToggle).props('disable')]).toEqual([true, true])
    await wrapper.findComponent(QToggle).trigger('click')
    await flushPromises()
    expect(wrapper.vm.values.terms).toBe(true)
  })
})
