<template>
  <div class="space-y-6">
    <!-- Error Alert -->
    <div v-if="error" class="alert alert-error text-xs rounded-2xl font-bold flex justify-between items-center">
      <span>{{ error }}</span>
      <button type="button" @click="loadDashboard" class="btn btn-xs btn-ghost underline">Retry</button>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-xs">
        <div class="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-base-content/60">
          <span>Total Revenue</span>
          <DollarSign class="w-4 h-4 text-primary" />
        </div>
        <div v-if="loading" class="skeleton h-8 w-28 mt-3 rounded-lg"></div>
        <div v-else class="mt-2">
          <p class="text-2xl font-black text-base-content">{{ formatPrice(stats.totalRevenue) }}</p>
          <p class="text-xs text-base-content/60 mt-0.5">Excludes cancelled &amp; refunded</p>
        </div>
      </div>

      <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-xs">
        <div class="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-base-content/60">
          <span>Orders</span>
          <ShoppingBag class="w-4 h-4 text-primary" />
        </div>
        <div v-if="loading" class="skeleton h-8 w-24 mt-3 rounded-lg"></div>
        <div v-else class="mt-2">
          <p class="text-2xl font-black text-base-content">{{ stats.totalOrders }}</p>
          <p class="text-xs text-base-content/60 mt-0.5">{{ stats.pendingOrders }} awaiting fulfillment</p>
        </div>
      </div>

      <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-xs">
        <div class="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-base-content/60">
          <span>Catalog</span>
          <Package class="w-4 h-4 text-primary" />
        </div>
        <div v-if="loading" class="skeleton h-8 w-24 mt-3 rounded-lg"></div>
        <div v-else class="mt-2">
          <p class="text-2xl font-black text-base-content">{{ stats.activeProducts }} / {{ stats.totalProducts }}</p>
          <p class="text-xs text-base-content/60 mt-0.5">Active products</p>
        </div>
      </div>

      <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-xs">
        <div class="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-base-content/60">
          <span>Inventory Alerts</span>
          <AlertTriangle class="w-4 h-4 text-warning" />
        </div>
        <div v-if="loading" class="skeleton h-8 w-24 mt-3 rounded-lg"></div>
        <div v-else class="mt-2">
          <p class="text-2xl font-black text-base-content">{{ stats.lowStockVariants }}</p>
          <p class="text-xs text-base-content/60 mt-0.5">Variants with &le; 5 stock • {{ stats.activeCoupons }} active coupons</p>
        </div>
      </div>
    </div>

    <!-- Order Status Breakdown -->
    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-xs">
      <h2 class="text-sm font-extrabold text-base-content mb-3">Orders by Status</h2>
      <div v-if="loading" class="skeleton h-10 w-full rounded-xl"></div>
      <div v-else class="flex flex-wrap gap-2">
        <div
          v-for="(count, status) in stats.statusCounts"
          :key="status"
          class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-base-200/60 border border-stone-200/60 dark:border-stone-800 text-xs"
        >
          <span class="uppercase font-bold text-base-content/70">{{ status }}</span>
          <span class="badge badge-sm badge-neutral font-bold">{{ count }}</span>
        </div>
      </div>
    </div>

    <!-- Recent Orders -->
    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 shadow-xs">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-sm font-extrabold text-base-content">Recent Orders</h2>
        <router-link to="/admin/orders" class="text-xs font-bold text-primary hover:underline">
          View all orders &rarr;
        </router-link>
      </div>

      <div v-if="loading" class="space-y-2">
        <div v-for="i in 3" :key="i" class="skeleton h-12 w-full rounded-xl"></div>
      </div>
      <div v-else-if="recentOrders.length === 0" class="text-xs text-base-content/60 py-6 text-center">
        No orders have been placed yet.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="table table-sm">
          <thead>
            <tr class="text-xs text-base-content/60">
              <th>Order ID</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Status</th>
              <th class="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in recentOrders" :key="order.id" class="hover">
              <td class="font-mono text-xs font-bold">{{ order.id }}</td>
              <td class="text-xs">
                {{ order.expand?.user?.name || order.expand?.user?.email || order.user || 'Guest' }}
              </td>
              <td class="text-xs text-base-content/70">{{ formatDate(order.created) }}</td>
              <td>
                <span class="badge badge-xs font-bold uppercase" :class="statusBadgeClass(order.status)">
                  {{ order.status }}
                </span>
              </td>
              <td class="text-right font-bold text-xs">
                {{ formatPrice(order.total ?? order.total_amount) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { DollarSign, ShoppingBag, Package, AlertTriangle } from 'lucide-vue-next'
import { getAdminStats, getAdminOrders } from '../../services/adminService'
import { formatPrice, formatDate } from '../../utils/formatters'

const loading = ref(true)
const error = ref('')
const stats = ref({
  totalRevenue: 0,
  totalOrders: 0,
  pendingOrders: 0,
  totalProducts: 0,
  activeProducts: 0,
  lowStockVariants: 0,
  activeCoupons: 0,
  statusCounts: {},
})
const recentOrders = ref([])

function statusBadgeClass(status) {
  switch (status) {
    case 'paid':
    case 'delivered':
      return 'badge-success'
    case 'processing':
    case 'shipped':
      return 'badge-info'
    case 'cancelled':
    case 'refunded':
      return 'badge-error'
    default:
      return 'badge-warning'
  }
}

async function loadDashboard() {
  loading.value = true
  error.value = ''
  try {
    const [statsRes, ordersRes] = await Promise.all([
      getAdminStats(),
      getAdminOrders({ page: 1, perPage: 6 }),
    ])
    stats.value = statsRes || stats.value
    recentOrders.value = ordersRes?.items || []
  } catch (err) {
    error.value = err?.message || 'Failed to load store dashboard.'
  } finally {
    loading.value = false
  }
}

onMounted(loadDashboard)
</script>
