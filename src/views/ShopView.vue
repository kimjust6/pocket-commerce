<template>
  <div class="py-10 bg-base-100 min-h-screen">
    <div class="container mx-auto px-4 md:px-8 max-w-7xl">
      <!-- Breadcrumb and Title Header -->
      <div class="mb-8">
        <Breadcrumbs :items="[{ label: 'Home', to: '/' }, { label: 'Shop All Cards' }]" />
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 class="text-3xl sm:text-4xl font-extrabold text-base-content tracking-tight">
              Greeting Cards Collection
            </h1>
            <p class="text-xs text-base-content/60 mt-1">
              Showing {{ products.length }} of {{ totalItems }} handcrafted designs
            </p>
          </div>

          <!-- Sort dropdown -->
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-base-content/70">Sort by:</span>
            <select
              v-model="selectedSort"
              @change="setSort(selectedSort)"
              class="select select-bordered select-sm rounded-xl text-xs bg-base-100"
            >
              <option v-for="opt in sortOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <!-- Active Filters Pills -->
      <div class="flex flex-wrap items-center gap-2 mb-6">
        <template v-if="selectedCategory || searchQuery || minPrice || maxPrice">
          <span class="text-xs font-bold text-base-content/60">Active Filters:</span>
          <span v-if="selectedCategory" class="badge badge-primary gap-1 text-xs py-2">
            Category: {{ selectedCategory }}
            <button type="button" aria-label="Clear category filter" @click="setCategory(null)">✕</button>
          </span>
          <span v-if="searchQuery" class="badge badge-primary gap-1 text-xs py-2">
            Search: "{{ searchQuery }}"
            <button type="button" aria-label="Clear search filter" @click="clearSearch">✕</button>
          </span>
          <span v-if="minPrice || maxPrice" class="badge badge-primary gap-1 text-xs py-2">
            Price: ${{ minPrice || 0 }} - ${{ maxPrice || 'max' }}
            <button type="button" aria-label="Clear price filter" @click="clearPriceFilter">✕</button>
          </span>
          <button
            type="button"
            @click="clearAllFilters"
            class="text-xs text-error font-bold hover:underline ml-2"
          >
            Clear All
          </button>
        </template>
        <span v-else class="badge gap-1 text-xs py-2 invisible" aria-hidden="true">&nbsp;</span>
      </div>

      <!-- Main Layout: Sidebar Filters + Products Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <!-- Sidebar Filters -->
        <aside class="space-y-6">
          <!-- Categories Filter -->
          <div class="bg-base-200/50 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 space-y-3">
            <h3 class="font-extrabold text-sm text-base-content uppercase tracking-wider">Categories</h3>
            <ul class="space-y-1">
              <li>
                <button
                  type="button"
                  @click="setCategory(null)"
                  :class="[
                    'w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center justify-between',
                    !selectedCategory ? 'bg-primary text-primary-content font-bold' : 'hover:bg-base-200 text-base-content/80'
                  ]"
                >
                  <span>All Categories</span>
                </button>
              </li>
              <li v-for="cat in categories" :key="cat.slug">
                <button
                  type="button"
                  @click="setCategory(cat.slug)"
                  :class="[
                    'w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center justify-between',
                    selectedCategory === cat.slug ? 'bg-primary text-primary-content font-bold' : 'hover:bg-base-200 text-base-content/80'
                  ]"
                >
                  <span>{{ cat.name }}</span>
                </button>
              </li>
            </ul>
          </div>

          <!-- Price Range Filter -->
          <div class="bg-base-200/50 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 space-y-3">
            <h3 class="font-extrabold text-sm text-base-content uppercase tracking-wider">Price Range</h3>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[10px] font-bold text-base-content/60 block mb-1">Min ($)</label>
                <input
                  v-model.number="minPrice"
                  type="number"
                  placeholder="0"
                  class="input input-sm input-bordered w-full rounded-xl text-xs"
                />
              </div>
              <div>
                <label class="text-[10px] font-bold text-base-content/60 block mb-1">Max ($)</label>
                <input
                  v-model.number="maxPrice"
                  type="number"
                  placeholder="20"
                  class="input input-sm input-bordered w-full rounded-xl text-xs"
                />
              </div>
            </div>
            <button
              type="button"
              @click="applyPriceFilter"
              class="btn btn-outline btn-sm w-full rounded-xl font-bold text-xs"
            >
              Apply Filter
            </button>
          </div>
        </aside>

        <!-- Product Grid Column -->
        <main class="lg:col-span-3">
          <!-- Loading Skeletons -->
          <div v-if="loading" class="grid grid-cols-2 md:grid-cols-3 gap-6">
            <ProductCardSkeleton v-for="n in 6" :key="n" />
          </div>

          <!-- Error State -->
          <div v-else-if="loadError" class="text-center py-16 bg-base-200/40 rounded-2xl border border-stone-200/80 dark:border-stone-800 p-8 space-y-3">
            <p class="font-bold text-base text-base-content">{{ loadError }}</p>
            <button type="button" @click="fetchData" class="btn btn-primary btn-sm rounded-xl font-bold">
              Try Again
            </button>
          </div>

          <!-- Empty State -->
          <div v-else-if="products.length === 0" class="text-center py-16 bg-base-200/40 rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 p-8 space-y-3">
            <Search class="w-10 h-10 text-base-content/30 mx-auto" />
            <h3 class="font-extrabold text-lg text-base-content">No greeting cards found</h3>
            <p class="text-xs text-base-content/60">Try adjusting your filters or search keywords.</p>
            <button type="button" @click="clearAllFilters" class="btn btn-primary btn-sm rounded-xl font-bold mt-2">
              Reset Filters
            </button>
          </div>

          <!-- Products Grid -->
          <div v-else class="space-y-8">
            <div class="grid grid-cols-2 md:grid-cols-3 gap-6">
              <ProductCard v-for="card in products" :key="card.id" :product="card" />
            </div>

            <!-- Pagination -->
            <nav
              v-if="totalPages > 1"
              aria-label="Shop pagination"
              class="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-stone-200/80 dark:border-stone-800"
            >
              <p class="text-xs text-base-content/60">
                Page {{ currentPage }} of {{ totalPages }}
              </p>

              <div class="join">
                <button
                  type="button"
                  class="join-item btn btn-sm btn-outline border-stone-300 dark:border-stone-700"
                  :disabled="currentPage <= 1"
                  aria-label="Previous page"
                  @click="goToPage(currentPage - 1)"
                >
                  Prev
                </button>

                <template v-for="(item, idx) in paginationItems" :key="`p-${idx}-${item}`">
                  <span
                    v-if="item === '...'"
                    class="join-item btn btn-sm btn-disabled bg-base-100 border-stone-300 dark:border-stone-700"
                  >
                    ...
                  </span>
                  <button
                    v-else
                    type="button"
                    class="join-item btn btn-sm"
                    :class="item === currentPage ? 'btn-primary font-bold' : 'btn-outline border-stone-300 dark:border-stone-700'"
                    :aria-current="item === currentPage ? 'page' : undefined"
                    @click="goToPage(item)"
                  >
                    {{ item }}
                  </button>
                </template>

                <button
                  type="button"
                  class="join-item btn btn-sm btn-outline border-stone-300 dark:border-stone-700"
                  :disabled="currentPage >= totalPages"
                  aria-label="Next page"
                  @click="goToPage(currentPage + 1)"
                >
                  Next
                </button>
              </div>
            </nav>
          </div>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Search } from 'lucide-vue-next'
import { useCatalogStore } from '../stores/catalog'
import { useProductFilters } from '../composables/useProductFilters'
import ProductCard from '../components/products/ProductCard.vue'
import ProductCardSkeleton from '../components/products/ProductCardSkeleton.vue'
import Breadcrumbs from '../components/ui/Breadcrumbs.vue'

const route = useRoute()
const catalogStore = useCatalogStore()

const loading = ref(true)
const loadError = ref('')
const products = ref([])
const totalItems = ref(0)
const totalPages = ref(1)
const categories = ref([])

const {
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
} = useProductFilters()

const sortOptions = [
  { value: '-id', label: 'Newest' },
  { value: 'name', label: 'Name: A to Z' },
  { value: '-name', label: 'Name: Z to A' },
]

const paginationItems = computed(() => {
  const total = totalPages.value
  const current = currentPage.value
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const items = [1]
  if (current > 3) items.push('...')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p++) {
    items.push(p)
  }
  if (current < total - 2) items.push('...')
  items.push(total)
  return items
})

async function fetchData() {
  loading.value = true
  loadError.value = ''
  try {
    const res = await catalogStore.fetchProducts(toQueryOptions())
    if (res) {
      products.value = res.items || []
      totalItems.value = Number(res.totalItems ?? products.value.length)
      totalPages.value = Math.max(1, Number(res.totalPages || 1))
    }
  } catch (err) {
    console.error('Error loading shop products:', err)
    loadError.value = 'Could not load greeting cards. Please try again.'
  } finally {
    loading.value = false
  }
}

function goToPage(page) {
  if (page < 1 || page > totalPages.value || page === currentPage.value) return
  setPage(page)
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo(0, 0)
  }
}

watch(
  () => route.query,
  (newQuery) => {
    syncFromQuery(newQuery)
    fetchData()
  }
)

onMounted(async () => {
  try {
    categories.value = await catalogStore.fetchCategories()
  } catch (err) {
    console.error('Error fetching categories:', err)
  }
  await fetchData()
})
</script>

