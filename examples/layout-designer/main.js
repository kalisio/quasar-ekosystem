import { createApp } from 'vue'
import { Quasar, AppFullscreen, Notify } from 'quasar'
import { QeLayout, QeWindowDock, setupScreen } from '@kalisio/quasar-layout'
import DesignerToolbar from './components/DesignerToolbar.vue'
import DrawerControls from './components/DrawerControls.vue'
import ScreenStatus from './components/ScreenStatus.vue'
import StateInspector from './components/StateInspector.vue'
import CounterWidget from './components/CounterWidget.vue'
import StickyNote from './components/StickyNote.vue'
import { initializeLayout } from './persistence.js'
import 'quasar/dist/quasar.css'
import '@kalisio/quasar-layout/style.css'
import './style.css'

const app = createApp(QeLayout)
app.use(Quasar, { plugins: { AppFullscreen, Notify } })
app.component('DesignerToolbar', DesignerToolbar)
app.component('DrawerControls', DrawerControls)
app.component('ScreenStatus', ScreenStatus)
app.component('StateInspector', StateInspector)
app.component('CounterWidget', CounterWidget)
app.component('StickyNote', StickyNote)
app.component('QeWindowDock', QeWindowDock)

setupScreen({ dense: 'md' })
initializeLayout().then(() => app.mount('#q-app'))
