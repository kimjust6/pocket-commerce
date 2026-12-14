<template>
  <div class="space-y-5">
    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-sm font-extrabold text-base-content">Customers &amp; Roles</h2>
        <p class="text-xs text-base-content/60">View registered accounts and manage admin permissions.</p>
      </div>
      <input
        v-model="searchQuery"
        type="search"
        placeholder="Search name or email..."
        class="input input-bordered input-sm rounded-xl w-full sm:w-64 text-xs"
        @input="debouncedLoad"
      />
    </div>

    <div v-if="error" class="alert alert-error text-xs rounded-2xl font-bold">
      <span>{{ error }}</span>
    </div>

    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
      <div v-if="loading" class="space-y-2">
        <div v-for="i in 5" :key="i" class="skeleton h-12 w-full rounded-xl"></div>
      </div>
      <div v-else-if="customers.length === 0" class="text-center py-8 text-xs text-base-content/60">
        No customers found.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="table table-sm">
          <thead>
            <tr class="text-xs text-base-content/60">
              <th>User</th>
              <th>Email</th>
              <th>Joined</th>
              <th>Verified</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in customers" :key="u.id" class="hover">
              <td class="font-bold text-xs">{{ u.name || u.username || 'User' }}</td>
              <td class="text-xs text-base-content/70">{{ u.email }}</td>
              <td class="text-xs text-base-content/70">{{ formatDate(u.created) }}</td>
              <td>
                <span class="badge badge-xs font-bold" :class="u.verified ? 'badge-success' : 'badge-ghost'">
                  {{ u.verified ? 'Verified' : 'Unverified' }}
                </span>
              </td>
              <td>
                <select
                  :value="u.role || 'customer'"
                  :disabled="u.id === authStore.user?.id || updatingId === u.id"
                  class="select select-bordered select-xs rounded-lg text-xs font-bold"
                  @change="changeRole(u, $event.target.value)"
                >
                  <option value="customer">customer</option>
                  <option value="admin">admin</option>
                </select>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="totalPages > 1" class="flex items-center justify-between pt-4 mt-4 border-t border-stone-100 dark:border-stone-800 text-xs">
        <span class="text-base-content/60">Page {{ page }} of {{ totalPages }}</span>
        <div class="join">
          <button type="button" class="join-item btn btn-xs" :disabled="page <= 1" @click="loadCustomers(page - 1)">Prev</button>
          <button type="button" class="join-item btn btn-xs" :disabled="page >= totalPages" @click="loadCustomers(page + 1)">Next</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { getAdminCustomers, updateAdminCustomerRole } from '../../services/adminService'
import { useAuthStore } from '../../stores/auth'
import { useToastStore } from '../../stores/toast'
import { formatDate } from '../../utils/formatters'

const authStore = useAuthStore()
const toast = useToastStore()

const loading = ref(true)
const error = ref('')
const customers = ref([])
const page = ref(1)
const totalPages = ref(1)
const searchQuery = ref('')
const updatingId = ref('')

let timer = null
function debouncedLoad() {
  clearTimeout(timer)
  timer = setTimeout(() => loadCustomers(1), 250)
}

onUnmounted(() => {
  clearTimeout(timer)
})

async function loadCustomers(targetPage = 1) {
  loading.value = true
  error.value = ''
  page.value = targetPage
  try {
    const res = await getAdminCustomers({
      page: targetPage,
      perPage: 25,
      search: searchQuery.value,
    })
    customers.value = res.items || []
    totalPages.value = res.totalPages || 1
  } catch (err) {
    error.value = err?.message || 'Failed to load customers.'
  } finally {
    loading.value = false
  }
}

async function changeRole(user, newRole) {
  if (!window.confirm(`Change role for ${user.email || user.name} to "${newRole}"?`)) {
    await loadCustomers(page.value)
    return
  }
  updatingId.value = user.id
  try {
    await updateAdminCustomerRole(user.id, newRole)
    user.role = newRole
    toast.success('User role updated')
  } catch (err) {
    toast.error(err?.message || 'Failed to update role')
    await loadCustomers(page.value)
  } finally {
    updatingId.value = ''
  }
}

onMounted(() => loadCustomers(1))
</script>
