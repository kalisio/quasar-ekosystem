import { computed, defineComponent, ref } from 'vue'
import { useQuasar } from 'quasar'
import { QeForm } from '@kalisio/quasar-form'
import schema from '../schemas/profile.json'
import { registry } from '../registry.js'
import { handlers } from '../handlers/profile.js'
import FormState from './form-state.js'

export default defineComponent({
  name: 'ProfilePage',
  components: { QeForm, FormState },
  setup () {
    const $q = useQuasar()
    const form = ref()
    const collapsible = ref(true)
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

    return { schema, registry, handlers, form, collapsible, currentSchema, validate, reset }
  },
  template: `
    <div class="row q-col-gutter-lg">
      <div class="col-12 col-md-7">
        <q-card flat bordered>
          <q-card-section class="row items-center">
            <div class="text-h6">User profile</div>
            <q-space />
            <q-toggle v-model="collapsible" label="Collapsible groups" left-label />
          </q-card-section>
          <q-separator />
          <q-card-section>
            <qe-form
              ref="form"
              :registry="registry"
              :schema="schema"
              :handlers="handlers"
              :collapsible="collapsible"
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
