import { QInput, QSelect, QToggle } from 'quasar'
import { FieldRegistry, fieldAdapter } from '@kalisio/quasar-form'

// Ajv reports a missing property on its parent object, with a message that names the property
function getMessage (error) {
  return error.keyword === 'required' ? 'This field is required' : error.message
}

// Shared by the components built on QField, which display the first error of the field below it
const quasarField = fieldAdapter({
  props: ({ errors }) => ({
    error: errors.length > 0,
    errorMessage: errors.length > 0 ? getMessage(errors[0]) : undefined
  })
})

// Field components available to the forms of the application, by the names used in the schemas
export const registry = new FieldRegistry()
registry.register('QInput', QInput, quasarField)
registry.register('QSelect', QSelect, quasarField)
// QToggle has no error display
registry.register('QToggle', QToggle, fieldAdapter())
