<template>
  <div class="space-y-5">
    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 flex items-center justify-between gap-3">
      <div>
        <h2 class="text-sm font-extrabold text-base-content">Promo Coupons</h2>
        <p class="text-xs text-base-content/60">Create and manage discount codes for checkout.</p>
      </div>
      <button type="button" @click="openModal()" class="btn btn-primary btn-sm rounded-xl text-xs font-bold gap-1.5">
        <Plus class="w-4 h-4" />
        New Coupon
      </button>
    </div>

    <div v-if="error" class="alert alert-error text-xs rounded-2xl font-bold">
      <span>{{ error }}</span>
    </div>

    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
      <div v-if="loading" class="space-y-2">
        <div v-for="i in 4" :key="i" class="skeleton h-12 w-full rounded-xl"></div>
      </div>
      <div v-else-if="coupons.length === 0" class="text-center py-8 text-xs text-base-content/60">
        No coupons configured yet.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="table table-sm">
          <thead>
            <tr class="text-xs text-base-content/60">
              <th>Code</th>
              <th>Discount</th>
              <th>Min Order</th>
              <th>Usage</th>
              <th>Expires</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in coupons" :key="c.id" class="hover">
              <td class="font-mono font-bold text-xs">{{ c.code }}</td>
              <td class="text-xs font-bold">
                {{ c.type === 'percent' ? `${c.value}%` : formatPrice(c.value) }}
              </td>
              <td class="text-xs">{{ c.min_order ? formatPrice(c.min_order) : '-' }}</td>
              <td class="text-xs">{{ c.used_count || 0 }} / {{ c.max_uses || '∞' }}</td>
              <td class="text-xs text-base-content/70">{{ c.expires_at ? formatDate(c.expires_at) : 'Never' }}</td>
              <td>
                <button
                  type="button"
                  @click="toggleActive(c)"
                  class="badge badge-xs font-bold cursor-pointer"
                  :class="c.is_active ? 'badge-success' : 'badge-ghost'"
                >
                  {{ c.is_active ? 'Active' : 'Inactive' }}
                </button>
              </td>
              <td class="text-right">
                <button type="button" @click="openModal(c)" class="btn btn-ghost btn-xs rounded-lg" aria-label="Edit coupon">
                  <Pencil class="w-3.5 h-3.5" />
                </button>
                <button type="button" @click="confirmDelete(c)" class="btn btn-ghost btn-xs rounded-lg text-error" aria-label="Delete coupon">
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <Modal :is-open="isModalOpen" :title="editing ? 'Edit Coupon' : 'New Coupon'" max-width="md" @close="isModalOpen = false">
      <form id="coupon-form" @submit.prevent="saveCoupon" class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Code</span></label>
            <input v-model="form.code" type="text" required placeholder="WELCOME10" class="input input-bordered input-sm rounded-xl text-xs font-mono uppercase" />
          </div>
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Type</span></label>
            <select v-model="form.type" class="select select-bordered select-sm rounded-xl text-xs">
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed ($)</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Value</span></label>
            <input v-model.number="form.value" type="number" step="0.01" min="0" required class="input input-bordered input-sm rounded-xl text-xs" />
          </div>
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Min Order ($)</span></label>
            <input v-model.number="form.min_order" type="number" step="0.01" min="0" class="input input-bordered input-sm rounded-xl text-xs" />
          </div>
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Max Uses</span></label>
            <input v-model.number="form.max_uses" type="number" min="0" class="input input-bordered input-sm rounded-xl text-xs" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <div class="form-control">
            <label class="label py-1"><span class="label-text text-xs font-bold">Expires At</span></label>
            <input v-model="form.expires_at" type="date" class="input input-bordered input-sm rounded-xl text-xs" />
          </div>
          <label class="label cursor-pointer justify-start gap-2 pt-5">
            <input v-model="form.is_active" type="checkbox" class="checkbox checkbox-primary checkbox-sm" />
            <span class="label-text text-xs font-bold">Active</span>
          </label>
        </div>
      </form>
      <template #actions>
        <button type="button" class="btn btn-ghost btn-sm rounded-xl text-xs" @click="isModalOpen = false">Cancel</button>
        <button type="submit" form="coupon-form" class="btn btn-primary btn-sm rounded-xl text-xs font-bold" :disabled="saving">
          {{ saving ? 'Saving...' : 'Save Coupon' }}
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
  getAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  deleteAdminCoupon,
} from '../../services/adminService'
import { useToastStore } from '../../stores/toast'
import { formatPrice, formatDate } from '../../utils/formatters'

const toast = useToastStore()
const loading = ref(true)
const error = ref('')
const coupons = ref([])

const isModalOpen = ref(false)
const editing = ref(null)
const saving = ref(false)
const form = ref({
  code: '',
  type: 'percent',
  value: 10,
  min_order: 0,
  max_uses: 0,
  expires_at: '',
  is_active: true,
})

async function loadCoupons() {
  loading.value = true
  error.value = ''
  try {
    coupons.value = await getAdminCoupons()
  } catch (err) {
    error.value = err?.message || 'Failed to load coupons.'
  } finally {
    loading.value = false
  }
}

function openModal(coupon = null) {
  editing.value = coupon
  form.value = {
    code: coupon?.code || '',
    type: coupon?.type || 'percent',
    value: Number(coupon?.value ?? 10),
    min_order: Number(coupon?.min_order ?? 0),
    max_uses: Number(coupon?.max_uses ?? 0),
    expires_at: coupon?.expires_at ? String(coupon.expires_at).slice(0, 10) : '',
    is_active: coupon ? Boolean(coupon.is_active) : true,
  }
  isModalOpen.value = true
}

async function saveCoupon() {
  saving.value = true
  try {
    const payload = {
      code: String(form.value.code || '').trim().toUpperCase(),
      type: form.value.type,
      value: Number(form.value.value),
      min_order: Number(form.value.min_order || 0),
      max_uses: Number(form.value.max_uses || 0),
      expires_at: form.value.expires_at ? new Date(form.value.expires_at).toISOString() : null,
      is_active: Boolean(form.value.is_active),
    }
    if (editing.value) {
      await updateAdminCoupon(editing.value.id, payload)
      toast.success('Coupon updated')
    } else {
      await createAdminCoupon(payload)
      toast.success('Coupon created')
    }
    isModalOpen.value = false
    await loadCoupons()
  } catch (err) {
    toast.error(err?.message || 'Failed to save coupon')
  } finally {
    saving.value = false
  }
}

async function toggleActive(coupon) {
  try {
    await updateAdminCoupon(coupon.id, { is_active: !coupon.is_active })
    coupon.is_active = !coupon.is_active
    toast.success(`Coupon ${coupon.is_active ? 'activated' : 'deactivated'}`)
  } catch (err) {
    toast.error(err?.message || 'Failed to update coupon')
  }
}

async function confirmDelete(coupon) {
  if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return
  try {
    await deleteAdminCoupon(coupon.id)
    toast.success('Coupon deleted')
    await loadCoupons()
  } catch (err) {
    toast.error(err?.message || 'Failed to delete coupon')
  }
}

onMounted(loadCoupons)
</script>
