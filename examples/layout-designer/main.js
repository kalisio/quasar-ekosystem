import { createApp } from 'vue'
import { Quasar, AppFullscreen, Notify } from 'quasar'
import { createI18n } from 'vue-i18n'
import { QeLayout, QeWindowDock, setupScreen } from '@kalisio/quasar-layout'
import Header from './components/Header.vue'
import LeftDrawer from './components/LeftDrawer.vue'
import Footer from './components/Footer.vue'
import RightDrawer from './components/RightDrawer.vue'
import CounterWidget from './components/CounterWidget.vue'
import StickyNote from './components/StickyNote.vue'
import QuickActions from './components/QuickActions.vue'
import { initializeLayout } from './persistence.js'
import '@quasar/extras/material-icons/material-icons.css'
import 'quasar/dist/quasar.css'
import '@kalisio/quasar-layout/style.css'
import './style.css'

const app = createApp(QeLayout)
app.use(Quasar, { plugins: { AppFullscreen, Notify } })
// The layout components translate their labels with the application messages
app.use(createI18n({ legacy: false, locale: 'en' }))
app.component('Header', Header)
app.component('LeftDrawer', LeftDrawer)
app.component('Footer', Footer)
app.component('RightDrawer', RightDrawer)
app.component('CounterWidget', CounterWidget)
app.component('StickyNote', StickyNote)
app.component('QuickActions', QuickActions)
app.component('QeWindowDock', QeWindowDock)

setupScreen({ dense: 'md' })
initializeLayout().then(() => app.mount('#q-app'))
