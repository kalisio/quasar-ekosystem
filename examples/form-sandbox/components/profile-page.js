import { computed, defineComponent, reactive, ref } from 'vue'
import { useQuasar } from 'quasar'
import { QeForm, useSubmit } from '@kalisio/quasar-form'
import schema from '../schemas/profile.json'
import { handlers } from '../handlers/profile.js'
import { saveProfile } from '../services/profiles.js'
import FormState from './form-state.js'

// Presentations of the groups supported by QeForm
const LAYOUTS = [
  { label: 'Flat', value: 'flat' },
  { label: 'Collapsible', value: 'collapsible' },
  { label: 'Tabs', value: 'tabs' }
]

// Parts of the profile that the form edits, through the fields prop of QeForm
const SCOPES = [
  { label: 'Full profile', value: 'full', fields: undefined },
  { label: 'Personal only', value: 'personal', fields: ['/personal'] }
]

export default defineComponent({
  name: 'ProfilePage',
  components: { QeForm, FormState },
  setup () {
    const $q = useQuasar()
    const form = ref()
    const layout = ref('tabs')
    const scope = ref('full')
    // Read once by QeForm, which is mounted again when the scope changes
    const fields = computed(() => SCOPES.find(({ value }) => value === scope.value).fields)
    // Shown in the development panel: the save requests, the requests sent to the service and the last submission
    const submission = reactive({ requested: 0, sent: 0, payload: undefined, response: undefined })
    const { submit, submitting } = useSubmit(form, {
      // The payload records the scope of the validated values
      before: values => ({ scope: scope.value, profile: values }),
      action: payload => {
        submission.sent++
        Object.assign(submission, { payload, response: undefined })
        return saveProfile(payload)
      },
      after: response => {
        submission.response = response
        $q.notify({ type: 'positive', message: `Profile saved (#${response.id})` })
      }
    })
    // The schema managed by the form, which schema patches and resets change in place, unlike the imported one
    const currentSchema = computed(() => form.value?.getSchema(''))

    async function validate () {
      const result = await form.value.validate()
      // Undefined when a reset cancelled the validation
      if (result === undefined) return
      const count = result.errors.length
      $q.notify(result.valid
        ? { type: 'positive', message: 'The profile is valid' }
        : { type: 'negative', message: `The profile has ${count} error${count > 1 ? 's' : ''}` })
    }

    // Requests made while a submission runs share it, so that the profile is sent once
    async function save () {
      submission.requested++
      const response = await submit()
      // Undefined when the validation fails, or when a reset cancels it
      if (response === undefined && form.value?.valid === false) {
        $q.notify({ type: 'negative', message: 'The profile has errors and was not saved' })
      }
    }

    function reset () {
      return form.value.reset()
    }

    return { LAYOUTS, SCOPES, schema, handlers, form, layout, scope, fields, currentSchema, submission, submitting, validate, save, reset }
  },
  template: `
    <div class="row q-col-gutter-lg">
      <div class="col-12 col-md-7">
        <q-card flat bordered>
          <q-card-section class="row items-center q-gutter-y-sm">
            <div class="text-h6">User profile</div>
            <q-space />
            <q-btn-toggle v-model="layout" :options="LAYOUTS" no-caps unelevated dense toggle-color="primary" class="q-px-xs" />
          </q-card-section>
          <q-separator />
          <q-card-section>
            <qe-form
              ref="form"
              :key="scope"
              :schema="schema"
              :fields="fields"
              :handlers="handlers"
              :layout="layout"
            />
          </q-card-section>
          <q-separator />
          <q-card-actions>
            <!-- Disabled while saving, since a new scope would mount another form during the submission -->
            <q-btn-toggle v-model="scope" :options="SCOPES" :disable="submitting" no-caps unelevated dense toggle-color="primary" />
            <q-space />
            <q-btn flat label="Reset" @click="reset" />
            <q-btn flat color="primary" label="Validate" :loading="form?.validating" @click="validate" />
            <!-- Left enabled while saving, so that the shared submission can be observed in the development panel -->
            <q-btn color="primary" icon="save" :label="submitting ? 'Saving…' : 'Save'" @click="save" />
          </q-card-actions>
        </q-card>
      </div>
      <div class="col-12 col-md-5">
        <form-state
          :values="form?.values"
          :errors="form?.errors"
          :schema="currentSchema"
          :valid="form?.valid"
          :validating="form?.validating"
          :loading="form?.loading"
          :submitting="submitting"
          :submission="submission"
        />
      </div>
    </div>
  `
})
