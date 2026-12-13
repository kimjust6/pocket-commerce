import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { router } from './router'
import App from './App.vue'
import { useThemeStore } from './stores/theme'
import './assets/style.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
useThemeStore(pinia)
app.use(router)

app.config.errorHandler = (err, _instance, info) => {
  console.error('Vue runtime error:', info, err)
}

router.isReady().then(() => {
  app.mount('#app')
})

