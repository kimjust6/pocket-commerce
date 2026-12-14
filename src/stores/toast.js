import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useToastStore = defineStore('toast', () => {
  const toasts = ref([])
  const timers = new Map()

  function show(message, type = 'info', timeout = 3500) {
    const id = Date.now() + Math.random()
    toasts.value.push({ id, message, type })

    const timer = setTimeout(() => {
      remove(id)
    }, timeout)
    timers.set(id, timer)
  }

  function success(message, timeout) {
    show(message, 'success', timeout)
  }

  function error(message, timeout) {
    show(message, 'error', timeout)
  }

  function remove(id) {
    const timer = timers.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.delete(id)
    }
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  return {
    toasts,
    show,
    success,
    error,
    remove,
  }
})

