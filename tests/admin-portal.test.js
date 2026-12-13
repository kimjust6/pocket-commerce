// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const collections = {}
const mockPb = {
  authStore: {
    isValid: false,
    model: null,
    token: '',
    onChange: vi.fn(),
    clear: vi.fn(),
  },
  send: vi.fn(),
  filter: vi.fn((expr, params = {}) => {
    let out = expr
    for (const [k, v] of Object.entries(params)) {
      out = out.replaceAll(`{:${k}}`, JSON.stringify(v))
    }
    return out
  }),
  collection: vi.fn((name) => {
    if (!collections[name]) {
      collections[name] = {
        getList: vi.fn(),
        getFullList: vi.fn(),
        getOne: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      }
    }
    return collections[name]
  }),
}

vi.mock('../src/services/pbClient', () => ({
  pb: mockPb,
  getFileUrl: vi.fn(() => ''),
}))

const { router } = await import('../src/router/index.js')
const { useAuthStore } = await import('../src/stores/auth.js')
const adminService = await import('../src/services/adminService.js')

describe('Admin Portal Auth, Routing & Service', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockPb.authStore.isValid = false
    mockPb.authStore.model = null
    window.scrollTo = vi.fn()
    for (const col of Object.values(collections)) {
      for (const fn of Object.values(col)) {
        fn.mockReset()
      }
    }
    await router.push('/')
    await router.isReady()
  })

  it('redirects unauthenticated users from /admin to /login', async () => {
    await router.push('/admin')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/admin')
  })

  it('redirects authenticated non-admin users from /admin/orders to home', async () => {
    mockPb.authStore.isValid = true
    mockPb.authStore.model = { id: 'u1', role: 'customer' }

    await router.push('/admin/orders')
    expect(router.currentRoute.value.name).toBe('home')
  })

  it('allows admin users to access /admin routes and exposes isAdmin on auth store', async () => {
    mockPb.authStore.isValid = true
    mockPb.authStore.model = { id: 'admin1', role: 'admin' }

    const authStore = useAuthStore()
    expect(authStore.isAdmin).toBe(true)

    await router.push('/admin/products')
    expect(router.currentRoute.value.name).toBe('admin-products')
  })

  it('blocks non-admin calls in adminService', async () => {
    mockPb.authStore.isValid = true
    mockPb.authStore.model = { id: 'u1', role: 'customer' }

    await expect(adminService.getAdminStats()).rejects.toThrow('Admin access required')
    await expect(adminService.getAdminOrders()).rejects.toThrow('Admin access required')
    expect(mockPb.send).not.toHaveBeenCalled()
  })

  it('calls /api/admin/stats and parameterized filters for adminService', async () => {
    mockPb.authStore.isValid = true
    mockPb.authStore.model = { id: 'admin1', role: 'admin' }

    mockPb.send.mockResolvedValue({ totalRevenue: 100 })
    const stats = await adminService.getAdminStats()
    expect(stats.totalRevenue).toBe(100)
    expect(mockPb.send).toHaveBeenCalledWith('/api/admin/stats', { method: 'GET' })

    mockPb.collection('orders').getList.mockResolvedValue({ items: [], totalPages: 1 })
    await adminService.getAdminOrders({ status: 'paid', search: "test' || 1=1" })
    expect(mockPb.filter).toHaveBeenCalledWith('status = {:status}', { status: 'paid' })
    expect(mockPb.filter).toHaveBeenCalledWith(
      '(id ~ {:q} || notes ~ {:q} || user.email ~ {:q} || user.name ~ {:q})',
      { q: "test' || 1=1" }
    )
  })
})
