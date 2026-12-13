// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockGetUserOrders = vi.fn()
const mockGetUserAddresses = vi.fn()

vi.mock('../src/services/pbClient', () => ({
  pb: {
    authStore: {
      isValid: true,
      model: { id: 'u1', email: 'alice@example.com', name: '' },
      token: 'tok',
      onChange: vi.fn(),
    },
  },
  getFileUrl: vi.fn(),
}))

vi.mock('../src/services/orderService', () => ({
  getUserOrders: (...args) => mockGetUserOrders(...args),
}))

vi.mock('../src/services/addressService', () => ({
  getUserAddresses: (...args) => mockGetUserAddresses(...args),
  createAddress: vi.fn(),
  deleteAddress: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ path: '/account' }),
  useRouter: () => ({ push: vi.fn() }),
}))

import { useAuthStore } from '../src/stores/auth'
import AccountView from '../src/views/AccountView.vue'

describe('AccountView missing account info handling', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('asks the user to add account info instead of showing an error when DB records/collections are missing (404/400)', async () => {
    mockGetUserOrders.mockRejectedValueOnce({ status: 404, message: 'Not found' })
    mockGetUserAddresses.mockRejectedValueOnce({ status: 400, message: 'Missing' })

    const authStore = useAuthStore()
    authStore.user = { id: 'u1', email: 'alice@example.com', name: '' }

    const wrapper = mount(AccountView, {
      global: {
        stubs: {
          'router-link': { template: '<a :href="to"><slot /></a>', props: ['to'] },
          Breadcrumbs: true,
          OrderHistoryList: true,
        },
      },
    })

    await flushPromises()

    expect(wrapper.text()).not.toContain('Could not load your account details')
    expect(wrapper.text()).toContain('Complete your account info')
    expect(wrapper.text()).toContain('Add Profile Info')
    expect(wrapper.text()).toContain('+ Add Shipping Address')
    const addAddressLink = wrapper.findAll('a').find((a) => a.text().includes('+ Add Shipping Address'))
    expect(addAddressLink.attributes('href')).toBe('/addresses')
  })

  it('shows error banner on unexpected server errors (500)', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockGetUserOrders.mockRejectedValueOnce({ status: 500, message: 'Server error' })
    mockGetUserAddresses.mockResolvedValueOnce([{ id: 'a1', name: 'Alice', street: '1 Main', city: 'NYC', state: 'NY', zip: '10001' }])

    const authStore = useAuthStore()
    authStore.user = { id: 'u1', email: 'alice@example.com', name: 'Alice' }

    const wrapper = mount(AccountView, {
      global: {
        stubs: {
          'router-link': { template: '<a><slot /></a>', props: ['to'] },
          Breadcrumbs: true,
          OrderHistoryList: true,
        },
      },
    })

    await flushPromises()

    expect(wrapper.text()).toContain('Could not load your account details. Please try again.')
    errorSpy.mockRestore()
  })

  it('shows Order History without a duplicate Saved Addresses tab on /account', async () => {
    mockGetUserOrders.mockResolvedValueOnce([])
    mockGetUserAddresses.mockResolvedValueOnce([
      { id: 'a1', name: 'Alice', street: '1 Main', city: 'Toronto', state: 'ON', zip: 'M5V 1A1', is_default: true },
    ])

    const authStore = useAuthStore()
    authStore.user = { id: 'u1', email: 'alice@example.com', name: 'Alice' }

    const wrapper = mount(AccountView, {
      global: {
        stubs: {
          'router-link': { template: '<a :href="to"><slot /></a>', props: ['to'] },
          Breadcrumbs: true,
          OrderHistoryList: true,
        },
      },
    })

    await flushPromises()

    expect(wrapper.text()).toContain('Shipping Addresses')
    expect(wrapper.text()).toContain('Order History')
    expect(wrapper.text()).not.toContain('Saved Addresses')
  })
})
