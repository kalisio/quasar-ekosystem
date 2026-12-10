import { createApp } from 'vue'
import { Quasar, AppFullscreen } from 'quasar'
import { QeLayout, setupLayout, setupScreen } from '@kalisio/quasar-layout'
import DesignerToolbar from './components/DesignerToolbar.vue'
import DrawerControls from './components/DrawerControls.vue'
import ScreenStatus from './components/ScreenStatus.vue'
import StateInspector from './components/StateInspector.vue'
import CounterWidget from './components/CounterWidget.vue'
import StickyNote from './components/StickyNote.vue'
import { initialLayout } from './layout.js'
import 'quasar/dist/quasar.css'
import './style.css'

const app = createApp(QeLayout)
app.use(Quasar, { plugins: { AppFullscreen } })
app.component('DesignerToolbar', DesignerToolbar)
app.component('DrawerControls', DrawerControls)
app.component('ScreenStatus', ScreenStatus)
app.component('StateInspector', StateInspector)
app.component('CounterWidget', CounterWidget)
app.component('StickyNote', StickyNote)

setupScreen({ dense: 'md' })
setupLayout(initialLayout)
app.mount('#q-app')
