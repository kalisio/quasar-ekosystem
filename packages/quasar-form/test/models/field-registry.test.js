import { defineAsyncComponent, defineComponent, h, isProxy, reactive, ref } from 'vue'
import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import { AssertionError } from '@kalisio/common-core/predicates'
import { Registry } from '@kalisio/common-core/structures'
import { FieldRegistry } from '../../src/models/field-registry.js'

enableAutoUnmount(afterEach)

const TextField = defineComponent({
  name: 'TextField',
  props: { modelValue: { type: String, default: '' } },
  setup: props => () => h('span', `text ${props.modelValue}`)
})

function FunctionalField (props) {
  return h('i', `functional ${props.modelValue}`)
}

// Wraps a component so that it renders its value between brackets
function bracket (component) {
  return defineComponent({
    name: `Bracketed${component.name}`,
    props: { modelValue: { type: String, default: '' } },
    setup: props => () => h(component, { modelValue: `[${props.modelValue}]` })
  })
}

describe('FieldRegistry', () => {
  it('specializes Registry with its own default name', () => {
    expect(new FieldRegistry()).toBeInstanceOf(Registry)
    expect(new FieldRegistry().name).toBe('fields')
    expect(new FieldRegistry('inputs').name).toBe('inputs')
  })
  it('keeps independent instances', () => {
    const first = new FieldRegistry()
    first.register('TextField', TextField)
    expect(new FieldRegistry().has('TextField')).toBe(false)
  })
  it.each([
    ['an object component', TextField],
    ['an asynchronous component', defineAsyncComponent(() => Promise.resolve(TextField))],
    ['a functional component', FunctionalField]
  ])('registers %s and returns it as is', (_, component) => {
    const registry = new FieldRegistry()
    expect(registry.register('Field', component)).toBe(component)
    expect(registry.get('Field')).toBe(component)
  })
  it('stores components that never become reactive', () => {
    const registry = new FieldRegistry()
    registry.register('TextField', TextField)
    const state = reactive({ component: registry.get('TextField') })
    const holder = ref({ component: registry.get('TextField') })
    expect(isProxy(state.component)).toBe(false)
    expect(state.component).toBe(TextField)
    expect(holder.value.component).toBe(TextField)
  })
  it('stores the original of a reactive component', () => {
    const registry = new FieldRegistry()
    const original = defineComponent({ name: 'Original', setup: () => () => h('b') })
    registry.register('Original', reactive(original))
    expect(registry.get('Original')).toBe(original)
  })
  it('never becomes reactive itself', () => {
    const registry = new FieldRegistry()
    registry.register('TextField', TextField)
    const state = reactive({ registry })
    expect(state.registry).toBe(registry)
    expect(state.registry.get('TextField')).toBe(TextField)
  })
  it('applies the adapter once, when registering', () => {
    const registry = new FieldRegistry()
    const adapter = vi.fn(bracket)
    const adapted = registry.register('TextField', TextField, adapter)
    registry.get('TextField')
    registry.get('TextField')
    expect(adapter).toHaveBeenCalledTimes(1)
    expect(adapter).toHaveBeenCalledWith(TextField)
    expect(registry.get('TextField')).toBe(adapted)
    expect(adapted.name).toBe('BracketedTextField')
  })
  it('gives the original of a reactive component to the adapter', () => {
    const registry = new FieldRegistry()
    const adapter = vi.fn(bracket)
    registry.register('TextField', reactive(TextField), adapter)
    expect(adapter.mock.calls[0][0]).toBe(TextField)
  })
  it('applies the adapter when replacing', () => {
    const registry = new FieldRegistry()
    registry.register('TextField', TextField)
    const adapted = registry.replace('TextField', TextField, bracket)
    expect(registry.get('TextField')).toBe(adapted)
    expect(registry.replace('TextField', FunctionalField)).toBe(FunctionalField)
    expect(registry.keys()).toEqual(['TextField'])
  })
  it.each([
    ['QInput', 'component must be a Vue component'],
    [3, 'component must be a Vue component'],
    [[TextField], 'component must be a Vue component'],
    [null, 'value must be defined'],
    [undefined, 'value must be defined']
  ])('rejects the component %j', (component, message) => {
    expect(() => new FieldRegistry().register('Field', component)).toThrow(new AssertionError(message))
  })
  it.each([
    [TextField, 'adapter', 'adapter must be a function'],
    [TextField, () => undefined, 'value must be defined'],
    [TextField, () => 'QInput', 'component must be a Vue component'],
    ['QInput', bracket, 'component must be a Vue component']
  ])('rejects the adaptation of %j by %s', (component, adapter, message) => {
    const registry = new FieldRegistry()
    expect(() => registry.register('Field', component, adapter)).toThrow(new AssertionError(message))
    expect(registry.has('Field')).toBe(false)
  })
  it('rejects invalid keys', () => {
    expect(() => new FieldRegistry().register('', TextField)).toThrow(new AssertionError('key must be a non-empty string'))
  })
  it('inherits the duplicate and missing entry checks', () => {
    const registry = new FieldRegistry()
    registry.register('TextField', TextField)
    expect(() => registry.register('TextField', TextField)).toThrow('[fields] entry already registered: TextField')
    expect(() => registry.replace('Missing', TextField)).toThrow('[fields] entry not registered: Missing')
    expect(registry.get('TextField')).toBe(TextField)
  })
  it('inherits lookup and removal', () => {
    const registry = new FieldRegistry()
    registry.register('TextField', TextField)
    registry.register('FunctionalField', FunctionalField)
    expect([registry.size, registry.has('TextField'), registry.get('Missing')]).toEqual([2, true, undefined])
    expect(registry.keys()).toEqual(['TextField', 'FunctionalField'])
    expect(registry.values()).toEqual([TextField, FunctionalField])
    expect(registry.entries()).toEqual([['TextField', TextField], ['FunctionalField', FunctionalField]])
    expect([registry.unregister('TextField'), registry.unregister('TextField')]).toEqual([true, false])
    registry.clear()
    expect(registry.size).toBe(0)
  })
  it('renders object, asynchronous, functional and adapted components', async () => {
    const loader = vi.fn(() => Promise.resolve(TextField))
    const registry = new FieldRegistry()
    registry.register('TextField', TextField)
    registry.register('AsyncField', defineAsyncComponent(loader))
    registry.register('FunctionalField', FunctionalField)
    registry.register('AdaptedField', defineAsyncComponent(() => Promise.resolve(TextField)), bracket)
    const names = ['TextField', 'AsyncField', 'FunctionalField', 'AdaptedField', 'AsyncField']
    const wrapper = mount({ setup: () => () => h('div', names.map(name => h(registry.get(name), { modelValue: 'v' }))) })
    await flushPromises()
    expect(wrapper.text()).toBe('text vtext vfunctional vtext [v]text v')
    expect(loader).toHaveBeenCalledTimes(1)
  })
})
