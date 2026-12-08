import { QBadge, QIcon, QInput, QSelect, QToggle } from 'quasar'
import { ComponentRegistry, fieldAdapter } from '@kalisio/quasar-form'
import InfoButton from './components/info-button.js'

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

// Components available to the forms of the application, by the names used in the schemas
export const registry = new ComponentRegistry()
// Field components
registry.register('QInput', QInput, quasarField)
registry.register('QSelect', QSelect, quasarField)
// QToggle has no error display
registry.register('QToggle', QToggle, fieldAdapter())
// Components injected into the slots of the fields
registry.register('QIcon', QIcon)
registry.register('QBadge', QBadge)
registry.register('InfoButton', InfoButton)
