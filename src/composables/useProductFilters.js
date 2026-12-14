import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export function useProductFilters() {
  const route = useRoute()
  const router = useRouter()

  const selectedCategory = ref(route.query.category || null)
  const searchQuery = ref(route.query.search || '')
  const minPrice = ref(route.query.minPrice || null)
  const maxPrice = ref(route.query.maxPrice || null)
  const selectedSort = ref(route.query.sort || '-id')
  const currentPage = ref(Math.max(1, Number(route.query.page) || 1))

  function syncFromQuery(query = {}) {
    selectedCategory.value = query.category || null
    searchQuery.value = query.search || ''
    minPrice.value = query.minPrice || null
    maxPrice.value = query.maxPrice || null
    selectedSort.value = query.sort || '-id'
    currentPage.value = Math.max(1, Number(query.page) || 1)
  }

  function setCategory(catSlug) {
    selectedCategory.value = catSlug
    currentPage.value = 1
    router.push({
      path: '/shop',
      query: {
        ...route.query,
        category: catSlug || undefined,
        page: undefined,
      },
    })
  }

  function setPage(page) {
    const nextPage = Math.max(1, Number(page) || 1)
    currentPage.value = nextPage
    router.push({
      path: '/shop',
      query: {
        ...route.query,
        page: String(nextPage),
      },
    })
  }

  function setSort(sort) {
    const nextSort = sort || '-id'
    selectedSort.value = nextSort
    currentPage.value = 1
    router.push({
      path: '/shop',
      query: {
        ...route.query,
        sort: nextSort !== '-id' ? nextSort : undefined,
        page: '1',
      },
    })
  }

  function applyPriceFilter() {
    currentPage.value = 1
    router.push({
      path: '/shop',
      query: {
        ...route.query,
        minPrice: minPrice.value !== null && minPrice.value !== '' ? String(minPrice.value) : undefined,
        maxPrice: maxPrice.value !== null && maxPrice.value !== '' ? String(maxPrice.value) : undefined,
        page: '1',
      },
    })
  }

  function clearSearch() {
    searchQuery.value = ''
    currentPage.value = 1
    router.push({
      path: '/shop',
      query: {
        ...route.query,
        search: undefined,
        page: '1',
      },
    })
  }

  function clearPriceFilter() {
    minPrice.value = null
    maxPrice.value = null
    currentPage.value = 1
    router.push({
      path: '/shop',
      query: {
        ...route.query,
        minPrice: undefined,
        maxPrice: undefined,
        page: '1',
      },
    })
  }

  function clearAllFilters() {
    selectedCategory.value = null
    searchQuery.value = ''
    minPrice.value = null
    maxPrice.value = null
    selectedSort.value = '-id'
    currentPage.value = 1
    router.push({ path: '/shop' })
  }

  function toQueryOptions() {
    return {
      categorySlug: selectedCategory.value,
      search: searchQuery.value,
      minPrice: minPrice.value,
      maxPrice: maxPrice.value,
      sort: selectedSort.value,
      page: currentPage.value,
      perPage: 18,
    }
  }

  return {
    selectedCategory,
    searchQuery,
    minPrice,
    maxPrice,
    selectedSort,
    currentPage,
    syncFromQuery,
    setCategory,
    setPage,
    setSort,
    applyPriceFilter,
    clearSearch,
    clearPriceFilter,
    clearAllFilters,
    toQueryOptions,
  }
}
