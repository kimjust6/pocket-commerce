import { defineStore } from 'pinia'
import { ref } from 'vue'
import { applyThemeToDocument, normalizeTheme } from '../utils/themeDom'

const THEME_STORAGE_KEY = 'pocket_theme'

function readStoredTheme() {
  if (typeof localStorage === 'undefined') return 'light'
  try {
    return normalizeTheme(localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return 'light'
  }
}

function writeStoredTheme(theme) {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Ignore storage errors (e.g. private browsing / quota exceeded)
  }
}

export const useThemeStore = defineStore('theme', () => {
  const currentTheme = ref(readStoredTheme())

  function applyTheme(theme) {
    const normalized = normalizeTheme(theme)
    currentTheme.value = normalized
    applyThemeToDocument(normalized)
    writeStoredTheme(normalized)
  }

  function toggleTheme() {
    const nextTheme = currentTheme.value === 'dark' ? 'light' : 'dark'
    applyTheme(nextTheme)
  }

  applyTheme(currentTheme.value)

  return {
    currentTheme,
    toggleTheme,
    applyTheme,
  }
})
