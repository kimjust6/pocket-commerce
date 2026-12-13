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

vi.mock('../src/services/orderService', () => ({
  createOrder: vi.fn().mockResolvedValue({ id: 'ord1' }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ query: {} }),
}))

import { useAuthStore } from '../src/stores/auth'
import { useCartStore } from '../src/stores/cart'
import { useCheckout } from '../src/composables/useCheckout'
import CheckoutView from '../src/views/CheckoutView.vue'

describe('Checkout saved addresses', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('loads saved addresses, prefers the default address, and allows switching or adding a new address', async () => {
    const addr1 = { id: 'a1', name: 'Alice Home', street: '100 Main St', city: 'Austin', state: 'TX', zip: '78701', is_default: false }
    const addr2 = { id: 'a2', name: 'Alice Work', street: '200 Congress Ave', city: 'Austin', state: 'TX', zip: '78702', is_default: true }
    const addr3 = { id: 'a3', name: 'Mom House', street: '300 Oak Rd', city: 'Dallas', state: 'TX', zip: '75201', is_default: false }

    mockGetUserAddresses.mockResolvedValueOnce([addr1, addr2])

    const authStore = useAuthStore()
    authStore.user = { id: 'u1', email: 'alice@example.com', name: 'Alice' }

    const checkout = useCheckout()
    await checkout.loadSavedAddresses()

    expect(checkout.selectedAddressId.value).toBe('a2')
    expect(checkout.form.value.street).toBe('200 Congress Ave')

    checkout.selectSavedAddress('a1')
    expect(checkout.selectedAddressId.value).toBe('a1')
    expect(checkout.form.value.fullName).toBe('Alice Home')
    expect(checkout.form.value.street).toBe('100 Main St')

    checkout.clearSelectedAddress()
    expect(checkout.selectedAddressId.value).toBeNull()
    expect(checkout.form.value.street).toBe('')

    mockCreateAddress.mockResolvedValueOnce(addr3)
    mockGetUserAddresses.mockResolvedValueOnce([addr3, addr1, addr2])
    await checkout.saveNewAddress({
      name: 'Mom House',
      street: '300 Oak Rd',
      city: 'Dallas',
      state: 'TX',
      zip: '75201',
    })

    expect(mockCreateAddress).toHaveBeenCalledWith({
      name: 'Mom House',
      street: '300 Oak Rd',
      city: 'Dallas',
      state: 'TX',
      zip: '75201',
      is_default: false,
    })
    expect(checkout.selectedAddressId.value).toBe('a3')
    expect(checkout.form.value.street).toBe('300 Oak Rd')
  })

  it('renders saved address cards and links Add New Address to /addresses in CheckoutView', async () => {
    const addr1 = { id: 'a1', name: 'Alice Home', street: '100 Main St', city: 'Austin', state: 'TX', zip: '78701' }
    const addr2 = { id: 'a2', name: 'Alice Work', street: '200 Congress Ave', city: 'Austin', state: 'TX', zip: '78702' }
    mockGetUserAddresses.mockResolvedValueOnce([addr1, addr2])

    const authStore = useAuthStore()
    authStore.user = { id: 'u1', email: 'alice@example.com', name: 'Alice' }

    const cartStore = useCartStore()
    cartStore.items = [{ id: 'p1_v1', productId: 'p1', variantId: 'v1', name: 'Card', price: 5, quantity: 1 }]

    const wrapper = mount(CheckoutView, {
      global: {
        stubs: {
          'router-link': { template: '<a :href="to"><slot /></a>', props: ['to'] },
          Breadcrumbs: true,
          CartItemRow: true,
          OrderSummary: true,
          StripePaymentInfo: true,
          BananoPaymentInfo: true,
        },
      },
    })

    await flushPromises()

    expect(wrapper.text()).toContain('Saved Addresses')
    expect(wrapper.text()).toContain('100 Main St')
    expect(wrapper.text()).toContain('200 Congress Ave')
    expect(wrapper.text()).toContain('+ Add New Address')
    const addLink = wrapper.findAll('a').find((a) => a.text().includes('+ Add New Address'))
    expect(addLink.attributes('href')).toBe('/addresses')
    expect(wrapper.text()).toContain('Use a different address')

    // Click second saved address card
    const workCard = wrapper.findAll('button').find((b) => b.text().includes('200 Congress Ave'))
    await workCard.trigger('click')
    expect(wrapper.find('input[placeholder="123 Celebration Way, Apt 4"]').element.value).toBe('200 Congress Ave')

    // Click "Use a different address"
    const differentBtn = wrapper.findAll('button').find((b) => b.text().includes('Use a different address'))
    await differentBtn.trigger('click')
    expect(wrapper.find('input[placeholder="123 Celebration Way, Apt 4"]').element.value).toBe('')
    expect(wrapper.find('select').element.value).toBe('Canada')
    await wrapper.find('select').setValue('United Kingdom')
    expect(wrapper.text()).toContain('Postal / ZIP Code')
    expect(wrapper.text()).toContain('Save address for future orders')
  })
})
