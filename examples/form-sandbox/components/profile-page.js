import { computed, defineComponent, ref } from 'vue'
import { useQuasar } from 'quasar'
import { QeForm } from '@kalisio/quasar-form'
import schema from '../schemas/profile.json'
import { registry } from '../registry.js'
import { handlers } from '../handlers/profile.js'
import FormState from './form-state.js'

// Presentations of the groups supported by QeForm
const LAYOUTS = [
  { label: 'Flat', value: 'flat' },
  { label: 'Collapsible', value: 'collapsible' },
  { label: 'Tabs', value: 'tabs' }
]

export default defineComponent({
  name: 'ProfilePage',
  components: { QeForm, FormState },
  setup () {
    const $q = useQuasar()
    const form = ref()
    const layout = ref('tabs')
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

    function reset () {
      return form.value.reset()
    }

    return { LAYOUTS, schema, registry, handlers, form, layout, currentSchema, validate, reset }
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
              :registry="registry"
              :schema="schema"
              :handlers="handlers"
              :layout="layout"
            />
          </q-card-section>
          <q-separator />
          <q-card-actions align="right">
            <q-btn flat label="Reset" @click="reset" />
            <q-btn color="primary" label="Validate" :loading="form?.validating" @click="validate" />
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
        />
      </div>
    </div>
  `
})
