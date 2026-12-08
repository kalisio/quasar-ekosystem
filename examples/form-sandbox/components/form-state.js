import { computed, defineComponent, ref } from 'vue'
import { copyToClipboard, useQuasar } from 'quasar'

const TABS = [
  { name: 'values', label: 'Values' },
  { name: 'errors', label: 'Errors' },
  { name: 'schema', label: 'Schema' },
  { name: 'submitted', label: 'Submitted' }
]

function stringify (value) {
  return JSON.stringify(value ?? null, null, 2)
}

// Development panel showing the state that QeForm exposes
export default defineComponent({
  name: 'FormState',
  props: {
    values: { type: Object, default: undefined },
    errors: { type: Array, default: () => [] },
    // The schema managed by the form, with its patches, rather than the imported one
    schema: { type: Object, default: undefined },
    valid: { type: Boolean, default: undefined },
    validating: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    submitting: { type: Boolean, default: false },
    // The save requests, the requests sent to the service and the last submitted payload, with its response
    submission: { type: Object, default: undefined }
  },
  setup (props) {
    const $q = useQuasar()
    const tab = ref('values')
    // Stringified as a whole, so that any nested change, such as a schema patch or a reset, updates the panel
    const json = {
      values: computed(() => stringify(props.values)),
      errors: computed(() => stringify(props.errors)),
      schema: computed(() => stringify(props.schema)),
      submitted: computed(() => stringify(props.submission?.payload))
    }
    const validity = computed(() => {
      if (props.valid === undefined) return { label: 'Not validated', color: 'grey-6', icon: 'help_outline' }
      return props.valid
        ? { label: 'Valid', color: 'positive', icon: 'check_circle' }
        : { label: 'Invalid', color: 'negative', icon: 'error' }
    })

    async function copy () {
      const { label } = TABS.find(({ name }) => name === tab.value)
      try {
        await copyToClipboard(json[tab.value].value)
        $q.notify({ type: 'positive', message: `${label} copied to the clipboard`, timeout: 1500 })
      } catch {
        $q.notify({ type: 'negative', message: `${label} could not be copied to the clipboard` })
      }
    }

    return { TABS, tab, valuesJson: json.values, schemaJson: json.schema, submittedJson: json.submitted, validity, copy }
  },
  template: `
    <q-card flat bordered class="bg-grey-1">
      <q-card-section class="row items-center q-gutter-x-sm">
        <q-icon name="developer_mode" size="sm" color="grey-7" />
        <div class="text-subtitle1">Development panel</div>
      </q-card-section>
      <q-separator />
      <q-card-section class="row q-gutter-sm">
        <q-chip square dense text-color="white" :color="validity.color" :icon="validity.icon">
          {{ validity.label }}
        </q-chip>
        <q-chip square dense :outline="!validating" color="primary" :text-color="validating ? 'white' : undefined" icon="rule">
          Validating
        </q-chip>
        <q-chip square dense :outline="!loading" color="orange-8" :text-color="loading ? 'white' : undefined" icon="hourglass_empty">
          Loading
        </q-chip>
        <q-chip square dense :outline="!submitting" color="teal" :text-color="submitting ? 'white' : undefined" icon="save">
          Submitting
        </q-chip>
      </q-card-section>
      <q-separator />
      <div class="row items-center no-wrap">
        <q-tabs v-model="tab" dense no-caps narrow-indicator align="left" active-color="primary" class="col text-grey-8">
          <q-tab v-for="{ name, label } in TABS" :key="name" :name="name" :label="label">
            <q-badge v-if="name === 'errors' && errors.length > 0" color="negative" floating>{{ errors.length }}</q-badge>
          </q-tab>
        </q-tabs>
        <q-btn flat round dense icon="content_copy" color="grey-8" class="q-mr-sm" aria-label="Copy as JSON" @click="copy">
          <q-tooltip>Copy as JSON</q-tooltip>
        </q-btn>
      </div>
      <q-separator />
      <q-tab-panels v-model="tab" class="bg-transparent">
        <q-tab-panel name="values" class="q-pa-none">
          <q-scroll-area style="height: 440px">
            <pre class="q-ma-none q-pa-md text-caption">{{ valuesJson }}</pre>
          </q-scroll-area>
        </q-tab-panel>
        <q-tab-panel name="errors" class="q-pa-none">
          <q-scroll-area style="height: 440px">
            <div v-if="errors.length === 0" class="q-pa-md text-caption text-grey-7">No errors</div>
            <q-list v-else dense separator class="q-py-sm">
              <q-item v-for="(error, index) in errors" :key="index">
                <q-item-section>
                  <q-item-label class="text-negative">{{ error.message }}</q-item-label>
                  <q-item-label caption>{{ error.instancePath || '/' }} · {{ error.keyword }}</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-scroll-area>
        </q-tab-panel>
        <q-tab-panel name="schema" class="q-pa-none">
          <q-scroll-area style="height: 440px">
            <pre class="q-ma-none q-pa-md text-caption">{{ schemaJson }}</pre>
          </q-scroll-area>
        </q-tab-panel>
        <q-tab-panel name="submitted" class="q-pa-none">
          <div class="q-px-md q-pt-md text-caption text-grey-7">
            Save requests: {{ submission?.requested ?? 0 }} · Sent to the service: {{ submission?.sent ?? 0 }}
            <span v-if="submission?.response"> · Saved as #{{ submission.response.id }}</span>
          </div>
          <q-scroll-area style="height: 410px">
            <pre class="q-ma-none q-pa-md text-caption">{{ submittedJson }}</pre>
          </q-scroll-area>
        </q-tab-panel>
      </q-tab-panels>
    </q-card>
  `
})
