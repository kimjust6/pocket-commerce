import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { pb, getFileUrl } from '../services/pbClient'
import { DEFAULT_AVATAR_URL } from '../utils/avatar'
import {
  loginWithPassword,
  loginWithOAuth2,
  loginWithOAuth2Code,
  startOAuth2Redirect,
  registerUser,
  updateUserRecord,
} from '../services/authService'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(pb.authStore.model)
  const token = ref(pb.authStore.token)

  const isAuthenticated = computed(() => !!user.value && pb.authStore.isValid)
  const isAdmin = computed(() => isAuthenticated.value && user.value?.role === 'admin')

  const avatarUrl = computed(() => {
    if (!user.value) return ''
    if (user.value.avatar) {
      const url = getFileUrl(user.value, user.value.avatar)
      if (url) return url
    }
    return DEFAULT_AVATAR_URL
  })

  // Listen to PocketBase auth state changes
  pb.authStore.onChange((newToken, newModel) => {
    token.value = newToken
    user.value = newModel
  })

  async function login(emailOrUsername, password) {
    const authData = await loginWithPassword(emailOrUsername, password)
    user.value = authData.record
    token.value = authData.token
    return authData
  }

  async function startOAuth2Login(provider = 'google', options = {}) {
    return await startOAuth2Redirect(provider, options)
  }

  async function completeOAuth2Login(payload) {
    const authData = await loginWithOAuth2Code(payload)
    user.value = authData.record
    token.value = authData.token
    return authData
  }

  async function loginWithProvider(provider = 'google') {
    const authData = await loginWithOAuth2(provider)
    if (authData?.record) {
      user.value = authData.record
      token.value = authData.token
    }
    return authData
  }

  function loginWithGoogle() {
    return loginWithProvider('google')
  }

  async function register(payload) {
    await registerUser(payload)
    return await login(payload.email, payload.password)
  }

  function logout() {
    pb.authStore.clear()
    user.value = null
    token.value = ''
  }

  async function updateProfile(formData) {
    if (!user.value) throw new Error('Not authenticated')
    const updated = await updateUserRecord(user.value.id, formData)
    user.value = updated
    return updated
  }

  return {
    user,
    token,
    isAuthenticated,
    isAdmin,
    avatarUrl,
    login,
    startOAuth2Login,
    completeOAuth2Login,
    loginWithProvider,
    loginWithGoogle,
    register,
    logout,
    updateProfile,
  }
})

