import { defineAsyncComponent, defineComponent, h, isReadonly, nextTick, ref, toRaw, watch } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { QExpansionItem, QFile, QInput, QSelect, QTab, QTabPanels, QTabs } from 'quasar'
import { AssertionError } from '@kalisio/common-core/predicates'
import { validate as createValidator } from '@kalisio/common-core/operators/validate'
import QeForm from '../../src/components/QeForm.vue'
import QeFieldGroup from '../../src/components/QeFieldGroup.vue'
import { field } from '../../src/utilities/field.js'
import { i18n } from '../setup.js'

// The real validator, observed so that it can be replaced by a controlled one
vi.mock('@kalisio/common-core/operators/validate', async importOriginal => {
  const actual = await importOriginal()
  return { ...actual, validate: vi.fn(actual.validate) }
})

const INVALID = { valid: false, errors: [{ instancePath: '/name', keyword: 'minLength', params: {}, message: 'too short' }] }
const VALID = { valid: true, errors: [] }

// A field following the Quasar field contract, which displays its label, its value and 1 when it is in error
const TestField = defineComponent({
  name: 'TestField',
  props: {
    modelValue: { type: null, default: undefined },
    error: { type: Boolean, default: false },
    errorMessage: { type: String, default: undefined },
    label: { type: String, default: undefined },
    loadingOnSetup: { type: Boolean, default: false }
  },
  emits: ['update:modelValue', 'update:loading'],
  setup (props, { emit }) {
    if (props.loadingOnSetup) emit('update:loading', true)
    return () => h('div', { class: 'test-field' }, `${props.label}=${props.modelValue ?? ''}[${props.error ? 1 : 0}]`)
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

// A control without the Quasar field contract, which displays its value
const Control = defineComponent({
  name: 'Control',
  props: { modelValue: { type: null, default: undefined } },
  emits: ['update:modelValue'],
  setup: props => () => h('span', { class: 'control' }, String(props.modelValue ?? ''))
})

// Registered in the application of each test, as applications register their components
const COMPONENTS = { TestField, OtherField, SlotField, Badge, ControlField: field.adapt(Control) }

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

function mountForm (props = {}, config = {}, components = {}) {
  return mount(QeForm, { props: { schema: createSchema(), ...props }, global: { components: { ...COMPONENTS, ...components }, config } })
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

describe.each(['standard', 'extended'])('QeForm with a %s Composer', composer => {
  beforeEach(() => {
    i18n.global.locale.value = 'fr'
    i18n.global.fallbackLocale.value = 'en'
    i18n.global.setLocaleMessage('fr', {
      form: { name: 'Nom', location: 'Lieu', fullName: 'Nom complet', nameRequired: 'Saisissez votre nom', nameTooShort: 'Saisissez au moins {limit} caractères', matches: '{count} résultat | {count} résultats' }
    })
    i18n.global.setLocaleMessage('en', {
      form: { name: 'Name', hint: 'Use your legal name', placeholder: 'Enter your name', emailInvalid: 'Enter a valid {format} address', matches: '{count} match | {count} matches' }
    })
    if (composer === 'extended') {
      i18n.global.tie = vi.fn((...args) => i18n.global.t(...args))
    }
  })

  it.each(['flat', 'collapsible', 'tabs'])('translates group labels in the %s layout', layout => {
    const schema = createSchema()
    schema.groups[0].label = 'form.location'
    const wrapper = mountForm({ layout, schema })
    const label = layout === 'flat'
      ? wrapper.get('.qe-form__title').text()
      : wrapper.getComponent(layout === 'tabs' ? QTab : QExpansionItem).props('label')
    expect(label).toBe('Lieu')
    if (composer === 'extended') expect(i18n.global.tie).toHaveBeenCalledWith('form.location')
  })

  it.each(['flat', 'collapsible', 'tabs'])('reactively merges shared field props in the %s layout', async layout => {
    const schema = createSchema()
    const ownProps = { label: 'country', outlined: false, controlProps: { own: true } }
    schema.properties.country.field.props = ownProps
    schema.properties.country.field.component = 'SlotField'
    schema.properties.country.field.slots = { append: { component: 'Badge', props: { text: 'Info' } } }
    const originalSchema = structuredClone(schema)
    const fieldProps = ref({ outlined: true, dense: true, hint: { $t: 'form.name' }, controlProps: { shared: true } })
    const wrapper = mountForm({ layout, schema, fieldProps: fieldProps.value })
    const grouped = wrapper.getComponent(SlotField)
    const ungrouped = getField(wrapper, 'note')

    expect(grouped.vm.$attrs).toMatchObject({ outlined: false, dense: true, hint: 'Nom' })
    expect(grouped.vm.$attrs.controlProps).toEqual({ own: true })
    expect(ungrouped.vm.$attrs).toMatchObject({ outlined: true, dense: true, hint: 'Nom', controlProps: { shared: true } })
    expect(wrapper.getComponent(Badge).vm.$attrs).toEqual({})

    fieldProps.value.dense = false
    i18n.global.locale.value = 'en'
    await nextTick()
    expect(grouped.vm.$attrs).toMatchObject({ dense: false, hint: 'Name' })
    expect(ungrouped.vm.$attrs).toMatchObject({ dense: false, hint: 'Name' })

    await wrapper.setProps({ fieldProps: { filled: true, outlined: true } })
    expect(grouped.vm.$attrs).toEqual({ filled: true, outlined: false, controlProps: { own: true } })
    expect(ungrouped.vm.$attrs).toEqual({ filled: true, outlined: true })
    expect(wrapper.vm.getSchema('/country').field.props).toEqual(ownProps)
    expect(schema).toEqual(originalSchema)
    expect(fieldProps.value.hint).toEqual({ $t: 'form.name' })
    wrapper.unmount()
  })

  it('translates field props while preserving literal text, unknown keys and schema values', async () => {
    const schema = createSchema()
    const fieldProps = {
      label: 'form.name',
      hint: 'form.hint',
      placeholder: 'form.placeholder',
      maxlength: 30,
      title: 'form.name'
    }
    schema.properties.name.field.props = { ...fieldProps }
    schema.properties.note.field.props = {
      label: 'Literal text',
      hint: 'form.unknown',
      placeholder: ''
    }
    const originalSchema = structuredClone(schema)
    const wrapper = mountForm({ schema })
    const name = getField(wrapper, 'Nom')
    expect(name.vm.$attrs).toEqual({ hint: 'Use your legal name', placeholder: 'Enter your name', maxlength: 30, title: 'form.name' })
    expect(getField(wrapper, 'Literal text').vm.$attrs).toEqual({ hint: 'form.unknown', placeholder: '' })
    expect(wrapper.vm.getSchema('/name').field.props).toEqual(fieldProps)
    if (composer === 'extended') {
      for (const key of [fieldProps.label, fieldProps.hint, fieldProps.placeholder]) {
        expect(i18n.global.tie).toHaveBeenCalledWith(key)
      }
    }

    i18n.global.locale.value = 'en'
    await nextTick()
    expect(getField(wrapper, 'Name')).toBeDefined()

    i18n.global.locale.value = 'fr'
    await wrapper.vm.patchSchema('/name', { field: { props: { label: 'form.fullName', hint: null, placeholder: 'Updated placeholder' } } })
    await nextTick()
    expect(getField(wrapper, 'Nom complet').vm.$attrs).toEqual({ hint: null, placeholder: 'Updated placeholder', maxlength: 30, title: 'form.name' })
    expect(wrapper.vm.getSchema('/name').field.props).toEqual({ ...fieldProps, label: 'form.fullName', hint: null, placeholder: 'Updated placeholder' })
    expect(schema).toEqual(originalSchema)
  })
  it('translates slot props in order and preserves descriptors through locale changes and patches', async () => {
    const translated = { component: 'Badge', props: { label: 'form.name', hint: 'form.hint', placeholder: 'form.placeholder', title: 'form.name' } }
    const literal = { component: 'Badge', props: { label: 'Literal text', hint: 'form.unknown', placeholder: '' } }
    const schema = createSlotSchema({ append: [translated, literal] })
    const originalSchema = structuredClone(schema)
    const wrapper = mountForm({ schema })
    const badges = () => wrapper.findAllComponents(Badge).map(badge => badge.vm.$attrs)
    expect(badges()).toEqual([
      { label: 'Nom', hint: 'Use your legal name', placeholder: 'Enter your name', title: 'form.name' },
      literal.props
    ])
    if (composer === 'extended') {
      for (const key of [translated.props.label, translated.props.hint, translated.props.placeholder]) {
        expect(i18n.global.tie).toHaveBeenCalledWith(key)
      }
    }
    i18n.global.locale.value = 'en'
    await nextTick()
    expect(badges().map(({ label }) => label)).toEqual(['Name', 'Literal text'])
    i18n.global.locale.value = 'fr'
    const patched = { ...translated, props: { ...translated.props, label: 'form.fullName', hint: null } }
    const slots = { append: [literal, patched] }
    const originalPatch = structuredClone(slots)
    await wrapper.vm.patchSchema('/name', { field: { slots } })
    await nextTick()
    expect(badges()).toEqual([
      literal.props,
      { label: 'Nom complet', hint: null, placeholder: 'Enter your name', title: 'form.name' }
    ])
    expect(wrapper.vm.getSchema('/name').field.slots).toEqual(originalPatch)
    expect(slots).toEqual(originalPatch)
    expect(schema).toEqual(originalSchema)
  })
  it('resolves explicit descriptors in nested props and slots without changing values or schema', async () => {
    const schema = createSlotSchema({ append: { component: 'Badge', props: { text: { $t: 'form.location' } } } })
    const options = [{ label: { $t: 'form.name' }, value: 'form.name' }]
    const controlProps = { label: { $t: 'form.name' }, title: 'form.name', markers: true }
    const hint = { $t: 'form.matches', params: { count: 2 } }
    schema.properties.name.field.props = { label: 'name', options, controlProps, hint }
    const originalSchema = structuredClone(schema)
    const wrapper = mountForm({ schema, values: { name: 'form.name' } })
    const attrs = () => wrapper.getComponent(SlotField).vm.$attrs

    expect(attrs()).toEqual({
      options: [{ label: 'Nom', value: 'form.name' }],
      controlProps: { label: 'Nom', title: 'form.name', markers: true },
      hint: '2 résultats'
    })
    expect(wrapper.getComponent(Badge).text()).toBe('Lieu')
    i18n.global.locale.value = 'en'
    await nextTick()
    expect(attrs().options).toEqual([{ label: 'Name', value: 'form.name' }])
    expect(attrs().controlProps.label).toBe('Name')
    expect(attrs().hint).toBe('2 matches')
    expect(wrapper.getComponent(Badge).text()).toBe('form.location')
    expect(wrapper.vm.getValue('/name')).toBe('form.name')
    expect(wrapper.vm.getSchema('/name').field.props).toEqual(originalSchema.properties.name.field.props)

    await wrapper.vm.patchSchema('/name', { field: { props: { hint: { params: { count: 1 } } } } })
    expect(attrs().hint).toBe('1 match')
    i18n.global.locale.value = 'fr'
    await nextTick()
    expect(attrs().hint).toBe('1 résultat')
    expect(schema).toEqual(originalSchema)
  })
  it('preserves ordinary prop objects and arrays through locale changes', async () => {
    const schema = createSchema()
    schema.properties.name.field.props = {
      label: 'form.name',
      settings: [
        { $t: 'form.name', params: null },
        { $t: 'form.name', params: ['name'] },
        { $t: 'form.name', params: 'name' },
        { $t: 'form.name', params: undefined },
        { $t: 'form.name', params: 1 },
        { $t: 'form.name', extra: true },
        { $t: '' },
        { value: NaN }
      ],
      controlProps: { label: { $t: 'form.name' }, settings: { name: 'form.name' } }
    }
    const wrapper = mountForm({ schema })
    const original = wrapper.vm.getSchema('/name').field.props
    const attrs = getField(wrapper, 'Nom').vm.$attrs
    expect(toRaw(attrs.settings)).toBe(toRaw(original.settings))
    expect(toRaw(attrs.controlProps.settings)).toBe(toRaw(original.controlProps.settings))

    i18n.global.locale.value = 'en'
    await nextTick()
    const updated = getField(wrapper, 'Name').vm.$attrs
    expect(updated.settings).toBe(attrs.settings)
    expect(updated.controlProps.label).toBe('Name')
    expect(toRaw(updated.controlProps.settings)).toBe(toRaw(original.controlProps.settings))
  })
  it('resolves keyword messages for nested fields and preserves localized Ajv errors', async () => {
    const schema = {
      type: 'object',
      properties: {
        profile: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', minLength: 2, field: { component: 'TestField', props: { label: 'name' }, messages: { required: 'form.nameRequired', minLength: 'form.nameTooShort' } } },
            email: { type: 'string', format: 'email', field: { component: 'TestField', props: { label: 'email' }, messages: { format: 'form.emailInvalid' } } },
            terms: { const: true, field: { component: 'TestField', props: { label: 'terms' }, messages: { const: 'Accept the terms' } } },
            city: { type: 'string', minLength: 2, field: { component: 'TestField', props: { label: 'city' }, messages: { required: 'Choose a city' } } },
            note: { type: 'string', field: { component: 'TestField', props: { label: 'note' }, messages: { type: 'Enter text' } } }
          }
        }
      }
    }
    const create = createValidator.getMockImplementation()
    createValidator.mockImplementationOnce(schema => {
      const validate = create(schema)
      return values => validate(values, { locale: 'fr' })
    })
    const wrapper = mountForm({ schema, values: { profile: { email: 'invalid', terms: false, city: 'A', note: 'OK' } } })
    const result = await wrapper.vm.validate()
    expect(getField(wrapper, 'name').props('errorMessage')).toBe('Saisissez votre nom')
    expect(getField(wrapper, 'email').props('errorMessage')).toBe('Enter a valid email address')
    expect(getField(wrapper, 'terms').props('errorMessage')).toBe('Accept the terms')
    expect(getField(wrapper, 'city').props('errorMessage')).toBe('ne doit pas faire moins de 2 caractères')
    expect(getField(wrapper, 'note').props('error')).toBe(false)
    expect(getField(wrapper, 'note').props('errorMessage')).toBeUndefined()
    expect(wrapper.vm.errors).toEqual(result.errors)
    expect(result.errors[0]).toMatchObject({
      keyword: 'required',
      instancePath: '/profile',
      params: { missingProperty: 'name' },
      message: 'requiert la propriété name'
    })
    await wrapper.vm.setValue('/profile/name', 'A')
    await wrapper.vm.validate()
    expect(getField(wrapper, 'name').props('errorMessage')).toBe('Saisissez au moins 2 caractères')
    if (composer === 'extended') {
      expect(i18n.global.tie).toHaveBeenCalledWith('form.nameRequired', { missingProperty: 'name' })
      expect(i18n.global.tie).toHaveBeenCalledWith('form.nameTooShort', { limit: 2 })
      expect(i18n.global.tie).toHaveBeenCalledWith('form.emailInvalid', { format: 'email' })
    }
  })
  it('updates the displayed message of the first error through patches and restores it on reset', async () => {
    const schema = createSchema()
    schema.properties.name.pattern = '^[a-z]+$'
    const originalMessages = { minLength: 'form.nameTooShort' }
    schema.properties.name.field.messages = originalMessages
    const originalSchema = structuredClone(schema)
    const wrapper = mountForm({ schema, values: { name: 'A', city: 'Paris' } })
    const { errors } = await wrapper.vm.validate()
    expect(errors.map(error => error.keyword)).toEqual(['minLength', 'pattern'])
    expect(getField(wrapper, 'name').props('errorMessage')).toBe('Saisissez au moins 2 caractères')
    await wrapper.vm.patchSchema('/name', { field: { messages: { pattern: 'Use lowercase letters' } } })
    expect(getField(wrapper, 'name').props('errorMessage')).toBe('Saisissez au moins 2 caractères')
    await wrapper.vm.patchSchema('/name', { field: { messages: { minLength: 'Enter a longer name' } } })
    expect(getField(wrapper, 'name').props('errorMessage')).toBe('Enter a longer name')
    expect(wrapper.vm.errors).toEqual(errors)
    expect(errors[0]).toMatchObject({ params: { limit: 2 }, message: 'must NOT have fewer than 2 characters' })
    expect(wrapper.vm.getSchema('/name').field.messages).toEqual({ minLength: 'Enter a longer name', pattern: 'Use lowercase letters' })
    await wrapper.vm.reset()
    expect(getField(wrapper, 'name').props('errorMessage')).toBeUndefined()
    await wrapper.vm.validate()
    expect(getField(wrapper, 'name').props('errorMessage')).toBe('Saisissez au moins 2 caractères')
    expect(wrapper.vm.getSchema('/name').field.messages).toEqual(originalMessages)
    expect(schema).toEqual(originalSchema)
  })
})

describe('QeForm rendering', () => {
  it('renders the ungrouped fields before the groups', () => {
    const wrapper = mountForm({ values: { name: 'Alice', country: 'FR' } })
    expect(getTexts(wrapper)).toEqual(['name=Alice[0]', 'note=[0]', 'country=FR[0]', 'city=[0]'])
    expect(wrapper.findAll('.qe-form__fields > div').map(container => container.classes())).toEqual([['col-12'], ['col-12'], ['col-6'], ['col-6']])
    expect(wrapper.find('section.qe-form__group .qe-form__title').text()).toBe('Location')
    expect(wrapper.findAllComponents(QeFieldGroup)).toHaveLength(2)
  })
  it('binds the Quasar field contract', async () => {
    const wrapper = mountForm({ values: { name: 'A', country: 'FR' } })
    await wrapper.vm.validate()
    await nextTick()
    const name = getField(wrapper, 'name')
    expect([name.props('modelValue'), name.props('error'), name.props('errorMessage')]).toEqual(['A', true, 'must NOT have fewer than 2 characters'])
    expect(name.vm.$attrs).toEqual({})
    const country = getField(wrapper, 'country')
    expect([country.props('modelValue'), country.props('error'), country.props('errorMessage')]).toEqual(['FR', false, undefined])
  })
  it('keeps the complete validation errors in the form', async () => {
    const wrapper = mountForm({ values: { name: 'A' } })
    await wrapper.vm.validate()
    expect(wrapper.vm.errors.map(error => [error.instancePath, error.keyword])).toEqual([['', 'required'], ['/name', 'minLength']])
    expect(isReadonly(wrapper.vm.errors)).toBe(true)
  })
  it('writes the field updates through the form', async () => {
    const wrapper = mountForm({ values: { name: 'Alice' } })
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
    const wrapper = mountForm({ values: { city: 'Lyon' } })
    await wrapper.vm.patchSchema('/city', { field: { class: 'col-12', props: { label: 'town' } } })
    await wrapper.vm.patchSchema('/note', { field: { component: 'OtherField' } })
    await nextTick()
    expect(getField(wrapper, 'town').props('modelValue')).toBe('Lyon')
    expect(wrapper.findAll('.qe-form__fields > div').map(container => container.classes())).toEqual([['col-12'], ['col-12'], ['col-6'], ['col-12']])
    expect(getField(wrapper, 'note').vm.$options.name).toBe('OtherField')
  })
  it('resolves the components by their names like Vue templates', async () => {
    const wrapper = mountForm()
    await wrapper.vm.patchSchema('/note', { field: { component: 'other-field' } })
    await nextTick()
    expect(getField(wrapper, 'note').vm.$options.name).toBe('OtherField')
  })
  it('reports the unregistered field components', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const schema = createSchema()
    schema.properties.note.field.component = 'MissingField'
    expect(() => mountForm({ schema }, { errorHandler: error => { throw error } })).toThrow("No component 'MissingField' registered for the field '/note'")
    warn.mockRestore()
  })
  it('renders asynchronous and adapted field components', async () => {
    const schema = createSchema()
    schema.properties.name.field.component = 'AsyncField'
    schema.properties.note.field.component = 'ControlField'
    const wrapper = mountForm({ schema, values: { name: 'Alice', note: 'Remark' } }, {}, { AsyncField: defineAsyncComponent(() => Promise.resolve(TestField)) })
    await flushPromises()
    expect(getTexts(wrapper)[0]).toBe('name=Alice[0]')
    expect(wrapper.find('.q-field .control').text()).toBe('Remark')
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'Bob')
    wrapper.findComponent(Control).vm.$emit('update:modelValue', 'Other remark')
    await flushPromises()
    expect(wrapper.vm.values).toEqual({ name: 'Bob', note: 'Other remark' })
  })
  it('exposes the form API', () => {
    const wrapper = mountForm()
    expect(Object.keys(wrapper.vm.$.exposed)).toEqual(['values', 'errors', 'valid', 'validating', 'loading', 'getValue', 'setValue', 'getSchema', 'patchSchema', 'validate', 'reset'])
  })
})

describe('QeForm values', () => {
  it('starts from the supplied values, completed with the schema defaults', () => {
    const schema = createSchema()
    schema.properties.note.default = 'None'
    const wrapper = mountForm({ schema, values: { name: 'Alice' } })
    expect(wrapper.vm.values).toEqual({ name: 'Alice', note: 'None' })
    expect(getTexts(wrapper)).toEqual(['name=Alice[0]', 'note=None[0]', 'country=[0]', 'city=[0]'])
  })
  it('edits a copy of the supplied values and restores them on reset', async () => {
    const values = Object.freeze({ name: 'Alice', city: 'Lyon' })
    const wrapper = mountForm({ values })
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'Bob')
    await flushPromises()
    expect([wrapper.vm.values, values]).toEqual([{ name: 'Bob', city: 'Lyon' }, { name: 'Alice', city: 'Lyon' }])
    await wrapper.vm.reset()
    expect(wrapper.vm.values).toEqual({ name: 'Alice', city: 'Lyon' })
  })
  it('reads the supplied values once', async () => {
    const values = { name: 'Alice' }
    const wrapper = mountForm({ values })
    values.name = 'Bob'
    await wrapper.setProps({ values: { name: 'Carol' } })
    expect([wrapper.vm.values, getTexts(wrapper)[0]]).toEqual([{ name: 'Alice' }, 'name=Alice[0]'])
    getField(wrapper, 'city').vm.$emit('update:modelValue', 'Paris')
    await flushPromises()
    await wrapper.vm.reset()
    expect(wrapper.vm.values).toEqual({ name: 'Alice' })
  })
  it('exposes the values of the form rather than the values prop', async () => {
    const supplied = { name: 'Alice' }
    const Parent = defineComponent({
      setup (props, { expose }) {
        const form = ref()
        expose({ form })
        return () => h(QeForm, { ref: form, schema: createSchema(), values: supplied })
      }
    })
    const wrapper = mount(Parent, { global: { components: COMPONENTS } })
    const form = wrapper.vm.form
    expect(form.values).not.toBe(supplied)
    expect(isReadonly(form.values)).toBe(true)
    getField(wrapper, 'name').vm.$emit('update:modelValue', 'Bob')
    await flushPromises()
    expect([form.values.name, wrapper.findComponent(QeForm).vm.values.name, supplied.name]).toEqual(['Bob', 'Bob', 'Alice'])
    expect(wrapper.findComponent(QeForm).props('values')).toBe(supplied)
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
    const wrapper = mountForm({ layout: 'collapsible', values: { name: 'Alice' } })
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
    const wrapper = mountForm({ schema: createTabsSchema(), values: { name: 'Alice' } })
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
    const wrapper = mountTabs({ values: { name: 'Alice', country: 'FR' } })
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
    const wrapper = mountTabs({ values: { name: 'Alice' } })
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
  it('renders the injected components in the native slots of the adapted fields', () => {
    const wrapper = mountForm({ schema: createSlotSchema({ prepend: { component: 'Badge', props: { text: 'a' } }, append: [{ component: 'Badge', props: { text: 'b' } }, { component: 'Badge', props: { text: 'c' } }] }, 'ControlField') })
    expect([wrapper.find('.q-field__prepend').text(), wrapper.find('.q-field__append').text()]).toEqual(['a', 'bc'])
  })
  it('reports the unregistered injected components', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const schema = createSlotSchema({ append: [{ component: 'Badge' }, { component: 'MissingBadge' }] })
    expect(() => mountForm({ schema }, { errorHandler: error => { throw error } })).toThrow("No component 'MissingBadge' registered for the 'append' slot of the field '/name'")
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

describe('QeForm with Quasar fields', () => {
  it('renders QInput, QSelect and QFile without adaptation', async () => {
    const schema = {
      type: 'object',
      properties: {
        name: { type: 'string', minLength: 3, field: { component: 'QInput', props: { label: 'Name' } } },
        country: { type: 'string', enum: ['FR', 'DE'], field: { component: 'QSelect', props: { label: 'Country', options: ['FR', 'DE'] } } },
        photo: { type: 'object', field: { component: 'QFile', props: { label: 'Photo' } } }
      },
      required: ['name', 'country', 'photo']
    }
    const wrapper = mountForm({ schema, values: { name: 'A' } }, {}, { QInput, QSelect, QFile })
    const messages = () => wrapper.findAll('.q-field').map(field => field.classes().includes('q-field--error') ? field.find('.q-field__messages').text() : '')
    expect(messages()).toEqual(['', '', ''])
    await wrapper.vm.validate()
    await nextTick()
    expect(messages()).toEqual(['must NOT have fewer than 3 characters', "must have required property 'country'", "must have required property 'photo'"])
    await wrapper.find('input').setValue('Alice')
    wrapper.findComponent(QSelect).vm.$emit('update:modelValue', 'FR')
    const photo = new File(['photo'], 'photo.png')
    wrapper.findComponent(QFile).vm.$emit('update:modelValue', photo)
    await flushPromises()
    expect(wrapper.vm.values).toEqual({ name: 'Alice', country: 'FR', photo })
    expect(wrapper.vm.valid).toBe(true)
    expect(messages()).toEqual(['', '', ''])
    expect([wrapper.findComponent(QSelect).props('modelValue'), wrapper.findComponent(QFile).props('modelValue')]).toEqual(['FR', photo])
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
    const wrapper = mountForm({ values: { name: 'A' } })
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
    const wrapper = mountForm({ values: { name: 'Alice' }, handlers: { '/country': async ({ setValue }) => { await gate.promise; await setValue('/city', 'Paris') } } })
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
    expect(await joined).toEqual({ ...INVALID, values: { name: 'ab' } })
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
    expect(await Promise.all(requests)).toEqual([{ ...INVALID, values: {} }, { ...INVALID, values: {} }])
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
    expect(await validation).toEqual({ ...INVALID, values: { name: 'abc' } })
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
    expect(await after).toEqual({ ...INVALID, values: {} })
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
    const wrapper = mountForm({ values: { name: 'A', city: 'Lyon' }, handlers: { '/country': async ({ setValue }) => { await setValue('/name', 'Alice'); throw new Error('Cascade failure') } } }, { errorHandler })
    await wrapper.vm.validate()
    getField(wrapper, 'country').vm.$emit('update:modelValue', 'FR')
    await flushPromises()
    expect(errorHandler.mock.calls.map(([error]) => error.message)).toEqual(['Cascade failure'])
    expect(wrapper.vm.values).toEqual({ name: 'Alice', city: 'Lyon', country: 'FR' })
    expect(wrapper.vm.valid).toBe(true)
  })
})
