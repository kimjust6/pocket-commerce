// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { reactive } from 'vue'

const mockPush = vi.fn()
const mockRoute = reactive({ path: '/shop', query: {} })
const mockGetCategories = vi.fn()
const mockGetProducts = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({ push: mockPush }),
}))

vi.mock('../src/services/catalogService', () => ({
  getCategories: (...args) => mockGetCategories(...args),
  getProducts: (...args) => mockGetProducts(...args),
  getProduct: vi.fn(),
}))

import ShopView from '../src/views/ShopView.vue'

function makeProduct(i) {
  return {
    id: `p${i}`,
    name: `Card ${i}`,
    slug: `card-${i}`,
    primaryImage: '/card-birthday.webp',
    images: ['/card-birthday.webp'],
    price: 4.99,
    compareAtPrice: 0,
    categoryName: 'Birthday',
    categorySlug: 'birthday',
  }
}

describe('ShopView pagination', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockRoute.query = {}
    mockGetCategories.mockResolvedValue([{ id: 'c1', name: 'Birthday', slug: 'birthday' }])
    window.scrollTo = vi.fn()
  })

  it('renders pagination controls when totalPages > 1 and navigates on click', async () => {
    mockGetProducts.mockResolvedValueOnce({
      page: 1,
      perPage: 18,
      totalItems: 40,
      totalPages: 3,
      items: Array.from({ length: 18 }, (_, i) => makeProduct(i + 1)),
    })

    const wrapper = mount(ShopView, {
      global: {
        stubs: {
          Breadcrumbs: true,
          ProductCard: { template: '<div class="product-stub">{{ product.name }}</div>', props: ['product'] },
          ProductCardSkeleton: true,
        },
      },
    })

    await flushPromises()

    expect(wrapper.text()).toContain('Showing 18 of 40 handcrafted designs')
    expect(wrapper.text()).toContain('Page 1 of 3')
    const nav = wrapper.find('nav[aria-label="Shop pagination"]')
    expect(nav.exists()).toBe(true)

    const prevBtn = nav.find('button[aria-label="Previous page"]')
    const nextBtn = nav.find('button[aria-label="Next page"]')
    expect(prevBtn.attributes('disabled')).toBeDefined()
    expect(nextBtn.attributes('disabled')).toBeUndefined()

    await nextBtn.trigger('click')
    expect(mockPush).toHaveBeenCalledWith({
      path: '/shop',
      query: { page: '2' },
    })
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
    wrapper.unmount()
  })

  it('hides pagination controls when there is only one page', async () => {
    mockGetProducts.mockResolvedValueOnce({
      page: 1,
      perPage: 18,
      totalItems: 5,
      totalPages: 1,
      items: Array.from({ length: 5 }, (_, i) => makeProduct(i + 1)),
    })

    const wrapper = mount(ShopView, {
      global: {
        stubs: {
          Breadcrumbs: true,
          ProductCard: { template: '<div class="product-stub">{{ product.name }}</div>', props: ['product'] },
          ProductCardSkeleton: true,
        },
      },
    })

    await flushPromises()

    expect(wrapper.find('nav[aria-label="Shop pagination"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('persists sort selection in query params and resets to page 1', async () => {
    mockRoute.query = { page: '2' }
    mockGetProducts.mockResolvedValue({
      page: 2,
      perPage: 18,
      totalItems: 40,
      totalPages: 3,
      items: Array.from({ length: 18 }, (_, i) => makeProduct(i + 1)),
    })

    const wrapper = mount(ShopView, {
      global: {
        stubs: {
          Breadcrumbs: true,
          ProductCard: { template: '<div class="product-stub">{{ product.name }}</div>', props: ['product'] },
          ProductCardSkeleton: true,
        },
      },
    })

    await flushPromises()

    const select = wrapper.find('select')
    await select.setValue('name')
    expect(mockPush).toHaveBeenCalledWith({
      path: '/shop',
      query: { page: '1', sort: 'name' },
    })

    await select.setValue('-name')
    expect(mockPush).toHaveBeenCalledWith({
      path: '/shop',
      query: { page: '1', sort: '-name' },
    })

    wrapper.unmount()
  })
})
