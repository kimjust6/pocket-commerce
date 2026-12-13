// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockGetUserAddresses = vi.fn()
const mockCreateAddress = vi.fn()
const mockUpdateAddress = vi.fn()
const mockDeleteAddress = vi.fn()

vi.mock('../src/services/pbClient', () => ({
  pb: {
    authStore: {
      isValid: true,
      model: { id: 'u1', email: 'alice@example.com', name: 'Alice' },
      token: 'tok',
      onChange: vi.fn(),
    },
  },
  getFileUrl: vi.fn(),
}))

vi.mock('../src/services/addressService', () => ({
  getUserAddresses: (...args) => mockGetUserAddresses(...args),
  createAddress: (...args) => mockCreateAddress(...args),
  updateAddress: (...args) => mockUpdateAddress(...args),
  deleteAddress: (...args) => mockDeleteAddress(...args),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ path: '/addresses' }),
  useRouter: () => ({ push: vi.fn() }),
}))

import AddressesView from '../src/views/AddressesView.vue'

describe('AddressesView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders all saved addresses and lets the user select a default shipping address', async () => {
    const addr1 = { id: 'a1', name: 'Alice Home', street: '100 Main St', city: 'Austin', state: 'TX', zip: '78701', is_default: true }
    const addr2 = { id: 'a2', name: 'Alice Work', street: '200 Congress Ave', city: 'Austin', state: 'TX', zip: '78702', is_default: false }

    mockGetUserAddresses.mockResolvedValueOnce([addr1, addr2])
    mockUpdateAddress.mockResolvedValue({})

    const wrapper = mount(AddressesView, {
      global: {
        stubs: {
          'router-link': { template: '<a :href="to"><slot /></a>', props: ['to'] },
          Breadcrumbs: true,
        },
      },
    })

    await flushPromises()

    expect(wrapper.text()).toContain('Shipping Addresses')
    expect(wrapper.text()).toContain('Add Shipping Address')
    expect(wrapper.text()).toContain('100 Main St')
    expect(wrapper.text()).toContain('200 Congress Ave')
    expect(wrapper.text()).toContain('Default shipping address')

    const setDefaultBtn = wrapper.findAll('button').find((b) => b.text() === 'Set as Default')
    expect(setDefaultBtn).toBeTruthy()
    await setDefaultBtn.trigger('click')
    await flushPromises()

    expect(mockUpdateAddress).toHaveBeenCalledWith('a1', { is_default: false })
    expect(mockUpdateAddress).toHaveBeenCalledWith('a2', { is_default: true })
  })

  it('submits the inline Add Shipping Address form on the page with Canada as default country', async () => {
    mockGetUserAddresses.mockResolvedValueOnce([])
    mockCreateAddress.mockResolvedValueOnce({ id: 'a3' })
    mockGetUserAddresses.mockResolvedValueOnce([
      { id: 'a3', name: 'Alice', country: 'Canada', street: '300 Oak Rd', city: 'Toronto', state: 'ON', zip: 'M5V 2T6', is_default: true },
    ])

    const wrapper = mount(AddressesView, {
      global: {
        stubs: {
          'router-link': { template: '<a :href="to"><slot /></a>', props: ['to'] },
          Breadcrumbs: true,
        },
      },
    })

    await flushPromises()

    expect(wrapper.find('select').element.value).toBe('Canada')
    await wrapper.find('input[placeholder="Recipient Name"]').setValue('Alice')
    await wrapper.find('input[placeholder="123 Example Street"]').setValue('300 Oak Rd')
    await wrapper.find('input[placeholder="Toronto"]').setValue('Toronto')
    await wrapper.find('input[placeholder="ON"]').setValue('ON')
    await wrapper.find('input[placeholder="M5V 2T6"]').setValue('M5V 2T6')
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    expect(mockCreateAddress).toHaveBeenCalledWith({
      name: 'Alice',
      country: 'Canada',
      street: '300 Oak Rd',
      city: 'Toronto',
      state: 'ON',
      zip: 'M5V 2T6',
      is_default: true,
    })
    expect(wrapper.text()).toContain('300 Oak Rd')
    expect(wrapper.text()).toContain('Canada')
  })

  it('shows empty state without error banner when DB returns 404', async () => {
    mockGetUserAddresses.mockRejectedValueOnce({ status: 404, message: 'Not found' })

    const wrapper = mount(AddressesView, {
      global: {
        stubs: {
          'router-link': { template: '<a :href="to"><slot /></a>', props: ['to'] },
          Breadcrumbs: true,
        },
      },
    })

    await flushPromises()

    expect(wrapper.text()).toContain('No saved addresses')
    expect(wrapper.text()).not.toContain('Could not load your shipping addresses')
  })
})
