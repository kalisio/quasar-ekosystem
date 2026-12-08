import { computed, defineComponent, ref } from 'vue'
import { copyToClipboard } from 'quasar'
import i18n from '../i18n.js'

const TABS = ['values', 'errors', 'schema', 'submitted']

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
    const { t } = i18n.global
    const copyStatus = ref()
    const tabs = computed(() => TABS.map(name => ({ name, label: t(`panel.${name}`) })))

    function errorMessage (error) {
      const segments = error.instancePath.split('/').slice(1).map(segment => segment.replace(/~1/g, '/').replace(/~0/g, '~'))
      if (error.keyword === 'required') segments.push(error.params.missingProperty)
      const node = segments.reduce((node, property) => node?.properties?.[property], props.schema)
      const message = node?.field?.messages?.[error.keyword]
      return message === undefined ? error.message : t(message, error.params)
    }

    const tab = ref('values')
    // Stringified as a whole, so that any nested change, such as a schema patch or a reset, updates the panel
    const json = {
      values: computed(() => stringify(props.values)),
      errors: computed(() => stringify(props.errors)),
      schema: computed(() => stringify(props.schema)),
      submitted: computed(() => stringify(props.submission?.payload))
    }
    const validity = computed(() => {
      if (props.valid === undefined) return { label: t('panel.unvalidated'), color: 'grey-6', icon: 'help_outline' }
      return props.valid
        ? { label: t('panel.valid'), color: 'positive', icon: 'check_circle' }
        : { label: t('panel.invalid'), color: 'negative', icon: 'error' }
    })

    async function copy () {
      try {
        await copyToClipboard(json[tab.value].value)
        copyStatus.value = 'copied'
      } catch {
        copyStatus.value = 'copyError'
      }
    }

    return { tabs, tab, copyStatus, errorMessage, valuesJson: json.values, schemaJson: json.schema, submittedJson: json.submitted, validity, copy }
  },
  template: `
    <q-card flat bordered class="bg-grey-1">
      <q-card-section class="row items-center q-gutter-x-sm">
        <q-icon name="developer_mode" size="sm" color="grey-7" />
        <div class="text-subtitle1">{{ $t('panel.title') }}</div>
      </q-card-section>
      <q-separator />
      <q-card-section class="row q-gutter-sm">
        <q-chip square dense text-color="white" :color="validity.color" :icon="validity.icon">
          {{ validity.label }}
        </q-chip>
        <q-chip square dense :outline="!validating" color="primary" :text-color="validating ? 'white' : undefined" icon="rule">
          {{ $t('panel.validating') }}
        </q-chip>
        <q-chip square dense :outline="!loading" color="orange-8" :text-color="loading ? 'white' : undefined" icon="hourglass_empty">
          {{ $t('panel.loading') }}
        </q-chip>
        <q-chip square dense :outline="!submitting" color="teal" :text-color="submitting ? 'white' : undefined" icon="save">
          {{ $t('panel.submitting') }}
        </q-chip>
      </q-card-section>
      <q-separator />
      <div class="row items-center no-wrap">
        <q-tabs v-model="tab" @update:model-value="copyStatus = undefined" dense no-caps narrow-indicator align="left" active-color="primary" class="col text-grey-8">
          <q-tab v-for="{ name, label } in tabs" :key="name" :name="name" :label="label">
            <q-badge v-if="name === 'errors' && errors.length > 0" color="negative" floating>{{ errors.length }}</q-badge>
          </q-tab>
        </q-tabs>
        <q-btn flat round dense icon="content_copy" color="grey-8" class="q-mr-sm" :aria-label="$t('panel.copy')" @click="copy">
          <q-tooltip>{{ $t('panel.copy') }}</q-tooltip>
        </q-btn>
      </div>
      <q-separator />
      <div v-if="copyStatus" role="status" class="q-px-md q-pt-sm text-caption" :class="copyStatus === 'copied' ? 'text-positive' : 'text-negative'">
        {{ $t('panel.' + copyStatus) }}
      </div>
      <q-tab-panels v-model="tab" class="bg-transparent">
        <q-tab-panel name="values" class="q-pa-none">
          <q-scroll-area style="height: 440px">
            <pre class="q-ma-none q-pa-md text-caption">{{ valuesJson }}</pre>
          </q-scroll-area>
        </q-tab-panel>
        <q-tab-panel name="errors" class="q-pa-none">
          <q-scroll-area style="height: 440px">
            <div v-if="errors.length === 0" class="q-pa-md text-caption text-grey-7">{{ $t('panel.noErrors') }}</div>
            <q-list v-else dense separator class="q-py-sm">
              <q-item v-for="(error, index) in errors" :key="index">
                <q-item-section>
                  <q-item-label class="text-negative">{{ errorMessage(error) }}</q-item-label>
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
            {{ $t('panel.requests', { count: submission?.requested ?? 0 }) }} · {{ $t('panel.sent', { count: submission?.sent ?? 0 }) }}
            <template v-if="submission?.response"> · <span>{{ $t('panel.saved', { id: submission.response.id }) }}</span></template>
          </div>
          <q-scroll-area style="height: 410px">
            <pre class="q-ma-none q-pa-md text-caption">{{ submittedJson }}</pre>
          </q-scroll-area>
        </q-tab-panel>
      </q-tab-panels>
    </q-card>
  `
})
