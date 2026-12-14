import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getCategories, getProducts, getProduct } from '../services/catalogService'
import { getBoundedCache, setBoundedCache } from '../utils/cache'

const MAX_LIST_CACHE = 25
const MAX_PRODUCT_CACHE = 50

export function readInitialRouteData() {
  if (typeof document === 'undefined') return null
  const el = document.getElementById('initial-route-data')
  if (!el) return null
  try {
    return JSON.parse(el.textContent || 'null')
  } catch {
    return null
  }
}

export function buildCatalogListKey(options = {}) {
  const params = new URLSearchParams()
  if (options.categorySlug) params.set('category', String(options.categorySlug))
  if (options.search) params.set('search', String(options.search))
  if (options.minPrice !== null && options.minPrice !== undefined && options.minPrice !== '') {
    params.set('minPrice', String(options.minPrice))
  }
  if (options.maxPrice !== null && options.maxPrice !== undefined && options.maxPrice !== '') {
    params.set('maxPrice', String(options.maxPrice))
  }
  if (options.sort) params.set('sort', String(options.sort))
  if (options.page) params.set('page', String(options.page))
  if (options.perPage) params.set('perPage', String(options.perPage))
  return params.toString() || 'default'
}

export const useCatalogStore = defineStore('catalog', () => {
  const listCache = new Map()
  const productCache = new Map()
  const categories = ref([])
  let categoriesCache = null
  let categoriesPromise = null
  let activeListController = null
  let activeProductController = null
  let initialSeeded = false

  function seedFromInitial(payload = readInitialRouteData()) {
    if (initialSeeded || !payload || typeof payload !== 'object') return false
    initialSeeded = true

    if (Array.isArray(payload.categories) && !categoriesCache) {
      categoriesCache = payload.categories
      categories.value = payload.categories
    }

    if (payload.products && Array.isArray(payload.products.items)) {
      const key =
        payload.route === 'home'
          ? buildCatalogListKey({ perPage: 8 })
          : payload.queryOptions
            ? buildCatalogListKey(payload.queryOptions)
            : null
      if (key) {
        setBoundedCache(listCache, key, payload.products, MAX_LIST_CACHE)
      }
    }

    return true
  }

  seedFromInitial()

  async function fetchCategories() {
    if (categoriesCache) return categoriesCache
    if (!categoriesPromise) {
      categoriesPromise = getCategories()
        .then((result) => {
          const list = Array.isArray(result) ? result : []
          categoriesCache = list
          categories.value = list
          return list
        })
        .finally(() => {
          categoriesPromise = null
        })
    }
    return categoriesPromise
  }

  const navCategories = computed(() => {
    const flagged = categories.value.filter((c) => c.show_in_nav)
    return flagged.length > 0 ? flagged : categories.value.slice(0, 5)
  })

  const featuredCategories = computed(() => {
    const flagged = categories.value.filter((c) => c.featured)
    return flagged.length > 0 ? flagged : categories.value.slice(0, 4)
  })

  async function fetchProducts(options = {}) {
    const key = buildCatalogListKey(options)
    const cached = getBoundedCache(listCache, key)
    if (cached !== undefined) return cached

    if (activeListController) {
      activeListController.abort()
    }
    const controller = new AbortController()
    activeListController = controller

    try {
      const result = await getProducts(options, { signal: controller.signal })
      if (controller.signal.aborted) return null
      setBoundedCache(listCache, key, result, MAX_LIST_CACHE)
      return result
    } catch (err) {
      if (controller.signal.aborted || err?.name === 'AbortError' || err?.isAbort) return null
      throw err
    } finally {
      if (activeListController === controller) {
        activeListController = null
      }
    }
  }

  async function fetchProduct(slugOrId) {
    if (!slugOrId) return null
    const cached = getBoundedCache(productCache, slugOrId)
    if (cached !== undefined) return cached

    if (activeProductController) {
      activeProductController.abort()
    }
    const controller = new AbortController()
    activeProductController = controller

    try {
      const product = await getProduct(slugOrId, { signal: controller.signal })
      if (controller.signal.aborted) return null
      if (product) {
        setBoundedCache(productCache, slugOrId, product, MAX_PRODUCT_CACHE)
        if (product.slug && product.slug !== slugOrId) {
          setBoundedCache(productCache, product.slug, product, MAX_PRODUCT_CACHE)
        }
      }
      return product
    } catch (err) {
      if (controller.signal.aborted || err?.name === 'AbortError' || err?.isAbort) return null
      throw err
    } finally {
      if (activeProductController === controller) {
        activeProductController = null
      }
    }
  }

  function clearCache() {
    listCache.clear()
    productCache.clear()
    categoriesCache = null
    categoriesPromise = null
    categories.value = []
    initialSeeded = false
  }

  return {
    categories,
    navCategories,
    featuredCategories,
    seedFromInitial,
    fetchCategories,
    fetchProducts,
    fetchProduct,
    clearCache,
  }
})
