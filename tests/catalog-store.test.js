import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { setBoundedCache, getBoundedCache } from '../src/utils/cache'

const mockGetCategories = vi.fn()
const mockGetProducts = vi.fn()
const mockGetProduct = vi.fn()

vi.mock('../src/services/catalogService', () => ({
  getCategories: mockGetCategories,
  getProducts: mockGetProducts,
  getProduct: mockGetProduct,
}))

const { useCatalogStore } = await import('../src/stores/catalog.js')

describe('Bounded Cache', () => {
  it('evicts the oldest entry when exceeding maxSize and refreshes recency on get', () => {
    const cache = new Map()
    setBoundedCache(cache, 'a', 1, 2)
    setBoundedCache(cache, 'b', 2, 2)
    expect(getBoundedCache(cache, 'a')).toBe(1)
    setBoundedCache(cache, 'c', 3, 2)

    expect(cache.has('b')).toBe(false)
    expect(cache.get('a')).toBe(1)
    expect(cache.get('c')).toBe(3)
  })
})

describe('Catalog Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('caches categories after first fetch', async () => {
    mockGetCategories.mockResolvedValue([{ id: 'c1', name: 'Birthday' }])
    const store = useCatalogStore()

    const first = await store.fetchCategories()
    const second = await store.fetchCategories()

    expect(first).toEqual([{ id: 'c1', name: 'Birthday' }])
    expect(second).toEqual(first)
    expect(mockGetCategories).toHaveBeenCalledTimes(1)
  })

  it('caches product list queries by normalized filter key', async () => {
    mockGetProducts.mockResolvedValue({ items: [{ id: 'p1', name: 'Card' }] })
    const store = useCatalogStore()

    await store.fetchProducts({ categorySlug: 'birthday', page: 1 })
    await store.fetchProducts({ categorySlug: 'birthday', page: 1 })

    expect(mockGetProducts).toHaveBeenCalledTimes(1)

    await store.fetchProducts({ categorySlug: 'animals', page: 1 })
    expect(mockGetProducts).toHaveBeenCalledTimes(2)
  })

  it('caches product details by both id and slug and clears on clearCache', async () => {
    mockGetProduct.mockResolvedValue({ id: 'p1', slug: 'funny-cat', name: 'Funny Cat' })
    const store = useCatalogStore()

    await store.fetchProduct('p1')
    const bySlug = await store.fetchProduct('funny-cat')

    expect(bySlug?.name).toBe('Funny Cat')
    expect(mockGetProduct).toHaveBeenCalledTimes(1)

    store.clearCache()
    await store.fetchProduct('funny-cat')
    expect(mockGetProduct).toHaveBeenCalledTimes(2)
  })

  it('seeds categories and product list cache from initial route payload without network fetch', async () => {
    const store = useCatalogStore()
    const seeded = store.seedFromInitial({
      route: 'home',
      categories: [{ id: 'c1', name: 'Birthday', slug: 'birthday' }],
      products: {
        items: [{ id: 'p1', name: 'Toast Card', slug: 'toast-card' }],
        page: 1,
        perPage: 8,
        totalItems: 1,
        totalPages: 1,
      },
    })

    expect(seeded).toBe(true)
    const cats = await store.fetchCategories()
    const prods = await store.fetchProducts({ perPage: 8 })

    expect(cats).toEqual([{ id: 'c1', name: 'Birthday', slug: 'birthday' }])
    expect(prods.items).toHaveLength(1)
    expect(mockGetCategories).not.toHaveBeenCalled()
    expect(mockGetProducts).not.toHaveBeenCalled()
  })

  it('forwards AbortController.signal to getProducts and aborts superseded requests', async () => {
    let firstSignal
    mockGetProducts
      .mockImplementationOnce((_opts, reqOpts) => {
        firstSignal = reqOpts.signal
        return new Promise((resolve) => setTimeout(() => resolve({ items: [{ id: 'stale' }] }), 20))
      })
      .mockResolvedValueOnce({ items: [{ id: 'fresh' }] })

    const store = useCatalogStore()
    const p1 = store.fetchProducts({ categorySlug: 'birthday', page: 1 })
    const p2 = store.fetchProducts({ categorySlug: 'animals', page: 1 })

    const [r1, r2] = await Promise.all([p1, p2])
    expect(firstSignal.aborted).toBe(true)
    expect(r1).toBeNull()
    expect(r2).toEqual({ items: [{ id: 'fresh' }] })
  })

  it('derives navCategories and featuredCategories from DB flags with fallback', async () => {
    mockGetCategories.mockResolvedValue([
      { id: 'c1', name: 'Birthday', slug: 'birthday', show_in_nav: true, featured: true },
      { id: 'c2', name: 'Animals', slug: 'animals', show_in_nav: false, featured: true },
      { id: 'c3', name: 'Holidays', slug: 'holidays', show_in_nav: true, featured: false },
    ])
    const store = useCatalogStore()
    await store.fetchCategories()

    expect(store.navCategories.map((c) => c.slug)).toEqual(['birthday', 'holidays'])
    expect(store.featuredCategories.map((c) => c.slug)).toEqual(['birthday', 'animals'])

    store.clearCache()
    mockGetCategories.mockResolvedValue([
      { id: 'c1', name: 'A', slug: 'a' },
      { id: 'c2', name: 'B', slug: 'b' },
      { id: 'c3', name: 'C', slug: 'c' },
      { id: 'c4', name: 'D', slug: 'd' },
      { id: 'c5', name: 'E', slug: 'e' },
      { id: 'c6', name: 'F', slug: 'f' },
    ])
    await store.fetchCategories()
    expect(store.navCategories).toHaveLength(5)
    expect(store.featuredCategories).toHaveLength(4)
  })
})
