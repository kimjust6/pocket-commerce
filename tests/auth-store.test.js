import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { handleAvatarError, DEFAULT_AVATAR_URL } from '../src/utils/avatar.js'

const mockPb = {
  authStore: {
    model: null,
    token: '',
    isValid: false,
    onChange: vi.fn(),
    clear: vi.fn(),
  },
}

const mockGetFileUrl = vi.fn((record, filename) => `/files/${record.id}/${filename}`)
const mockLoginWithPassword = vi.fn()
const mockLoginWithOAuth2 = vi.fn()
const mockLoginWithOAuth2Code = vi.fn()
const mockStartOAuth2Redirect = vi.fn()
const mockRegisterUser = vi.fn()
const mockUpdateUserRecord = vi.fn()

vi.mock('../src/services/pbClient', () => ({
  pb: mockPb,
  getFileUrl: (...args) => mockGetFileUrl(...args),
}))

vi.mock('../src/services/authService', () => ({
  loginWithPassword: (...args) => mockLoginWithPassword(...args),
  loginWithOAuth2: (...args) => mockLoginWithOAuth2(...args),
  loginWithOAuth2Code: (...args) => mockLoginWithOAuth2Code(...args),
  startOAuth2Redirect: (...args) => mockStartOAuth2Redirect(...args),
  registerUser: (...args) => mockRegisterUser(...args),
  updateUserRecord: (...args) => mockUpdateUserRecord(...args),
}))

const { useAuthStore } = await import('../src/stores/auth.js')

describe('Auth Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockPb.authStore.model = null
    mockPb.authStore.token = ''
    mockPb.authStore.isValid = false
    vi.clearAllMocks()
  })

  it('computes isAuthenticated and avatarUrl correctly', () => {
    const auth = useAuthStore()
    expect(auth.isAuthenticated).toBe(false)
    expect(auth.avatarUrl).toBe('')

    auth.user = { id: 'u1', username: 'alice', avatar: '' }
    mockPb.authStore.isValid = true
    expect(auth.avatarUrl).toBe('/default-avatar.svg')

    auth.user = { id: 'u1', username: 'alice', avatar: 'pic.png' }
    expect(auth.avatarUrl).toBe('/files/u1/pic.png')
    expect(mockGetFileUrl).toHaveBeenCalledWith(auth.user, 'pic.png')

    mockGetFileUrl.mockReturnValueOnce('')
    auth.user = { id: 'u1', username: 'alice', avatar: 'broken.png' }
    expect(auth.avatarUrl).toBe('/default-avatar.svg')
  })

  it('replaces broken avatar images with default cute fallback without looping', () => {
    const img = {
      src: '/api/files/users/u1/missing.png',
      getAttribute: () => '/api/files/users/u1/missing.png',
    }
    handleAvatarError({ target: img })
    expect(img.src).toBe(DEFAULT_AVATAR_URL)

    // Second error when already on fallback should not overwrite
    img.getAttribute = () => DEFAULT_AVATAR_URL
    handleAvatarError({ target: img })
    expect(img.src).toBe(DEFAULT_AVATAR_URL)
  })

  it('logs in with password and updates user/token', async () => {
    mockLoginWithPassword.mockResolvedValue({
      record: { id: 'u1', email: 'a@b.com' },
      token: 'tok-123',
    })

    const auth = useAuthStore()
    await auth.login('a@b.com', 'secret')

    expect(mockLoginWithPassword).toHaveBeenCalledWith('a@b.com', 'secret')
    expect(auth.user).toEqual({ id: 'u1', email: 'a@b.com' })
    expect(auth.token).toBe('tok-123')
  })

  it('logs in with Google OAuth2', async () => {
    mockLoginWithOAuth2.mockResolvedValue({
      record: { id: 'u2', email: 'g@b.com' },
      token: 'tok-google',
    })

    const auth = useAuthStore()
    await auth.loginWithGoogle()

    expect(mockLoginWithOAuth2).toHaveBeenCalledWith('google')
    expect(auth.user).toEqual({ id: 'u2', email: 'g@b.com' })
    expect(auth.token).toBe('tok-google')
  })

  it('starts and completes OAuth2 redirect login', async () => {
    mockStartOAuth2Redirect.mockResolvedValue(undefined)
    mockLoginWithOAuth2Code.mockResolvedValue({
      record: { id: 'u2', email: 'g@b.com' },
      token: 'tok-code',
    })

    const auth = useAuthStore()
    await auth.startOAuth2Login('google', { redirectAfterLogin: '/checkout' })
    expect(mockStartOAuth2Redirect).toHaveBeenCalledWith('google', { redirectAfterLogin: '/checkout' })

    const payload = {
      provider: 'google',
      code: 'auth-code',
      codeVerifier: 'verifier',
      redirectUrl: 'https://store.jkim.win/login',
    }
    await auth.completeOAuth2Login(payload)
    expect(mockLoginWithOAuth2Code).toHaveBeenCalledWith(payload)
    expect(auth.user).toEqual({ id: 'u2', email: 'g@b.com' })
    expect(auth.token).toBe('tok-code')
  })

  it('registers a user and logs them in', async () => {
    mockRegisterUser.mockResolvedValue({ id: 'u3' })
    mockLoginWithPassword.mockResolvedValue({
      record: { id: 'u3', email: 'new@b.com' },
      token: 'tok-new',
    })

    const auth = useAuthStore()
    const payload = { email: 'new@b.com', password: 'pw', passwordConfirm: 'pw', name: 'New' }
    await auth.register(payload)

    expect(mockRegisterUser).toHaveBeenCalledWith(payload)
    expect(mockLoginWithPassword).toHaveBeenCalledWith('new@b.com', 'pw')
    expect(auth.token).toBe('tok-new')
  })

  it('logs out and clears auth state', () => {
    const auth = useAuthStore()
    auth.user = { id: 'u1' }
    auth.token = 'tok'

    auth.logout()

    expect(mockPb.authStore.clear).toHaveBeenCalled()
    expect(auth.user).toBeNull()
    expect(auth.token).toBe('')
  })

  it('throws when updating profile while unauthenticated and updates when authenticated', async () => {
    const auth = useAuthStore()
    await expect(auth.updateProfile({ name: 'X' })).rejects.toThrow('Not authenticated')

    auth.user = { id: 'u1', name: 'Old' }
    mockUpdateUserRecord.mockResolvedValue({ id: 'u1', name: 'Updated' })

    const updated = await auth.updateProfile({ name: 'Updated' })
    expect(mockUpdateUserRecord).toHaveBeenCalledWith('u1', { name: 'Updated' })
    expect(updated).toEqual({ id: 'u1', name: 'Updated' })
    expect(auth.user).toEqual({ id: 'u1', name: 'Updated' })
  })
})

