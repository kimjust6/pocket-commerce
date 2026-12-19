import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useToastStore } from '../stores/toast'
import { useAuthStore } from '../stores/auth'
import { OAUTH_STORAGE_KEY, getOAuth2RedirectUrl } from '../services/authService'

export function useAuthForm({
  defaultRedirect = '/account',
  useQueryRedirect = false,
  oauthSuccessMessage = 'Signed in with Google!',
} = {}) {
  const router = useRouter()
  const route = useRoute()
  const toastStore = useToastStore()
  const authStore = useAuthStore()

  const loading = ref(false)
  const errorMessage = ref('')

  function getRedirectTarget() {
    if (useQueryRedirect && route.query.redirect) {
      return route.query.redirect
    }
    return defaultRedirect
  }

  async function submitAuth(action, { successMessage, fallbackError }) {
    errorMessage.value = ''
    loading.value = true
    try {
      await action()
      toastStore.success(successMessage)
      router.push(getRedirectTarget())
    } catch (err) {
      errorMessage.value = typeof fallbackError === 'function' ? fallbackError(err) : fallbackError
    } finally {
      loading.value = false
    }
  }

  async function handleOAuthCallback() {
    const oauthError = route.query.error
    const code = route.query.code
    const state = route.query.state

    if (!oauthError && !code) return

    let saved = null
    try {
      const raw = sessionStorage.getItem(OAUTH_STORAGE_KEY)
      if (raw) saved = JSON.parse(raw)
    } catch (_) {
      saved = null
    } finally {
      sessionStorage.removeItem(OAUTH_STORAGE_KEY)
    }

    if (oauthError) {
      errorMessage.value = String(route.query.error_description || oauthError)
      router.replace({ path: route.path })
      return
    }

    if (!saved || !saved.codeVerifier || String(state || '') !== String(saved.state || '')) {
      errorMessage.value = 'Google sign-in session expired or mismatched. Please try again.'
      router.replace({ path: route.path })
      return
    }

    loading.value = true
    errorMessage.value = ''
    try {
      await authStore.completeOAuth2Login({
        provider: saved.provider || 'google',
        code: String(code),
        codeVerifier: saved.codeVerifier,
        redirectUrl: getOAuth2RedirectUrl(),
      })
      toastStore.success(oauthSuccessMessage)
      router.replace(saved.redirect || defaultRedirect)
    } catch (err) {
      console.error('OAuth callback error:', err)
      errorMessage.value = err?.message || 'Google authentication failed. Please try again.'
      router.replace({ path: route.path })
    } finally {
      loading.value = false
    }
  }

  onMounted(() => {
    handleOAuthCallback()
  })

  function onOAuthSuccess() {
    toastStore.success(oauthSuccessMessage)
    router.push(getRedirectTarget())
  }

  function onOAuthError(msg) {
    errorMessage.value = msg
  }

  return {
    loading,
    errorMessage,
    submitAuth,
    handleOAuthCallback,
    onOAuthSuccess,
    onOAuthError,
  }
}
