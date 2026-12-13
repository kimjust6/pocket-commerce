export function normalizeTheme(theme) {
  if (typeof theme !== 'string') return 'light'
  let normalized = theme.trim().toLowerCase()
  if (normalized.startsWith('"') && normalized.endsWith('"') && normalized.length >= 2) {
    normalized = normalized.slice(1, -1).trim()
  }
  return normalized === 'dark' ? 'dark' : 'light'
}

export function applyThemeToDocument(theme, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc?.documentElement) return
  const normalized = normalizeTheme(theme)
  doc.documentElement.setAttribute('data-theme', normalized)
  doc.documentElement.style.colorScheme = normalized
  if (normalized === 'dark') {
    doc.documentElement.classList.add('dark')
  } else {
    doc.documentElement.classList.remove('dark')
  }
}
