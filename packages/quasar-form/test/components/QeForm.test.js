import { defineAsyncComponent, defineComponent, h, isReadonly, nextTick, watch } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { QExpansionItem, QTab, QTabPanels, QTabs } from 'quasar'
import { AssertionError } from '@kalisio/common-core/predicates'
import { validate as createValidator } from '@kalisio/common-core/operators/validate'
import QeForm from '../../src/components/QeForm.vue'
import QeFieldGroup from '../../src/components/QeFieldGroup.vue'
import { ComponentRegistry } from '../../src/models/component-registry.js'
import { fieldAdapter } from '../../src/utilities/field-adapter.js'

// The real validator, observed so that it can be replaced by a controlled one
vi.mock('@kalisio/common-core/operators/validate', async importOriginal => {
  const actual = await importOriginal()
  return { ...actual, validate: vi.fn(actual.validate) }
})

const INVALID = { valid: false, errors: [{ instancePath: '/name', keyword: 'minLength', params: {}, message: 'too short' }] }
const VALID = { valid: true, errors: [] }

// A field following the field contract, which displays its label, value and number of errors
const TestField = defineComponent({
  name: 'TestField',
  props: {
    modelValue: { type: null, default: undefined },
    values: { type: Object, default: undefined },
    errors: { type: Array, default: () => [] },
    label: { type: String, default: undefined },
    loadingOnSetup: { type: Boolean, default: false }
  },
  emits: ['update:modelValue', 'update:loading'],
  setup (props, { emit }) {
    if (props.loadingOnSetup) emit('update:loading', true)
    return () => h('div', { class: 'test-field' }, `${props.label}=${props.modelValue ?? ''}[${props.errors.length}]`)
  }
})

const OtherField = defineComponent({ ...TestField, name: 'OtherField' })

// A field that renders its prepend and append slots around its label, or a dash for a slot that is not provided
const SlotField = defineComponent({
  name: 'SlotField',
  props: TestField.props,
  emits: TestField.emits,
  setup: (props, { slots }) => () => h('div', { class: 'slot-field' }, [slots.prepend?.() ?? '-', `[${props.label}]`, slots.append?.() ?? '-'])
})

// A component to inject, which displays its text
const Badge = defineComponent({
  name: 'Badge',
  props: { text: { type: String, default: '' } },
  setup: props => () => h('b', props.text)
})

function createRegistry () {
  const registry = new ComponentRegistry()
  registry.register('TestField', TestField)
  registry.register('OtherField', OtherField)
  registry.register('SlotField', SlotField)
  registry.register('AdaptedSlotField', SlotField, fieldAdapter())
  registry.register('Badge', Badge)
  return registry
}

function createSchema () {
  return {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 2, field: { component: 'TestField', props: { label: 'name' } } },
      country: { type: 'string', field: { component: 'TestField', class: 'col-6', props: { label: 'country' } } },
      city: { type: 'string', minLength: 1, field: { component: 'TestField', class: 'col-6', props: { label: 'city' } } },
      note: { type: 'string', field: { component: 'TestField', props: { label: 'note' } } }
    },
    required: ['name', 'city'],
    groups: [{ label: 'Location', icon: 'las la-map', fields: ['/country', '/city'] }]
  }
}

function mountForm (props = {}, config = {}) {
  return mount(QeForm, { props: { registry: createRegistry(), schema: createSchema(), ...props }, global: { config } })
}

// Two groups, displayed as two tabs after the ungrouped note
function createTabsSchema () {
  return { ...createSchema(), groups: [{ label: 'Identity', icon: 'las la-user', fields: ['/name'] }, { label: 'Location', icon: 'las la-map', fields: ['/country', '/city'] }] }
}

function mountTabs (props = {}) {
  return mountForm({ layout: 'tabs', schema: createTabsSchema(), ...props })
}

async function selectTab (wrapper, label) {
  await wrapper.findAllComponents(QTab).find(tab => tab.props('label') === label).trigger('click')
  await flushPromises()
}

// Labels of the tabs, with whether they are highlighted as having errors
function getTabs (wrapper) {
  return wrapper.findAllComponents(QTab).map(tab => [tab.props('label'), tab.classes().includes('text-negative') && tab.props('alert') === 'negative'])
}

// A field whose slots receive the given components, in a group
function createSlotSchema (slots, component = 'SlotField') {
  return {
    type: 'object',
    properties: { name: { type: 'string', field: { component, props: { label: 'name' }, slots } } },
    groups: [{ label: 'Identity', fields: ['/name'] }]
  }
}

function getSlotTexts (wrapper) {
  return wrapper.findAll('.slot-field').map(field => field.text())
}

function getField (wrapper, label) {
  return wrapper.findAllComponents({ name: 'TestField' }).concat(wrapper.findAllComponents({ name: 'OtherField' })).find(field => field.props('label') === label)
}

function getTexts (wrapper) {
  return wrapper.findAll('.test-field').map(field => field.text())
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

describe('QeForm rendering', () => {
  it('renders the ungrouped fields before the groups', () => {
    const wrapper = mountForm({ initialValues: { name: 'Alice', country: 'FR' } })
    expect(getTexts(wrapper)).toEqual(['name=Alice[0]', 'note=[0]', 'country=FR[0]', 'city=[0]'])
    expect(wrapper.findAll('.qe-form__fields > div').map(container => container.classes())).toEqual([['col-12'], ['col-12'], ['col-6'], ['col-6']])
    expect(wrapper.find('section.qe-form__group .qe-form__title').text()).toBe('Location')
    expect(wrapper.findAllComponents(QeFieldGroup)).toHaveLength(2)
  })
  it('binds the field contract', async () => {
    const wrapper = mountForm({ initialValues: { name: 'A', country: 'FR' } })
    await wrapper.vm.validate()
    await nextTick()
    const name = getField(wrapper, 'name')
    expect(name.props('modelValue')).toBe('A')
    expect(name.props('values')).toEqual({ name: 'A', country: 'FR' })
    expect(isReadonly(name.props('values'))).toBe(true)
    expect(name.props('errors').map(error => error.keyword)).toEqual(['minLength'])
    expect(getField(wrapper, 'country').props('errors')).toEqual([])
  })
  it('writes the field updates through the form', async () => {
    const wrapper = mountForm({ initialValues: { name: 'Alice' } })
    getField(wrapper, 'city').vm.$emit('update:modelValue', 'Paris')
    await flushPromises()
    expect(wrapper.vm.values).toEqual({ name: 'Alice', city: 'Paris' })
    expect(getField(wrapper, 'city').props('modelValue')).toBe('Paris')
  })
  it('renders only the selected fields', () => {
    const wrapper = mountForm({ fields: ['/name', '/city'] })
    expect(getTexts(wrapper)).toEqual(['name=[0]', 'city=[0]'])
  })
  it('reflects the schema patches', async () => {
    const wrapper = mountForm({ initialValues: { city: 'Lyon' } })
    await wrapper.vm.patchSchema('/city', { field: { class: 'col-12', props: { label: 'town' } } })
    await wrapper.vm.patchSchema('/note', { field: { component: 'OtherField' } })
    await nextTick()
    expect(getField(wrapper, 'town').props('modelValue')).toBe('Lyon')
    expect(wrapper.findAll('.qe-form__fields > div').map(container => container.classes())).toEqual([['col-12'], ['col-12'], ['col-6'], ['col-12']])
    expect(getField(wrapper, 'note').vm.$options.name).toBe('OtherField')
  })
  it('requires a component registry', () => {
    expect(QeForm.props.registry).toEqual({ type: ComponentRegistry, required: true })
    expect(QeFieldGroup.props.registry).toEqual({ type: ComponentRegistry, required: true })
  })
  it('reports the unregistered field components', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const schema = createSchema()
    schema.properties.note.field.component = 'MissingField'
    expect(() => mountForm({ schema }, { errorHandler: error => { throw error } })).toThrow("No component 'MissingField' in the 'components' registry for the field '/note'")
    warn.mockRestore()
  })
  it('renders asynchronous and adapted field components', async () => {
    const registry = createRegistry()
    registry.register('AsyncField', defineAsyncComponent(() => Promise.resolve(TestField)))
    registry.register('AdaptedField', TestField, component => defineComponent({
      props: component.props,
      emits: component.emits,
      setup: (props, { emit }) => () => h(component, { ...props, label: `adapted ${props.label}`, 'onUpdate:modelValue': value => emit('update:modelValue', value) })
    }))
    const schema = createSchema()
    schema.properties.name.field.component = 'AsyncField'
    schema.properties.note.field.component = 'AdaptedField'
    const wrapper = mountForm({ registry, schema, initialValues: { name: 'Alice' } })
    await flushPromises()
    expect(getTexts(wrapper).slice(0, 2)).toEqual(['name=Alice[0]', 'adapted note=[0]'])
    getField(wrapper, 'adapted note').vm.$emit('update:modelValue', 'Remark')
    await flushPromises()
    expect(wrapper.vm.values.note).toBe('Remark')
  })
  it('exposes the form API', () => {
    const wrapper = mountForm()
    expect(Object.keys(wrapper.vm.$.exposed)).toEqual(['values', 'errors', 'valid', 'validating', 'loading', 'getValue', 'setValue', 'getSchema', 'patchSchema', 'validate', 'reset'])
  })
})

describe('QeForm layouts', () => {
  it('renders flat sections by default', () => {
    const wrapper = mountForm()
    expect(wrapper.findAllComponents(QExpansionItem)).toHaveLength(0)
    expect(wrapper.findAllComponents(QTabs)).toHaveLength(0)
    expect(wrapper.findAll('section.qe-form__group')).toHaveLength(1)
  })
  it('renders collapsible groups, initially opened, after the ungrouped fields', () => {
    const wrapper = mountForm({ layout: 'collapsible' })
    const items = wrapper.findAllComponents(QExpansionItem)
    expect(items).toHaveLength(1)
    expect([items[0].props('label'), items[0].props('icon'), items[0].props('defaultOpened')]).toEqual(['Location', 'las la-map', true])
    expect(items[0].findAll('.test-field').map(field => field.text())).toEqual(['country=[0]', 'city=[0]'])
    expect(getTexts(wrapper).slice(0, 2)).toEqual(['name=[0]', 'note=[0]'])
  })
  it('highlights the collapsible groups with errors', async () => {
    const wrapper = mountForm({ layout: 'collapsible', initialValues: { name: 'Alice' } })
    const header = () => wrapper.find('.q-expansion-item .q-item')
    expect(header().classes()).not.toContain('text-negative')
    await wrapper.vm.validate()
    await nextTick()
    expect(header().classes()).toContain('text-negative')
    getField(wrapper, 'city').vm.$emit('update:modelValue', 'Paris')
    await flushPromises()
    expect(wrapper.vm.valid).toBe(true)
    expect(header().classes()).not.toContain('text-negative')
  })
  it('switches between layouts without losing the values, the errors or the selected tab', async () => {
    const wrapper = mountForm({ schema: createTabsSchema(), initialValues: { name: 'Alice' } })
    getField(wrapper, 'country').vm.$emit('update:modelValue', 'FR')
    await flushPromises()
    await wrapper.vm.validate()
    await wrapper.setProps({ layout: 'collapsible' })
    expect(wrapper.findAllComponents(QExpansionItem)).toHaveLength(2)
    expect(getTexts(wrapper)).toEqual(['note=[0]', 'name=Alice[0]', 'country=FR[0]', 'city=[1]'])
    await wrapper.setProps({ layout: 'tabs' })
    expect(wrapper.findAllComponents(QExpansionItem)).toHaveLength(0)
    expect(getTabs(wrapper)).toEqual([['Identity', false], ['Location', true]])
    await selectTab(wrapper, 'Location')
    expect(getTexts(wrapper)).toEqual(['note=[0]', 'country=FR[0]', 'city=[1]'])
    await wrapper.setProps({ layout: 'flat' })
    expect(wrapper.findAllComponents(QTabs)).toHaveLength(0)
    expect(getTexts(wrapper)).toEqual(['note=[0]', 'name=Alice[0]', 'country=FR[0]', 'city=[1]'])
    await wrapper.setProps({ layout: 'tabs' })
    expect(wrapper.findComponent(QTabs).props('modelValue')).toBe(1)
    expect(getTexts(wrapper)).toEqual(['note=[0]', 'country=FR[0]', 'city=[1]'])
  })
  it('warns about unknown layouts', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mountForm({ layout: 'wizard' })
    expect(warn.mock.calls.some(([message]) => message.includes('Invalid prop: custom validator check failed for prop "layout"'))).toBe(true)
    warn.mockRestore()
  })
})

describe('QeForm tabs layout', () => {
  it('renders one tab per group after the ungrouped fields, with the first group selected', () => {
    const wrapper = mountTabs()
    const tabs = wrapper.findAllComponents(QTab)
    expect(tabs.map(tab => [tab.props('name'), tab.props('label'), tab.props('icon')])).toEqual([[0, 'Identity', 'las la-user'], [1, 'Location', 'las la-map']])
    expect(wrapper.findComponent(QTabs).props('modelValue')).toBe(0)
    expect(wrapper.findComponent(QTabPanels).props('keepAlive')).toBe(true)
    expect(wrapper.findAll('.qe-form > *').map(element => element.classes()[0])).toEqual(['qe-form__fields', 'qe-form__tabs'])
    expect(getTexts(wrapper)).toEqual(['note=[0]', 'name=[0]'])
  })
  it('displays the fields of the selected group', async () => {
    const wrapper = mountTabs({ initialValues: { name: 'Alice', country: 'FR' } })
    await selectTab(wrapper, 'Location')
    expect(wrapper.findComponent(QTabs).props('modelValue')).toBe(1)
    expect(getTexts(wrapper)).toEqual(['note=[0]', 'country=FR[0]', 'city=[0]'])
    await selectTab(wrapper, 'Identity')
    expect(getTexts(wrapper)).toEqual(['note=[0]', 'name=Alice[0]'])
  })
  it('keeps the field components mounted when switching tabs', async () => {
    const wrapper = mountTabs()
    const name = getField(wrapper, 'name').vm
    await selectTab(wrapper, 'Location')
    const city = getField(wrapper, 'city').vm
    city.$emit('update:modelValue', 'Paris')
    await flushPromises()
    await selectTab(wrapper, 'Identity')
    expect(getField(wrapper, 'name').vm).toBe(name)
    await selectTab(wrapper, 'Location')
    expect(getField(wrapper, 'city').vm).toBe(city)
    expect(getTexts(wrapper)).toEqual(['note=[0]', 'country=[0]', 'city=Paris[0]'])
  })
  it('keeps the loading state of the fields of hidden tabs until they are unmounted', async () => {
    const wrapper = mountTabs()
    await selectTab(wrapper, 'Location')
    getField(wrapper, 'city').vm.$emit('update:loading', true)
    await selectTab(wrapper, 'Identity')
    expect(wrapper.vm.loading).toBe(true)
    await wrapper.setProps({ layout: 'flat' })
    expect(wrapper.vm.loading).toBe(false)
  })
  it('validates the fields of every tab and highlights the tabs with errors', async () => {
    const wrapper = mountTabs({ initialValues: { name: 'Alice' } })
    expect(getTabs(wrapper)).toEqual([['Identity', false], ['Location', false]])
    const result = await wrapper.vm.validate()
    await nextTick()
    expect(result.errors.map(error => [error.keyword, error.params.missingProperty])).toEqual([['required', 'city']])
    expect(getTabs(wrapper)).toEqual([['Identity', false], ['Location', true]])
    await selectTab(wrapper, 'Location')
    expect(getTexts(wrapper)).toEqual(['note=[0]', 'country=[0]', 'city=[1]'])
    getField(wrapper, 'city').vm.$emit('update:modelValue', 'Paris')
    await flushPromises()
    expect(wrapper.vm.valid).toBe(true)
    expect(getTabs(wrapper)).toEqual([['Identity', false], ['Location', false]])
    getField(wrapper, 'country').vm.$emit('update:modelValue', 'FR')
    await flushPromises()
    await selectTab(wrapper, 'Identity')
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'A')
    await flushPromises()
    expect((await wrapper.vm.validate()).valid).toBe(false)
    await nextTick()
    expect(getTabs(wrapper)).toEqual([['Identity', true], ['Location', false]])
  })
  it('renders no tabs without groups', () => {
    const schema = createTabsSchema()
    delete schema.groups
    const wrapper = mountTabs({ schema })
    expect(wrapper.findAllComponents(QTabs)).toHaveLength(0)
    expect(getTexts(wrapper)).toEqual(['name=[0]', 'country=[0]', 'city=[0]', 'note=[0]'])
  })
})

describe('QeForm field slots', () => {
  it('renders the injected components in the named slots, in their declaration order', () => {
    const wrapper = mountForm({ schema: createSlotSchema({ prepend: { component: 'Badge', props: { text: 'a' } }, append: [{ component: 'Badge', props: { text: 'b' } }, { component: 'Badge' }, { component: 'Badge', props: { text: 'c' } }] }) })
    expect(getSlotTexts(wrapper)).toEqual(['a[name]bc'])
    expect(wrapper.findAllComponents(Badge).map(badge => badge.props('text'))).toEqual(['a', 'b', '', 'c'])
  })
  it.each([
    ['flat'],
    ['collapsible'],
    ['tabs']
  ])('renders the injected components with the %s layout', layout => {
    const wrapper = mountForm({ layout, schema: createSlotSchema({ append: [{ component: 'Badge', props: { text: 'a' } }, { component: 'Badge', props: { text: 'b' } }] }) })
    expect(getSlotTexts(wrapper)).toEqual(['-[name]ab'])
  })
  it('does not provide the slots without components', () => {
    const wrapper = mountForm({ schema: createSlotSchema({ prepend: [], append: null }) })
    expect(getSlotTexts(wrapper)).toEqual(['-[name]-'])
    expect(wrapper.findAllComponents(Badge)).toHaveLength(0)
  })
  it('forwards the injected components through the adapted field components', () => {
    const wrapper = mountForm({ schema: createSlotSchema({ prepend: { component: 'Badge', props: { text: 'a' } }, append: [{ component: 'Badge', props: { text: 'b' } }, { component: 'Badge', props: { text: 'c' } }] }, 'AdaptedSlotField') })
    expect(wrapper.findComponent({ name: 'FieldAdapter' }).exists()).toBe(true)
    expect(getSlotTexts(wrapper)).toEqual(['a[name]bc'])
  })
  it('reports the unregistered injected components', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const schema = createSlotSchema({ append: [{ component: 'Badge' }, { component: 'MissingBadge' }] })
    expect(() => mountForm({ schema }, { errorHandler: error => { throw error } })).toThrow("No component 'MissingBadge' in the 'components' registry for the 'append' slot of the field '/name'")
    warn.mockRestore()
  })
  it.each([
    [['Badge'], "Invalid slots for the field '/name'"],
    [{ prepend: 'Badge' }, "Invalid component descriptor in the 'prepend' slot of the field '/name'"],
    [{ prepend: [{ props: { text: 'a' } }] }, "Invalid component descriptor in the 'prepend' slot of the field '/name'"],
    [{ prepend: { component: 'Badge', props: 'a' } }, "Invalid component descriptor in the 'prepend' slot of the field '/name'"],
    [{ prepend: [null] }, "Invalid component descriptor in the 'prepend' slot of the field '/name'"]
  ])('rejects the slots %j', (slots, message) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => mountForm({ schema: createSlotSchema(slots) }, { errorHandler: error => { throw error } })).toThrow(new AssertionError(message))
    warn.mockRestore()
  })
  it('reflects the slot patches without mounting the field again', async () => {
    const wrapper = mountForm({ schema: createSlotSchema({ prepend: { component: 'Badge', props: { text: 'a' } } }) })
    const field = wrapper.findComponent(SlotField).vm
    await wrapper.vm.patchSchema('/name', { field: { slots: { prepend: { props: { text: 'b' } } } } })
    await nextTick()
    expect(getSlotTexts(wrapper)).toEqual(['b[name]-'])
    await wrapper.vm.patchSchema('/name', { field: { slots: { append: [{ component: 'Badge', props: { text: 'c' } }, { component: 'Badge', props: { text: 'd' } }] } } })
    await nextTick()
    expect(getSlotTexts(wrapper)).toEqual(['b[name]cd'])
    await wrapper.vm.patchSchema('/name', { field: { slots: { append: [{ component: 'Badge', props: { text: 'e' } }] } } })
    await nextTick()
    expect(getSlotTexts(wrapper)).toEqual(['b[name]e'])
    await wrapper.vm.patchSchema('/name', { field: { slots: { prepend: [] } } })
    await nextTick()
    expect(getSlotTexts(wrapper)).toEqual(['-[name]e'])
    expect(wrapper.findComponent(SlotField).vm).toBe(field)
  })
  it('restores the slots on reset', async () => {
    const wrapper = mountForm({ schema: createSlotSchema({ prepend: { component: 'Badge', props: { text: 'a' } } }) })
    await wrapper.vm.patchSchema('/name', { field: { slots: { prepend: { props: { text: 'b' } }, append: { component: 'Badge', props: { text: 'c' } } } } })
    await nextTick()
    expect(getSlotTexts(wrapper)).toEqual(['b[name]c'])
    await wrapper.vm.reset()
    await nextTick()
    expect(getSlotTexts(wrapper)).toEqual(['a[name]-'])
    expect(wrapper.vm.getSchema('/name').field.slots).toEqual({ prepend: { component: 'Badge', props: { text: 'a' } } })
  })
})

describe('QeForm loading', () => {
  it('combines the loading state of the fields and of the form', async () => {
    const gate = Promise.withResolvers()
    const wrapper = mountForm({ handlers: { '/country': async () => { await gate.promise } } })
    getField(wrapper, 'note').vm.$emit('update:loading', true)
    expect(wrapper.vm.loading).toBe(true)
    getField(wrapper, 'note').vm.$emit('update:loading', false)
    expect(wrapper.vm.loading).toBe(false)
    const change = wrapper.vm.setValue('/country', 'FR')
    expect(wrapper.vm.loading).toBe(true)
    gate.resolve()
    await change
    expect(wrapper.vm.loading).toBe(false)
  })
  it('clears the loading state of replaced field components', async () => {
    const wrapper = mountForm()
    const replaced = getField(wrapper, 'note')
    replaced.vm.$emit('update:loading', true)
    await wrapper.vm.patchSchema('/note', { field: { component: 'OtherField' } })
    await nextTick()
    expect(wrapper.vm.loading).toBe(false)
    replaced.vm.$emit('update:loading', true)
    expect(wrapper.vm.loading).toBe(false)
    await wrapper.vm.patchSchema('/note', { field: { component: 'TestField', props: { loadingOnSetup: true } } })
    await nextTick()
    expect(wrapper.vm.loading).toBe(true)
  })
  it('clears the loading state when the form is unmounted', () => {
    const wrapper = mountForm()
    getField(wrapper, 'city').vm.$emit('update:loading', true)
    expect(() => wrapper.unmount()).not.toThrow()
  })
})

describe('QeForm validation', () => {
  it('does not validate on creation', async () => {
    const wrapper = mountForm()
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'A')
    await flushPromises()
    expect(wrapper.vm.valid).toBeUndefined()
    expect(getTexts(wrapper)).toEqual(['name=A[0]', 'note=[0]', 'country=[0]', 'city=[0]'])
  })
  it('validates the changes after a failed validation until the form is valid', async () => {
    const wrapper = mountForm({ initialValues: { name: 'A' } })
    expect((await wrapper.vm.validate()).valid).toBe(false)
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'Alice')
    await flushPromises()
    expect(wrapper.vm.valid).toBe(false)
    expect(getTexts(wrapper)).toEqual(['name=Alice[0]', 'note=[0]', 'country=[0]', 'city=[1]'])
    getField(wrapper, 'city').vm.$emit('update:modelValue', 'Paris')
    await flushPromises()
    expect(wrapper.vm.valid).toBe(true)
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'A')
    await flushPromises()
    expect(wrapper.vm.valid).toBeUndefined()
    expect(getTexts(wrapper)[0]).toBe('name=A[0]')
  })
  it('waits for the asynchronous cascades before validating again', async () => {
    const gate = Promise.withResolvers()
    const wrapper = mountForm({ initialValues: { name: 'Alice' }, handlers: { '/country': async ({ setValue }) => { await gate.promise; await setValue('/city', 'Paris') } } })
    await wrapper.vm.validate()
    getField(wrapper, 'country').vm.$emit('update:modelValue', 'FR')
    await flushPromises()
    expect([wrapper.vm.validating, wrapper.vm.valid, wrapper.vm.loading]).toEqual([false, undefined, true])
    gate.resolve()
    await flushPromises()
    expect(wrapper.vm.valid).toBe(true)
  })
  it('validates again after constraint patches only once the form has failed', async () => {
    const pending = controlValidators()
    const wrapper = mountForm()
    await wrapper.vm.patchSchema('/name', { maxLength: 10 })
    await flushPromises()
    expect(pending).toHaveLength(0)
    const validation = wrapper.vm.validate()
    await flushPromises()
    pending[0].resolve(INVALID)
    await validation
    await wrapper.vm.patchSchema('/name', { field: { props: { label: 'full name' } } })
    await flushPromises()
    expect(pending).toHaveLength(1)
    await wrapper.vm.patchSchema('/name', { maxLength: 20 })
    await flushPromises()
    expect(pending).toHaveLength(2)
    pending[1].resolve(VALID)
    await flushPromises()
    expect(wrapper.vm.valid).toBe(true)
  })
  it('validates concurrent requests and changes once', async () => {
    const pending = controlValidators()
    const wrapper = mountForm()
    const first = wrapper.vm.validate()
    await flushPromises()
    pending[0].resolve(INVALID)
    await first
    const name = getField(wrapper, 'name')
    name.vm.$emit('update:modelValue', 'a')
    name.vm.$emit('update:modelValue', 'ab')
    await flushPromises()
    const joined = wrapper.vm.validate()
    expect(pending).toHaveLength(2)
    expect(pending[1].data).toEqual({ name: 'ab' })
    pending[1].resolve(INVALID)
    expect(await joined).toEqual(INVALID)
    expect(pending).toHaveLength(2)
  })
  it('joins the requests made by synchronous effects of the validation state', async () => {
    const pending = controlValidators()
    const wrapper = mountForm()
    const requests = []
    const stop = watch(() => wrapper.vm.validating, validating => { if (validating) requests.push(wrapper.vm.validate()) }, { flush: 'sync' })
    requests.push(wrapper.vm.validate())
    await flushPromises()
    stop()
    expect(pending).toHaveLength(1)
    expect(requests[1]).toBe(requests[0])
    pending[0].resolve(INVALID)
    expect(await Promise.all(requests)).toEqual([INVALID, INVALID])
  })
  it('retries a validation made obsolete by a later change', async () => {
    const pending = controlValidators()
    const wrapper = mountForm()
    const validation = wrapper.vm.validate()
    await flushPromises()
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'abc')
    await flushPromises()
    pending[0].resolve(VALID)
    await flushPromises()
    expect(pending).toHaveLength(2)
    expect(pending[1].data).toEqual({ name: 'abc' })
    pending[1].resolve(INVALID)
    expect(await validation).toEqual(INVALID)
  })
  it('leaves the form unvalidated when reset during a pending validation', async () => {
    const pending = controlValidators()
    const gate = Promise.withResolvers()
    const wrapper = mountForm({ handlers: { '/country': async () => { await gate.promise } } })
    const change = wrapper.vm.setValue('/country', 'FR')
    const validation = wrapper.vm.validate()
    await flushPromises()
    const resetting = wrapper.vm.reset()
    gate.resolve()
    await Promise.all([change, resetting])
    await flushPromises()
    expect(pending).toHaveLength(0)
    expect(await validation).toBeUndefined()
    expect([wrapper.vm.valid, wrapper.vm.errors, wrapper.vm.validating]).toEqual([undefined, [], false])
  })
  it('stops validating the changes after a reset', async () => {
    const pending = controlValidators()
    const gate = Promise.withResolvers()
    const wrapper = mountForm({ handlers: { '/country': async () => { await gate.promise } } })
    const validation = wrapper.vm.validate()
    await flushPromises()
    pending[0].resolve(INVALID)
    await validation
    getField(wrapper, 'country').vm.$emit('update:modelValue', 'FR')
    await flushPromises()
    const resetting = wrapper.vm.reset()
    gate.resolve()
    await resetting
    await flushPromises()
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'A')
    await flushPromises()
    expect(pending).toHaveLength(1)
    expect(wrapper.vm.valid).toBeUndefined()
    expect(getTexts(wrapper)).toEqual(['name=A[0]', 'note=[0]', 'country=[0]', 'city=[0]'])
  })
  it('does not join a validation requested before a reset', async () => {
    const pending = controlValidators()
    const wrapper = mountForm()
    const before = wrapper.vm.validate()
    const resetting = wrapper.vm.reset()
    const after = wrapper.vm.validate()
    expect(after).not.toBe(before)
    await resetting
    await flushPromises()
    expect(await before).toBeUndefined()
    expect(pending).toHaveLength(1)
    pending[0].resolve(INVALID)
    expect(await after).toEqual(INVALID)
  })
  it('cancels a pending validation when unmounted', async () => {
    const pending = controlValidators()
    const gate = Promise.withResolvers()
    const wrapper = mountForm({ handlers: { '/country': async () => { await gate.promise } } })
    const change = wrapper.vm.setValue('/country', 'FR')
    const validation = wrapper.vm.validate()
    await flushPromises()
    wrapper.unmount()
    gate.resolve()
    await change
    await flushPromises()
    expect(await validation).toBeUndefined()
    expect(pending).toHaveLength(0)
  })
  it('does not publish a running validation once unmounted', async () => {
    const pending = controlValidators()
    const wrapper = mountForm()
    const vm = wrapper.vm
    const validation = vm.validate()
    await flushPromises()
    wrapper.unmount()
    pending[0].resolve(INVALID)
    expect(await validation).toBeUndefined()
    expect(vm.valid).toBeUndefined()
    expect(await vm.validate()).toBeUndefined()
  })
  it('reports the failures of field updates to Vue', async () => {
    const errorHandler = vi.fn()
    const wrapper = mountForm({ handlers: { '/name': () => { throw new Error('Handler failure') } } }, { errorHandler })
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'Alice')
    await flushPromises()
    expect(errorHandler).toHaveBeenCalledTimes(1)
    expect(errorHandler.mock.calls[0][0].message).toBe('Handler failure')
  })
  it('reports the failures of validations made again to Vue', async () => {
    const pending = controlValidators()
    const errorHandler = vi.fn()
    const wrapper = mountForm({}, { errorHandler })
    const validation = wrapper.vm.validate()
    await flushPromises()
    pending[0].resolve(INVALID)
    await validation
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'Alice')
    await flushPromises()
    pending[1].reject(new Error('Validator failure'))
    await flushPromises()
    expect(errorHandler.mock.calls.map(([error]) => error.message)).toEqual(['Validator failure'])
    expect(wrapper.vm.validating).toBe(false)
  })
  it('validates the model left by a failed cascade', async () => {
    const errorHandler = vi.fn()
    const wrapper = mountForm({ initialValues: { name: 'A', city: 'Lyon' }, handlers: { '/country': async ({ setValue }) => { await setValue('/name', 'Alice'); throw new Error('Cascade failure') } } }, { errorHandler })
    await wrapper.vm.validate()
    getField(wrapper, 'country').vm.$emit('update:modelValue', 'FR')
    await flushPromises()
    expect(errorHandler.mock.calls.map(([error]) => error.message)).toEqual(['Cascade failure'])
    expect(wrapper.vm.values).toEqual({ name: 'Alice', city: 'Lyon', country: 'FR' })
    expect(wrapper.vm.valid).toBe(true)
  })
})
