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
              <th>Name</th>
              <th>Slug</th>
              <th>Parent</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cat in categories" :key="cat.id" class="hover">
              <td class="font-bold text-xs">{{ cat.name }}</td>
              <td class="font-mono text-xs text-base-content/70">{{ cat.slug }}</td>
              <td class="text-xs text-base-content/70">{{ cat.expand?.parent?.name || '-' }}</td>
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
          <label class="label py-1"><span class="label-text text-xs font-bold">Parent Category</span></label>
          <select v-model="form.parent" class="select select-bordered select-sm rounded-xl text-xs">
            <option value="">None</option>
            <option v-for="c in categories.filter((x) => x.id !== editing?.id)" :key="c.id" :value="c.id">
              {{ c.name }}
            </option>
          </select>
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

const toast = useToastStore()
const loading = ref(true)
const error = ref('')
const categories = ref([])

const isModalOpen = ref(false)
const editing = ref(null)
const saving = ref(false)
const slugEdited = ref(false)
const form = ref({ name: '', slug: '', parent: '' })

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

function openModal(cat = null) {
  editing.value = cat
  slugEdited.value = !!cat
  form.value = {
    name: cat?.name || '',
    slug: cat?.slug || '',
    parent: cat?.parent || '',
  }
  isModalOpen.value = true
}

async function saveCategory() {
  saving.value = true
  try {
    const payload = {
      name: form.value.name,
      slug: form.value.slug,
      parent: form.value.parent || null,
    }
    if (editing.value) {
      await updateAdminCategory(editing.value.id, payload)
      toast.success('Category updated')
    } else {
      await createAdminCategory(payload)
      toast.success('Category created')
    }
    isModalOpen.value = false
    await loadCategories()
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
    await loadCategories()
  } catch (err) {
    toast.error(err?.message || 'Failed to delete category')
  }
}

onMounted(loadCategories)
</script>
