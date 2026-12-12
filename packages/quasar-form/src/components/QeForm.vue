<template>
  <div class="qe-form column q-gutter-y-md">
    <qe-field-group
      v-if="form.ungrouped.length > 0"
      :form="form"
      :fields="form.ungrouped"
      :field-props="fieldProps"
      @loading="setFieldLoading"
    />
    <template v-if="layout === 'tabs'">
      <div
        v-if="form.groups.length > 0"
        class="qe-form__tabs"
      >
        <q-tabs
          v-model="tab"
          align="left"
          inline-label
          no-caps
        >
          <q-tab
            v-for="(group, index) in form.groups"
            :key="index"
            :name="index"
            :label="is.nonEmptyString(group.label) ? tie(group.label) : group.label"
            :icon="group.icon"
            :class="invalidGroups[index] ? 'text-negative' : undefined"
            :alert="invalidGroups[index] ? 'negative' : false"
          />
        </q-tabs>
        <q-separator />
        <!-- Selected through the tabs only, and kept alive so that the field components 
         of the other groups are not mounted again -->
        <q-tab-panels
          :model-value="tab"
          keep-alive
        >
          <q-tab-panel
            v-for="(group, index) in form.groups"
            :key="index"
            :name="index"
            class="q-px-none"
          >
            <qe-field-group
              :form="form"
              :fields="group.fields"
              :field-props="fieldProps"
              @loading="setFieldLoading"
            />
          </q-tab-panel>
        </q-tab-panels>
      </div>
    </template>
    <template v-else>
      <template
        v-for="(group, index) in form.groups"
        :key="index"
      >
        <q-expansion-item
          v-if="layout === 'collapsible'"
          class="qe-form__group"
          :label="is.nonEmptyString(group.label) ? tie(group.label) : group.label"
          :icon="group.icon"
          :header-class="invalidGroups[index] ? 'text-negative' : undefined"
          default-opened
        >
          <qe-field-group
            class="q-pt-sm"
            :form="form"
            :fields="group.fields"
            :field-props="fieldProps"
            @loading="setFieldLoading"
          />
        </q-expansion-item>
        <section
          v-else
          class="qe-form__group"
        >
          <div
            v-if="group.label !== undefined"
            class="qe-form__title text-subtitle1 q-mb-sm"
          >
            {{ is.nonEmptyString(group.label) ? tie(group.label) : group.label }}
          </div>
          <qe-field-group
            :form="form"
            :fields="group.fields"
            :field-props="fieldProps"
            @loading="setFieldLoading"
          />
        </section>
      </template>
    </template>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, shallowReactive, toRaw, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { is } from '@kalisio/common-core/predicates'
import { QExpansionItem, QSeparator, QTab, QTabPanel, QTabPanels, QTabs } from 'quasar'
import { useForm } from '../composables/use-form.js'
import QeFieldGroup from './QeFieldGroup.vue'

// Props,
const props = defineProps({
  schema: {
    type: Object,
    required: true
  },
  // Initial values, read once and copied: the form edits its own values, exposed as values
  values: {
    type: Object,
    default: undefined
  },
  fields: {
    type: Array,
    default: undefined
  },
  fieldProps: {
    type: Object,
    default: undefined
  },
  handlers: {
    type: Object,
    default: undefined
  },
  layout: {
    type: String,
    default: 'flat',
    validator: value => ['flat', 'collapsible', 'tabs'].includes(value)
  }
})

const { t, tie = t } = useI18n({ useScope: 'global' })

const form = useForm(toRaw(props.schema), toRaw(props.values), {
  fields: toRaw(props.fields),
  handlers: toRaw(props.handlers)
})

// Paths of the fields that report a loading state, cleared when their component is unmounted
const loadingFields = shallowReactive(new Set())
const loading = computed(() => form.loading.value || loadingFields.size > 0)
// Groups with errors, highlighted since their fields may be hidden by the layout
const invalidGroups = computed(() => form.groups.map(group => group.fields.some(field => form.getErrors(field.path).length > 0)))
// Group selected in the tabs layout, kept when the layout changes
const tab = ref(0)

// Set by a failed validation, so that the form is validated again whenever its results are invalidated, until it is
// valid. Cleared by a successful validation or a reset.
let revalidating = false
// Running validation, shared by the requests made meanwhile so that a stable model is validated once
let validation
let unmounted = false

// Functions
function setFieldLoading (fieldPath, value) {
  if (value) loadingFields.add(fieldPath)
  else loadingFields.delete(fieldPath)
}
async function whenIdle (cancelled) {
  let stop
  const idle = new Promise(resolve => {
    stop = watch(form.loading, resolve, { flush: 'sync', once: true })
  })
  try {
    await Promise.race([idle, cancelled])
  } finally {
    stop()
  }
}
function validate () {
  if (unmounted) return Promise.resolve()
  if (validation) return validation.promise
  let cancel
  const cancelled = new Promise(resolve => { cancel = resolve })
  const request = { cancel, promise: runValidation() }
  validation = request
  return request.promise
  async function runValidation () {
    // Let synchronous observers of validation state join the request.
    await Promise.resolve()
    try {
      let result
      while (true) {
        if (validation !== request) return
        if (form.loading.value) {
          await whenIdle(cancelled)
        } else if (result !== undefined && form.valid.value !== undefined) {
          revalidating = !result.valid
          return result
        } else {
          // A write or patch can invalidate the result before this request resumes.
          result = await Promise.race([form.validate(), cancelled])
        }
      }
    } finally {
      if (validation === request) validation = undefined
    }
  }
}
function cancelValidation () {
  revalidating = false
  validation?.cancel()
  validation = undefined
}
function reset () {
  cancelValidation()
  return form.reset()
}

// Hooks
onBeforeUnmount(() => {
  unmounted = true
  cancelValidation()
  form.resetValidation()
})

watch(form.valid, valid => {
  if (valid === undefined && revalidating) return validate()
})

defineExpose({
  values: form.values,
  errors: form.errors,
  valid: form.valid,
  validating: form.validating,
  loading,
  getValue: form.getValue,
  setValue: form.setValue,
  getSchema: form.getSchema,
  patchSchema: form.patchSchema,
  validate,
  reset
})
</script>
