<template>
  <div class="space-y-5">
    <!-- Toolbar -->
    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2 flex-1">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search products..."
          class="input input-bordered input-sm rounded-xl w-full sm:w-56 text-xs"
          @input="debouncedLoad"
        />
        <select
          v-model="statusFilter"
          class="select select-bordered select-sm rounded-xl text-xs"
          @change="loadProducts(1)"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <select
          v-model="categoryFilter"
          class="select select-bordered select-sm rounded-xl text-xs"
          @change="loadProducts(1)"
        >
          <option value="">All Categories</option>
          <option v-for="cat in categories" :key="cat.id" :value="cat.id">
            {{ cat.name }}
          </option>
        </select>
      </div>
      <button
        type="button"
        @click="openProductModal()"
        class="btn btn-primary btn-sm rounded-xl text-xs font-bold gap-1.5 shrink-0"
      >
        <Plus class="w-4 h-4" />
        New Product
      </button>
    </div>

    <div v-if="error" class="alert alert-error text-xs rounded-2xl font-bold">
      <span>{{ error }}</span>
    </div>

    <!-- Products Table -->
    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
      <div v-if="loading" class="space-y-2">
        <div v-for="i in 5" :key="i" class="skeleton h-14 w-full rounded-xl"></div>
      </div>
      <div v-else-if="products.length === 0" class="text-center py-10 text-xs text-base-content/60">
        No products match your filters.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="table table-sm">
          <thead>
            <tr class="text-xs text-base-content/60">
              <th>Product</th>
              <th>Category</th>
              <th>Status</th>
              <th>Variants</th>
              <th>Stock</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="product in products" :key="product.id" class="hover">
              <td>
                <div class="flex items-center gap-3">
                  <img
                    :src="productThumbnail(product)"
                    :alt="product.name"
                    class="w-10 h-10 rounded-xl object-cover bg-base-200 shrink-0"
                    @error="handleProductImageError"
                  />
                  <div class="min-w-0">
                    <p class="font-bold text-xs text-base-content truncate max-w-[200px]">{{ product.name }}</p>
                    <p class="text-[11px] font-mono text-base-content/60 truncate max-w-[200px]">{{ product.slug }}</p>
                  </div>
                </div>
              </td>
              <td class="text-xs">{{ product.expand?.category?.name || 'Uncategorized' }}</td>
              <td>
                <span class="badge badge-xs font-bold uppercase" :class="productStatusClass(product.status)">
                  {{ product.status }}
                </span>
              </td>
              <td class="text-xs">
                <button
                  type="button"
                  @click="openVariantsModal(product)"
                  class="btn btn-ghost btn-xs rounded-lg font-bold text-primary"
                >
                  {{ product.variants?.length || 0 }} variants
                </button>
              </td>
              <td class="text-xs font-bold">
                <span :class="totalStock(product) <= 5 ? 'text-warning' : ''">
                  {{ totalStock(product) }}
                </span>
              </td>
              <td class="text-right">
                <div class="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    @click="openProductModal(product)"
                    class="btn btn-ghost btn-xs rounded-lg"
                    aria-label="Edit product"
                  >
                    <Pencil class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    @click="confirmDeleteProduct(product)"
                    class="btn btn-ghost btn-xs rounded-lg text-error"
                    aria-label="Delete product"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="flex items-center justify-between pt-4 mt-4 border-t border-stone-100 dark:border-stone-800 text-xs">
        <span class="text-base-content/60">Page {{ page }} of {{ totalPages }}</span>
        <div class="join">
          <button
            type="button"
            class="join-item btn btn-xs"
            :disabled="page <= 1"
            @click="loadProducts(page - 1)"
          >
            Prev
          </button>
          <button
            type="button"
            class="join-item btn btn-xs"
            :disabled="page >= totalPages"
            @click="loadProducts(page + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Product Create/Edit Modal -->
    <Modal :is-open="isProductModalOpen" :title="editingProduct ? 'Edit Product' : 'New Product'" max-width="lg" @close="isProductModalOpen = false">
      <form id="product-form" @submit.prevent="saveProduct" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Name</span></label>
            <input
              v-model="productForm.name"
              type="text"
              required
              class="input input-bordered input-sm rounded-xl text-xs"
              @input="onNameInput"
            />
          </div>
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Slug</span></label>
            <input
              v-model="productForm.slug"
              type="text"
              required
              class="input input-bordered input-sm rounded-xl text-xs font-mono"
              @input="slugManuallyEdited = true"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Category</span></label>
            <select v-model="productForm.category" class="select select-bordered select-sm rounded-xl text-xs">
              <option value="">Uncategorized</option>
              <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
            </select>
          </div>
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Status</span></label>
            <select v-model="productForm.status" class="select select-bordered select-sm rounded-xl text-xs">
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        <div class="form-control">
          <label class="label py-1"><span class="label-text text-xs font-bold">Description</span></label>
          <textarea
            v-model="productForm.description"
            rows="3"
            class="textarea textarea-bordered rounded-xl text-xs"
          ></textarea>
        </div>

        <div class="form-control">
          <label class="label py-1"><span class="label-text text-xs font-bold">Images (optional)</span></label>
          <input
            type="file"
            multiple
            accept="image/*"
            class="file-input file-input-bordered file-input-sm rounded-xl text-xs w-full"
            @change="onFilesSelected"
          />
        </div>
      </form>

      <template #actions>
        <button type="button" class="btn btn-ghost btn-sm rounded-xl text-xs" @click="isProductModalOpen = false">
          Cancel
        </button>
        <button type="submit" form="product-form" class="btn btn-primary btn-sm rounded-xl text-xs font-bold" :disabled="saving">
          {{ saving ? 'Saving...' : 'Save Product' }}
        </button>
      </template>
    </Modal>

    <!-- Variants Modal -->
    <Modal :is-open="isVariantsModalOpen" :title="`Variants: ${variantProduct?.name || ''}`" max-width="lg" @close="isVariantsModalOpen = false">
      <div class="space-y-4">
        <div v-if="loadingVariants" class="skeleton h-20 w-full rounded-xl"></div>
        <div v-else-if="variants.length === 0" class="text-xs text-base-content/60">
          No variants yet. Add one below.
        </div>
        <div v-else class="overflow-x-auto">
          <table class="table table-xs">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Format / Attr</th>
                <th>Price</th>
                <th>Compare At</th>
                <th>Stock</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="v in variants" :key="v.id">
                <td class="font-mono">{{ v.sku }}</td>
                <td>{{ v.attributes?.Format || '-' }}</td>
                <td>{{ formatPrice(v.price) }}</td>
                <td>{{ v.compare_at_price ? formatPrice(v.compare_at_price) : '-' }}</td>
                <td>{{ v.stock }}</td>
                <td class="text-right">
                  <button type="button" @click="editVariant(v)" class="btn btn-ghost btn-xs">Edit</button>
                  <button type="button" @click="removeVariant(v)" class="btn btn-ghost btn-xs text-error">Del</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <form @submit.prevent="saveVariant" class="border-t border-stone-200/80 dark:border-stone-800 pt-4 space-y-3">
          <h4 class="text-xs font-extrabold uppercase tracking-wider text-base-content/70">
            {{ editingVariant ? 'Edit Variant' : 'Add Variant' }}
          </h4>
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <input v-model="variantForm.sku" type="text" placeholder="SKU" required class="input input-bordered input-xs rounded-lg" />
            <input v-model="variantForm.format" type="text" placeholder="Format (e.g. A6)" class="input input-bordered input-xs rounded-lg" />
            <input v-model.number="variantForm.price" type="number" step="0.01" min="0" placeholder="Price" required class="input input-bordered input-xs rounded-lg" />
            <input v-model.number="variantForm.compare_at_price" type="number" step="0.01" min="0" placeholder="Compare $" class="input input-bordered input-xs rounded-lg" />
            <input v-model.number="variantForm.stock" type="number" min="0" placeholder="Stock" required class="input input-bordered input-xs rounded-lg" />
          </div>
          <div class="flex justify-end gap-2">
            <button v-if="editingVariant" type="button" @click="resetVariantForm" class="btn btn-ghost btn-xs rounded-lg">
              Cancel Edit
            </button>
            <button type="submit" class="btn btn-primary btn-xs rounded-lg font-bold" :disabled="savingVariant">
              {{ savingVariant ? 'Saving...' : editingVariant ? 'Update Variant' : 'Add Variant' }}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { Plus, Pencil, Trash2 } from 'lucide-vue-next'
import Modal from '../../components/ui/Modal.vue'
import { getFileUrl } from '../../services/pbClient'
import { handleProductImageError } from '../../utils/productImage'
import {
  getAdminProducts,
  getAdminCategories,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  getAdminVariants,
  createAdminVariant,
  updateAdminVariant,
  deleteAdminVariant,
} from '../../services/adminService'
import { useToastStore } from '../../stores/toast'
import { formatPrice } from '../../utils/formatters'

const toast = useToastStore()

const loading = ref(true)
const error = ref('')
const products = ref([])
const categories = ref([])
const page = ref(1)
const totalPages = ref(1)
const searchQuery = ref('')
const statusFilter = ref('all')
const categoryFilter = ref('')

// Product Modal
const isProductModalOpen = ref(false)
const editingProduct = ref(null)
const saving = ref(false)
const slugManuallyEdited = ref(false)
const selectedFiles = ref([])
const productForm = ref({
  name: '',
  slug: '',
  category: '',
  status: 'active',
  description: '',
})

// Variants Modal
const isVariantsModalOpen = ref(false)
const variantProduct = ref(null)
const variants = ref([])
const loadingVariants = ref(false)
const savingVariant = ref(false)
const editingVariant = ref(null)
const variantForm = ref({
  sku: '',
  format: '',
  price: 4.99,
  compare_at_price: 0,
  stock: 25,
})

let searchTimer = null
function debouncedLoad() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => loadProducts(1), 250)
}

onUnmounted(() => {
  clearTimeout(searchTimer)
})

function productThumbnail(product) {
  const firstImg = Array.isArray(product.images) ? product.images[0] : product.images
  return getFileUrl(product, firstImg) || '/missing-image.svg'
}

function productStatusClass(status) {
  if (status === 'active') return 'badge-success'
  if (status === 'draft') return 'badge-warning'
  return 'badge-ghost'
}

function totalStock(product) {
  return (product.variants || []).reduce((sum, v) => sum + Number(v.stock || 0), 0)
}

function slugify(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function onNameInput() {
  if (!editingProduct.value && !slugManuallyEdited.value) {
    productForm.value.slug = slugify(productForm.value.name)
  }
}

function onFilesSelected(e) {
  selectedFiles.value = Array.from(e.target?.files || [])
}

async function loadProducts(targetPage = 1) {
  loading.value = true
  error.value = ''
  page.value = targetPage
  try {
    const res = await getAdminProducts({
      page: targetPage,
      perPage: 20,
      search: searchQuery.value,
      status: statusFilter.value,
      categoryId: categoryFilter.value,
    })
    products.value = res.items || []
    totalPages.value = res.totalPages || 1
  } catch (err) {
    error.value = err?.message || 'Failed to load products.'
  } finally {
    loading.value = false
  }
}

function openProductModal(product = null) {
  editingProduct.value = product
  slugManuallyEdited.value = !!product
  selectedFiles.value = []
  productForm.value = {
    name: product?.name || '',
    slug: product?.slug || '',
    category: product?.category || '',
    status: product?.status || 'active',
    description: product?.description || '',
  }
  isProductModalOpen.value = true
}

async function saveProduct() {
  saving.value = true
  try {
    let payload
    if (selectedFiles.value.length > 0) {
      const fd = new FormData()
      fd.append('name', productForm.value.name)
      fd.append('slug', productForm.value.slug)
      fd.append('category', productForm.value.category)
      fd.append('status', productForm.value.status)
      fd.append('description', productForm.value.description)
      for (const file of selectedFiles.value) {
        fd.append('images', file)
      }
      payload = fd
    } else {
      payload = { ...productForm.value }
    }

    if (editingProduct.value) {
      await updateAdminProduct(editingProduct.value.id, payload)
      toast.success('Product updated')
    } else {
      await createAdminProduct(payload)
      toast.success('Product created')
    }
    isProductModalOpen.value = false
    await loadProducts(page.value)
  } catch (err) {
    toast.error(err?.message || 'Failed to save product')
  } finally {
    saving.value = false
  }
}

async function confirmDeleteProduct(product) {
  if (!window.confirm(`Delete product "${product.name}"?`)) return
  try {
    await deleteAdminProduct(product.id)
    toast.success('Product deleted')
    await loadProducts(page.value)
  } catch (err) {
    toast.error(err?.message || 'Failed to delete product')
  }
}

async function openVariantsModal(product) {
  variantProduct.value = product
  isVariantsModalOpen.value = true
  resetVariantForm()
  await loadVariants(product.id)
}

async function loadVariants(productId) {
  loadingVariants.value = true
  try {
    variants.value = await getAdminVariants(productId)
  } catch (err) {
    toast.error(err?.message || 'Failed to load variants')
  } finally {
    loadingVariants.value = false
  }
}

function resetVariantForm() {
  editingVariant.value = null
  variantForm.value = { sku: '', format: '', price: 4.99, compare_at_price: 0, stock: 25 }
}

function editVariant(v) {
  editingVariant.value = v
  variantForm.value = {
    sku: v.sku || '',
    format: v.attributes?.Format || '',
    price: Number(v.price || 0),
    compare_at_price: Number(v.compare_at_price || 0),
    stock: Number(v.stock || 0),
  }
}

async function saveVariant() {
  if (!variantProduct.value) return
  savingVariant.value = true
  try {
    const payload = {
      product: variantProduct.value.id,
      sku: variantForm.value.sku,
      price: Number(variantForm.value.price),
      compare_at_price: Number(variantForm.value.compare_at_price || 0),
      stock: Number(variantForm.value.stock),
      attributes: variantForm.value.format ? { Format: variantForm.value.format } : {},
    }
    if (editingVariant.value) {
      await updateAdminVariant(editingVariant.value.id, payload)
      toast.success('Variant updated')
    } else {
      await createAdminVariant(payload)
      toast.success('Variant added')
    }
    resetVariantForm()
    await loadVariants(variantProduct.value.id)
    await loadProducts(page.value)
  } catch (err) {
    toast.error(err?.message || 'Failed to save variant')
  } finally {
    savingVariant.value = false
  }
}

async function removeVariant(v) {
  if (!window.confirm(`Delete variant "${v.sku}"?`)) return
  try {
    await deleteAdminVariant(v.id)
    toast.success('Variant deleted')
    await loadVariants(variantProduct.value.id)
    await loadProducts(page.value)
  } catch (err) {
    toast.error(err?.message || 'Failed to delete variant')
  }
}

onMounted(async () => {
  try {
    categories.value = await getAdminCategories()
  } catch {}
  await loadProducts(1)
})
</script>
