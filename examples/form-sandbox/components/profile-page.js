import { computed, defineComponent, reactive, ref } from 'vue'
import { QeForm, QePasswordField, useSubmit } from '@kalisio/quasar-form'
import schema from '../schemas/profile.json'
import { handlers } from '../handlers/profile.js'
import { saveProfile } from '../services/profiles.js'
import FormState from './form-state.js'
import i18n from '../i18n.js'

// Presentations of the groups supported by QeForm
const LAYOUTS = [
  'flat',
  'collapsible',
  'tabs'
]

const APPEARANCES = ['standard', 'filled', 'outlined', 'standout', 'borderless']

// Parts of the profile that the form edits, through the fields prop of QeForm
const SCOPES = [
  { value: 'full', fields: undefined },
  { value: 'personal', fields: ['/personal'] }
]

export default defineComponent({
  name: 'ProfilePage',
  components: { QeForm, QePasswordField, FormState },
  setup () {
    const { t } = i18n.global
    const appearanceOptions = computed(() => APPEARANCES.map(value => ({ value, label: t(`ui.${value}`) })))
    const appearance = ref('outlined')
    const fieldProps = computed(() => appearance.value === 'standard' ? {} : { [appearance.value]: true })
    const layoutOptions = computed(() => LAYOUTS.map(value => ({ value, label: t(`ui.${value}`) })))
    const scopeOptions = computed(() => SCOPES.map(({ value }) => ({ value, label: t(`ui.${value}`) })))
    const feedback = ref()
    const feedbackText = computed(() => feedback.value && t(feedback.value.key, feedback.value.params ?? {}))

    function showFeedback (key, type, params) {
      feedback.value = { key: `ui.${key}`, type, params }
    }

    const password = ref('')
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
        showFeedback('saved', 'positive', { id: response.id })
      }
    })
    // The schema managed by the form, which schema patches and resets change in place, unlike the imported one
    const currentSchema = computed(() => form.value?.getSchema(''))

    async function validate () {
      const result = await form.value.validate()
      // Undefined when a reset cancelled the validation
      if (result === undefined) return
      const count = result.errors.length
      if (result.valid) showFeedback('validProfile', 'positive')
      else showFeedback('invalidProfile', 'negative', { count })
    }

    // Requests made while a submission runs share it, so that the profile is sent once
    async function save () {
      submission.requested++
      feedback.value = undefined
      try {
        const response = await submit()
        // Undefined when the validation fails, or when a reset cancels it
        if (response === undefined && form.value?.valid === false) showFeedback('unsaved', 'negative')
      } catch {
        showFeedback('saveError', 'negative')
      }
    }

    function reset () {
      feedback.value = undefined
      return form.value.reset()
    }

    return { appearance, appearanceOptions, fieldProps, layoutOptions, scopeOptions, feedback, feedbackText, schema, handlers, password, form, layout, scope, fields, currentSchema, submission, submitting, validate, save, reset }
  },
  template: `
    <div class="row q-col-gutter-lg">
      <div class="col-12 col-md-7">
        <q-card flat bordered>
          <q-card-section class="row items-center q-gutter-y-sm">
            <div class="text-h6">{{ $t('ui.profile') }}</div>
            <q-space />
            <q-btn-toggle v-model="layout" :options="layoutOptions" :aria-label="$t('ui.layout')" no-caps unelevated dense toggle-color="primary" class="q-px-xs" />
          </q-card-section>
          <q-separator />
          <q-card-section>
            <q-select
              v-model="appearance"
              :options="appearanceOptions"
              :label="$t('ui.appearance')"
              emit-value
              map-options
              outlined
              dense
              class="q-mb-md"
            />
            <qe-form
              ref="form"
              :key="scope"
              :schema="schema"
              :fields="fields"
              :field-props="fieldProps"
              :handlers="handlers"
              :layout="layout"
            />
          </q-card-section>
          <q-separator />
          <q-card-actions class="q-gutter-y-xs">
            <!-- Disabled while saving, since a new scope would mount another form during the submission -->
            <q-btn-toggle v-model="scope" :options="scopeOptions" :aria-label="$t('ui.scope')" @update:model-value="feedback = undefined" :disable="submitting" no-caps unelevated dense toggle-color="primary" />
            <q-space />
            <div class="row items-center justify-end q-gutter-x-xs">
              <q-btn flat :label="$t('ui.reset')" @click="reset" />
              <q-btn flat color="primary" :label="$t('ui.validate')" :loading="form?.validating" @click="validate" />
              <!-- Left enabled while saving, so that the shared submission can be observed in the development panel -->
              <q-btn color="primary" icon="save" :label="$t(submitting ? 'ui.saving' : 'ui.save')" @click="save" />
            </div>
          </q-card-actions>
          <q-banner v-if="feedback" dense inline-actions class="q-mx-md q-mb-md" :class="'text-' + feedback.type">
            <span role="status">{{ feedbackText }}</span>
            <template #action>
              <q-btn flat round dense icon="close" :aria-label="$t('ui.dismiss')" @click="feedback = undefined" />
            </template>
          </q-banner>
        </q-card>
        <q-card flat bordered class="q-mt-md">
          <q-card-section>
            <qe-password-field v-model="password" :label="$t('ui.password')" autocomplete="new-password" outlined generate />
          </q-card-section>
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
