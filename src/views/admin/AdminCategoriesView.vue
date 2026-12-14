<template>
  <div class="space-y-5">
    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 flex items-center justify-between gap-3">
      <div>
        <h2 class="text-sm font-extrabold text-base-content">Categories</h2>
        <p class="text-xs text-base-content/60">Organize greeting cards into browsable collections.</p>
      </div>
      <button type="button" @click="openModal()" class="btn btn-primary btn-sm rounded-xl text-xs font-bold gap-1.5">
        <Plus class="w-4 h-4" />
        New Category
      </button>
    </div>

    <div v-if="error" class="alert alert-error text-xs rounded-2xl font-bold">
      <span>{{ error }}</span>
    </div>

    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
      <div v-if="loading" class="space-y-2">
        <div v-for="i in 4" :key="i" class="skeleton h-12 w-full rounded-xl"></div>
      </div>
      <div v-else-if="categories.length === 0" class="text-center py-8 text-xs text-base-content/60">
        No categories found.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="table table-sm">
          <thead>
            <tr class="text-xs text-base-content/60">
              <th>Order</th>
              <th>Name</th>
              <th>Slug</th>
              <th>Parent</th>
              <th>Visibility</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cat in categories" :key="cat.id" class="hover">
              <td class="text-xs text-base-content/60 font-mono w-12">{{ cat.sort_order ?? 0 }}</td>
              <td class="font-bold text-xs">
                <div class="flex items-center gap-2.5">
                  <img
                    v-if="cat.image"
                    :src="getFileUrl(cat, cat.image)"
                    :alt="cat.name"
                    class="w-7 h-7 rounded-lg object-cover border border-stone-200/70 dark:border-stone-700"
                  />
                  <span v-else :class="['w-2.5 h-2.5 rounded-full flex-shrink-0', cat.accent_color || 'bg-primary']"></span>
                  <div class="min-w-0">
                    <div class="truncate">{{ cat.name }}</div>
                    <div v-if="cat.description" class="text-[11px] font-normal text-base-content/60 truncate max-w-xs">
                      {{ cat.description }}
                    </div>
                  </div>
                </div>
              </td>
              <td class="font-mono text-xs text-base-content/70">{{ cat.slug }}</td>
              <td class="text-xs text-base-content/70">{{ cat.expand?.parent?.name || '-' }}</td>
              <td class="text-xs">
                <div class="flex flex-wrap gap-1">
                  <span v-if="cat.featured" class="badge badge-primary badge-xs font-semibold">Home</span>
                  <span v-if="cat.show_in_nav" class="badge badge-outline badge-xs font-semibold">Nav</span>
                  <span v-if="!cat.featured && !cat.show_in_nav" class="text-base-content/40">-</span>
                </div>
              </td>
              <td class="text-right">
                <button type="button" @click="openModal(cat)" class="btn btn-ghost btn-xs rounded-lg" aria-label="Edit category">
                  <Pencil class="w-3.5 h-3.5" />
                </button>
                <button type="button" @click="confirmDelete(cat)" class="btn btn-ghost btn-xs rounded-lg text-error" aria-label="Delete category">
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <Modal :is-open="isModalOpen" :title="editing ? 'Edit Category' : 'New Category'" max-width="sm" @close="isModalOpen = false">
      <form id="cat-form" @submit.prevent="saveCategory" class="space-y-3">
        <div class="form-control">
          <label class="label py-1"><span class="label-text text-xs font-bold">Name</span></label>
          <input v-model="form.name" type="text" required class="input input-bordered input-sm rounded-xl text-xs" @input="onNameInput" />
        </div>
        <div class="form-control">
          <label class="label py-1"><span class="label-text text-xs font-bold">Slug</span></label>
          <input v-model="form.slug" type="text" required class="input input-bordered input-sm rounded-xl text-xs font-mono" @input="slugEdited = true" />
        </div>
        <div class="form-control">
          <label class="label py-1"><span class="label-text text-xs font-bold">Description</span></label>
          <textarea v-model="form.description" rows="2" class="textarea textarea-bordered textarea-sm rounded-xl text-xs" placeholder="Short description shown on storefront" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Parent Category</span></label>
            <select v-model="form.parent" class="select select-bordered select-sm rounded-xl text-xs">
              <option value="">None</option>
              <option v-for="c in categories.filter((x) => x.id !== editing?.id)" :key="c.id" :value="c.id">
                {{ c.name }}
              </option>
            </select>
          </div>
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Sort Order</span></label>
            <input v-model.number="form.sort_order" type="number" class="input input-bordered input-sm rounded-xl text-xs" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Accent Dot</span></label>
            <select v-model="form.accent_color" class="select select-bordered select-sm rounded-xl text-xs">
              <option value="bg-primary">Terracotta (Default)</option>
              <option value="bg-amber-500">Amber</option>
              <option value="bg-emerald-600">Emerald</option>
              <option value="bg-rose-500">Rose</option>
              <option value="bg-sky-500">Sky</option>
              <option value="bg-violet-500">Violet</option>
            </select>
          </div>
          <div class="form-control justify-end pb-1">
            <label class="label cursor-pointer justify-start gap-2 py-1">
              <input v-model="form.featured" type="checkbox" class="checkbox checkbox-primary checkbox-xs" />
              <span class="label-text text-xs font-semibold">Featured on Home</span>
            </label>
            <label class="label cursor-pointer justify-start gap-2 py-1">
              <input v-model="form.show_in_nav" type="checkbox" class="checkbox checkbox-primary checkbox-xs" />
              <span class="label-text text-xs font-semibold">Show in Nav & Footer</span>
            </label>
          </div>
        </div>
        <div class="form-control">
          <label class="label py-1"><span class="label-text text-xs font-bold">Category Image</span></label>
          <div v-if="editing?.image && !removeImage && !imageFile" class="flex items-center gap-3 mb-2">
            <img :src="getFileUrl(editing, editing.image)" :alt="editing.name" class="w-12 h-12 rounded-xl object-cover border border-stone-200 dark:border-stone-700" />
            <button type="button" @click="removeImage = true" class="btn btn-ghost btn-xs text-error">Remove</button>
          </div>
          <input type="file" accept="image/jpeg,image/png,image/webp" @change="onImageChange" class="file-input file-input-bordered file-input-xs rounded-xl w-full" />
        </div>
      </form>
      <template #actions>
        <button type="button" class="btn btn-ghost btn-sm rounded-xl text-xs" @click="isModalOpen = false">Cancel</button>
        <button type="submit" form="cat-form" class="btn btn-primary btn-sm rounded-xl text-xs font-bold" :disabled="saving">
          {{ saving ? 'Saving...' : 'Save' }}
        </button>
      </template>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Plus, Pencil, Trash2 } from 'lucide-vue-next'
import Modal from '../../components/ui/Modal.vue'
import {
  getAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
} from '../../services/adminService'
import { useToastStore } from '../../stores/toast'
import { useCatalogStore } from '../../stores/catalog'
import { getFileUrl } from '../../services/pbClient'

const toast = useToastStore()
const catalogStore = useCatalogStore()
const loading = ref(true)
const error = ref('')
const categories = ref([])

const isModalOpen = ref(false)
const editing = ref(null)
const saving = ref(false)
const slugEdited = ref(false)
const imageFile = ref(null)
const removeImage = ref(false)
const form = ref({
  name: '',
  slug: '',
  description: '',
  parent: '',
  sort_order: 0,
  featured: false,
  show_in_nav: false,
  accent_color: 'bg-primary',
})

function onNameInput() {
  if (!editing.value && !slugEdited.value) {
    form.value.slug = String(form.value.name || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  }
}

async function loadCategories() {
  loading.value = true
  error.value = ''
  try {
    categories.value = await getAdminCategories()
  } catch (err) {
    error.value = err?.message || 'Failed to load categories.'
  } finally {
    loading.value = false
  }
}

function onImageChange(event) {
  const file = event.target?.files?.[0] || null
  imageFile.value = file
  if (file) removeImage.value = false
}

function openModal(cat = null) {
  editing.value = cat
  slugEdited.value = !!cat
  imageFile.value = null
  removeImage.value = false
  form.value = {
    name: cat?.name || '',
    slug: cat?.slug || '',
    description: cat?.description || '',
    parent: cat?.parent || '',
    sort_order: Number(cat?.sort_order || 0),
    featured: Boolean(cat?.featured),
    show_in_nav: Boolean(cat?.show_in_nav),
    accent_color: cat?.accent_color || 'bg-primary',
  }
  isModalOpen.value = true
}

async function saveCategory() {
  saving.value = true
  try {
    let payload
    if (imageFile.value) {
      const fd = new FormData()
      fd.append('name', form.value.name)
      fd.append('slug', form.value.slug)
      fd.append('description', form.value.description || '')
      fd.append('parent', form.value.parent || '')
      fd.append('sort_order', String(Number(form.value.sort_order || 0)))
      fd.append('featured', form.value.featured ? 'true' : 'false')
      fd.append('show_in_nav', form.value.show_in_nav ? 'true' : 'false')
      fd.append('accent_color', form.value.accent_color || 'bg-primary')
      fd.append('image', imageFile.value)
      payload = fd
    } else {
      payload = {
        name: form.value.name,
        slug: form.value.slug,
        description: form.value.description || '',
        parent: form.value.parent || null,
        sort_order: Number(form.value.sort_order || 0),
        featured: Boolean(form.value.featured),
        show_in_nav: Boolean(form.value.show_in_nav),
        accent_color: form.value.accent_color || 'bg-primary',
      }
      if (removeImage.value) {
        payload.image = null
      }
    }
    if (editing.value) {
      await updateAdminCategory(editing.value.id, payload)
      toast.success('Category updated')
    } else {
      await createAdminCategory(payload)
      toast.success('Category created')
    }
    isModalOpen.value = false
    catalogStore.clearCache()
    await Promise.all([loadCategories(), catalogStore.fetchCategories()])
  } catch (err) {
    toast.error(err?.message || 'Failed to save category')
  } finally {
    saving.value = false
  }
}

async function confirmDelete(cat) {
  if (!window.confirm(`Delete category "${cat.name}"?`)) return
  try {
    await deleteAdminCategory(cat.id)
    toast.success('Category deleted')
    catalogStore.clearCache()
    await Promise.all([loadCategories(), catalogStore.fetchCategories()])
  } catch (err) {
    toast.error(err?.message || 'Failed to delete category')
  }
}

onMounted(loadCategories)
</script>
