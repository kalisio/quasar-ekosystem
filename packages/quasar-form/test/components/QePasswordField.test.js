import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { QInput } from 'quasar'
import { random } from '@kalisio/common-core/utilities'
import { QePasswordField } from '../../src/index.js'
import { i18n } from '../setup.js'

function mountField (options = {}) {
  return mount(QePasswordField, {
    global: { stubs: { QTooltip: { template: '<span role="tooltip"><slot /></span>' } } },
    ...options
  })
}

function action (wrapper, label) {
  return wrapper.get(`button[aria-label="${label}"]`)
}

describe('QePasswordField', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })
  it('masks the value initially and toggles visibility without changing the model', async () => {
    const wrapper = mountField({ props: { modelValue: 'secret' } })
    const input = wrapper.get('input')
    expect(input.attributes('type')).toBe('password')
    expect(input.element.value).toBe('secret')
    await action(wrapper, 'Show password').trigger('click')
    expect(input.attributes('type')).toBe('text')
    expect(input.element.value).toBe('secret')
    await action(wrapper, 'Hide password').trigger('click')
    expect(input.attributes('type')).toBe('password')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
  it('keeps the input single-line and masked when given textarea props', () => {
    const wrapper = mountField({ attrs: { type: 'textarea', autogrow: true } })
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(wrapper.get('input').attributes('type')).toBe('password')
  })
  it('emits edits and displays model values supplied by the parent', async () => {
    const wrapper = mountField({ props: { modelValue: 'initial' } })
    const input = wrapper.get('input')
    await input.setValue('typed')
    expect(wrapper.emitted('update:modelValue')).toEqual([['typed']])
    await wrapper.setProps({ modelValue: 'parent value' })
    expect(input.element.value).toBe('parent value')
  })
  it('offers generation only when enabled and generates only on activation', async () => {
    const password = vi.spyOn(random, 'password').mockReturnValue('generated')
    const wrapper = mountField()
    expect(wrapper.find('button[aria-label="Generate password"]').exists()).toBe(false)
    await wrapper.setProps({ generate: true })
    expect(password).not.toHaveBeenCalled()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await action(wrapper, 'Generate password').trigger('click')
    expect(password).toHaveBeenCalledExactlyOnceWith(undefined)
    expect(wrapper.emitted('update:modelValue')).toEqual([['generated']])
    expect(wrapper.get('input').attributes('type')).toBe('password')
  })
  it.each([
    ['default', undefined, 12, 1, 1],
    ['custom', Object.freeze({ length: 10, digits: 3, specials: 2 }), 10, 3, 2],
    ['digits only', Object.freeze({ length: 10, digits: 10, specials: 0 }), 10, 10, 0]
  ])('forwards %s options unchanged and emits the requested password', async (_, passwordOptions, length, digits, specials) => {
    const password = vi.spyOn(random, 'password')
    const wrapper = mountField({ props: { generate: true, passwordOptions } })
    await action(wrapper, 'Generate password').trigger('click')
    expect(password.mock.calls[0][0]).toBe(passwordOptions)
    const generated = wrapper.emitted('update:modelValue')[0][0]
    expect(generated).toHaveLength(length)
    expect(generated.match(/\d/g) ?? []).toHaveLength(digits)
    expect(generated.match(/[^a-zA-Z\d]/g) ?? []).toHaveLength(specials)
    expect(generated.match(/[a-zA-Z]/g) ?? []).toHaveLength(length - digits - specials)
  })
  it.each(['disable', 'readonly'])('blocks generation when %s is set', async prop => {
    const password = vi.spyOn(random, 'password')
    const wrapper = mountField({ props: { generate: true }, attrs: { [prop]: '' } })
    const button = action(wrapper, 'Generate password')
    expect(button.element.disabled).toBe(true)
    expect(wrapper.get('input').element[prop === 'disable' ? 'disabled' : 'readOnly']).toBe(true)
    expect(action(wrapper, 'Show password').element.disabled).toBe(prop === 'disable')
    await button.trigger('click')
    expect(password).not.toHaveBeenCalled()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
  it('forwards QInput properties, native input attributes and events', async () => {
    const onKeydown = vi.fn()
    const wrapper = mountField({ attrs: { outlined: true, label: 'Password', autocomplete: 'new-password', onKeydown } })
    expect(wrapper.getComponent(QInput).props()).toMatchObject({ outlined: true, label: 'Password' })
    const input = wrapper.get('input')
    expect(input.attributes('autocomplete')).toBe('new-password')
    await input.trigger('keydown', { key: 'a' })
    expect(onKeydown).toHaveBeenCalledTimes(1)
  })
  it('composes the consumer append slot with both actions and forwards other slots', () => {
    const wrapper = mountField({
      props: { generate: true },
      slots: {
        append: () => h('span', { class: 'consumer-append' }, 'Appended content'),
        prepend: () => h('span', { class: 'consumer-prepend' }, 'Prepended content')
      }
    })
    expect(wrapper.get('.q-field__prepend .consumer-prepend').text()).toBe('Prepended content')
    const append = wrapper.get('.q-field__append')
    expect(append.get('.consumer-append').text()).toBe('Appended content')
    expect(append.findAll('button')).toHaveLength(2)
  })
  it('translates tooltips and button labels when the locale changes', async () => {
    i18n.global.setLocaleMessage('fr', { QePasswordField: { showPassword: 'Afficher', hidePassword: 'Masquer', generatePassword: 'Générer' } })
    const wrapper = mountField({ props: { generate: true } })
    i18n.global.locale.value = 'fr'
    await nextTick()
    expect(action(wrapper, 'Afficher').get('[role="tooltip"]').text()).toBe('Afficher')
    expect(action(wrapper, 'Générer').get('[role="tooltip"]').text()).toBe('Générer')
    await action(wrapper, 'Afficher').trigger('click')
    expect(action(wrapper, 'Masquer').get('[role="tooltip"]').text()).toBe('Masquer')
  })
})
