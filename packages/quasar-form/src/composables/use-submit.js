import { isRef, readonly, ref } from 'vue'
import { assert, is } from '@kalisio/common-core/predicates'
import { getLogger } from '@kalisio/common-core/runtime'

const logger = getLogger(['quasar-form', 'use-submit'])

// A form instance, such as a useForm() or QeForm instance, or a template ref to QeForm
function isForm (value) {
  return isRef(value) || is.function(value?.validate)
}

function isOptionalFunction (value) {
  return value === undefined || is.function(value)
}

// Submits the values validated by a form. The form is validated first, and nothing is submitted when the validation
// fails, is cancelled or becomes obsolete. before() prepares the payload from the validated values, action() submits it
// and after() processes its result, which submit() returns. Each of them may be synchronous or asynchronous.
export function useSubmit (form, options) {
  assert.that(form, isForm, 'The form must be a form instance or a template ref to a form')
  assert.that(options, is.plainObject, 'The submission options must be a plain object')
  const { before, action, after } = options
  assert.all([
    { value: action, validator: is.function, message: 'The submission action must be a function' },
    { value: before, validator: isOptionalFunction, message: 'The before hook must be a function' },
    { value: after, validator: isOptionalFunction, message: 'The after hook must be a function' }
  ])
  const submitting = ref(false)
  // Running submission, shared by the requests made meanwhile
  let running

  // Changes the state, even when a synchronous observer of the state throws. The error is reported rather than thrown,
  // so that it alters neither the submission nor its outcome. The shared logger never throws, even when its
  // implementation fails.
  function setSubmitting (value) {
    try {
      submitting.value = value
    } catch (error) {
      logger.error(error, 'submitting')
    }
  }

  async function run () {
    // Let synchronous observers of the submitting state join the submission before it starts, as with QeForm validation
    await Promise.resolve()
    // Read when the submission starts, since a template ref is set once the form is mounted
    const target = isRef(form) ? form.value : form
    assert.that(target, value => is.function(value?.validate), 'The form to submit is not available')
    const result = await target.validate()
    // Undefined when the validation is cancelled or becomes obsolete
    if (result?.valid !== true) return undefined
    // The values that were validated, rather than the live values, which may change during the submission. The before
    // hook may transform them into the payload, which is not validated again.
    const payload = before ? await before(result.values) : result.values
    const response = await action(payload)
    if (after) await after(response)
    return response
  }

  function submit () {
    // Shared rather than queued, so that a submission requested while another one runs is not sent twice
    if (running) return running
    // Assigned before the state is published, so that a request made by a synchronous observer of the state shares it
    running = run().finally(() => {
      // Cleared first, so that a request made by a synchronous observer of the end of the submission starts a new one
      running = undefined
      setSubmitting(false)
    })
    setSubmitting(true)
    return running
  }

  return { submit, submitting: readonly(submitting) }
}
