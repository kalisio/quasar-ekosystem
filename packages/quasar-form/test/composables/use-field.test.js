import { defineComponent, h, reactive } from 'vue'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { useField } from '../../src/composables/use-field.js'

enableAutoUnmount(afterEach)

const Field = defineComponent({
  props: { errors: { type: Array, default: undefined } },
  setup (props) {
    const { hasError, errorMessage } = useField(props)
    return () => h('span', { class: { error: hasError.value } }, errorMessage.value)
  }
})

describe('useField', () => {
  it.each([
    [{}],
    [{ errors: undefined }],
    [{ errors: null }],
    [{ errors: [] }]
  ])('reports no error for %j', props => {
    const { hasError, errorMessage } = useField(props)
    expect(hasError.value).toBe(false)
    expect(errorMessage.value).toBe('')
  })
  it('reports the message of the first error', () => {
    const { hasError, errorMessage } = useField({ errors: [{ message: 'must be a string' }, { message: 'must not be empty' }] })
    expect(hasError.value).toBe(true)
    expect(errorMessage.value).toBe('must be a string')
  })
  it('reports a single error', () => {
    const { hasError, errorMessage } = useField({ errors: [{ message: 'is required' }] })
    expect(hasError.value).toBe(true)
    expect(errorMessage.value).toBe('is required')
  })
  it.each([{ keyword: 'custom' }, { message: null }, { message: '' }])('uses an empty message for %j', error => {
    const { hasError, errorMessage } = useField({ errors: [error, { message: 'second message' }] })
    expect(hasError.value).toBe(true)
    expect(errorMessage.value).toBe('')
  })
  it('updates when the errors are replaced', () => {
    const props = reactive({ errors: [] })
    const { hasError, errorMessage } = useField(props)
    props.errors = [{ message: 'must be a string' }]
    expect([hasError.value, errorMessage.value]).toEqual([true, 'must be a string'])
    props.errors = undefined
    expect([hasError.value, errorMessage.value]).toEqual([false, ''])
  })
  it('updates when the errors are modified in place', () => {
    const props = reactive({ errors: [] })
    const { hasError, errorMessage } = useField(props)
    props.errors.push({ message: 'must be a string' })
    expect([hasError.value, errorMessage.value]).toEqual([true, 'must be a string'])
    props.errors.unshift({ message: 'is required' })
    expect(errorMessage.value).toBe('is required')
    props.errors[0].message = 'must be present'
    expect(errorMessage.value).toBe('must be present')
    props.errors.splice(0)
    expect([hasError.value, errorMessage.value]).toEqual([false, ''])
  })
  it('works with component props', async () => {
    const wrapper = mount(Field)
    expect(wrapper.text()).toBe('')
    expect(wrapper.classes()).not.toContain('error')
    await wrapper.setProps({ errors: [{ message: 'is required' }] })
    expect(wrapper.text()).toBe('is required')
    expect(wrapper.classes()).toContain('error')
    await wrapper.setProps({ errors: [] })
    expect(wrapper.text()).toBe('')
    expect(wrapper.classes()).not.toContain('error')
  })
})
