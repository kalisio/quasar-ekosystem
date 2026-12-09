<template>
  <q-input
    v-bind="$attrs"
    :model-value="modelValue"
    :type="visible ? 'text' : 'password'"
    :autogrow="false"
    :disable="disable"
    :readonly="readonly"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template
      v-for="name in Object.keys($slots).filter(name => name !== 'append')"
      #[name]="scope"
    >
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
    <template #append="scope">
      <slot name="append" v-bind="scope ?? {}" />
      <q-btn
        type="button"
        class="overflow-hidden"
        flat
        round
        dense
        :icon="visible ? 'visibility_off' : 'visibility'"
        :aria-label="visibilityLabel"
        :disable="disable"
        @click="visible = !visible"
      >
        <q-tooltip>{{ visibilityLabel }}</q-tooltip>
      </q-btn>
      <q-btn
        v-if="generate"
        type="button"
        class="overflow-hidden"
        flat
        round
        dense
        icon="autorenew"
        :aria-label="generationLabel"
        :disable="disable || readonly"
        @click="generatePassword"
      >
        <q-tooltip>{{ generationLabel }}</q-tooltip>
      </q-btn>
    </template>
  </q-input>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { QBtn, QInput, QTooltip } from 'quasar'
import { random } from '@kalisio/common-core/utilities'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  modelValue: {},
  disable: Boolean,
  readonly: Boolean,
  generate: Boolean,
  passwordOptions: Object
})

const emit = defineEmits(['update:modelValue'])
const { t } = useI18n({ useScope: 'global' })
const visible = ref(false)
const visibilityLabel = computed(() => visible.value
  ? t('QePasswordField.hidePassword', 'Hide password')
  : t('QePasswordField.showPassword', 'Show password'))
const generationLabel = computed(() => t('QePasswordField.generatePassword', 'Generate password'))

function generatePassword () {
  if (props.generate && !props.disable && !props.readonly) {
    emit('update:modelValue', random.password(props.passwordOptions))
  }
}
</script>
