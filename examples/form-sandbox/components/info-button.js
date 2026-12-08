import { defineComponent } from 'vue'
import { QBtn, QTooltip } from 'quasar'

// A button that displays information in a tooltip, injected into the slots of fields. A component of its own, since a
// component descriptor cannot nest a tooltip into a button.
export default defineComponent({
  name: 'InfoButton',
  components: { QBtn, QTooltip },
  props: {
    tooltip: { type: String, required: true },
    icon: { type: String, default: 'info' }
  },
  template: `
    <q-btn flat round dense size="sm" color="grey-7" :icon="icon" :aria-label="tooltip">
      <q-tooltip>{{ tooltip }}</q-tooltip>
    </q-btn>
  `
})
