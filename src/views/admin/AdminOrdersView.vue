<template>
  <div class="space-y-5">
    <!-- Filter Bar -->
    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2 flex-1">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search order ID, customer..."
          class="input input-bordered input-sm rounded-xl w-full sm:w-64 text-xs"
          @input="debouncedLoad"
        />
        <select
          v-model="statusFilter"
          class="select select-bordered select-sm rounded-xl text-xs"
          @change="loadOrders(1)"
        >
          <option value="all">All Statuses</option>
          <option v-for="s in ORDER_STATUSES" :key="s" :value="s">{{ s }}</option>
        </select>
      </div>
      <button type="button" @click="loadOrders(page)" class="btn btn-ghost btn-sm rounded-xl text-xs font-bold">
        Refresh
      </button>
    </div>

    <div v-if="error" class="alert alert-error text-xs rounded-2xl font-bold">
      <span>{{ error }}</span>
    </div>

    <!-- Orders Table -->
    <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
      <div v-if="loading" class="space-y-2">
        <div v-for="i in 5" :key="i" class="skeleton h-12 w-full rounded-xl"></div>
      </div>
      <div v-else-if="orders.length === 0" class="text-center py-10 text-xs text-base-content/60">
        No orders found.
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
              <th class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in orders" :key="order.id" class="hover">
              <td class="font-mono text-xs font-bold">{{ order.id }}</td>
              <td class="text-xs">
                <p class="font-bold">{{ order.expand?.user?.name || 'Customer' }}</p>
                <p class="text-[11px] text-base-content/60">{{ order.expand?.user?.email || order.user }}</p>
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
              <td class="text-right">
                <button
                  type="button"
                  @click="openOrderModal(order.id)"
                  class="btn btn-ghost btn-xs rounded-lg text-primary font-bold"
                >
                  Manage
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="flex items-center justify-between pt-4 mt-4 border-t border-stone-100 dark:border-stone-800 text-xs">
        <span class="text-base-content/60">Page {{ page }} of {{ totalPages }}</span>
        <div class="join">
          <button type="button" class="join-item btn btn-xs" :disabled="page <= 1" @click="loadOrders(page - 1)">Prev</button>
          <button type="button" class="join-item btn btn-xs" :disabled="page >= totalPages" @click="loadOrders(page + 1)">Next</button>
        </div>
      </div>
    </div>

    <!-- Order Details & Fulfillment Modal -->
    <Modal :is-open="isDetailOpen" :title="`Order ${selectedOrder?.id || ''}`" max-width="xl" @close="isDetailOpen = false">
      <div v-if="loadingDetail" class="skeleton h-48 w-full rounded-xl"></div>
      <div v-else-if="selectedOrder" class="space-y-5 text-xs">
        <!-- Customer & Shipping -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="p-3.5 rounded-xl bg-base-200/50 border border-stone-200/60 dark:border-stone-800 space-y-1">
            <p class="font-extrabold uppercase tracking-wider text-[11px] text-base-content/60">Customer</p>
            <p class="font-bold text-sm">{{ selectedOrder.expand?.user?.name || 'Customer' }}</p>
            <p class="text-base-content/70">{{ selectedOrder.expand?.user?.email || selectedOrder.user }}</p>
            <p class="text-base-content/60">Placed {{ formatDate(selectedOrder.created) }}</p>
          </div>
          <div class="p-3.5 rounded-xl bg-base-200/50 border border-stone-200/60 dark:border-stone-800 space-y-1">
            <p class="font-extrabold uppercase tracking-wider text-[11px] text-base-content/60">Shipping Address</p>
            <template v-if="selectedOrder.shipping_address">
              <p class="font-bold">{{ selectedOrder.shipping_address.street }}</p>
              <p>{{ selectedOrder.shipping_address.city }}, {{ selectedOrder.shipping_address.state }} {{ selectedOrder.shipping_address.zip }}</p>
              <p class="text-base-content/60">{{ selectedOrder.shipping_address.country }}</p>
            </template>
            <p v-else class="text-base-content/60">No shipping address recorded.</p>
          </div>
        </div>

        <!-- Line Items -->
        <div>
          <p class="font-extrabold uppercase tracking-wider text-[11px] text-base-content/60 mb-2">Items</p>
          <div class="border border-stone-200/80 dark:border-stone-800 rounded-xl overflow-hidden">
            <table class="table table-xs">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th class="text-right">Unit</th>
                  <th class="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in orderItems" :key="item.id">
                  <td>
                    <span class="font-bold">{{ item.product_name || 'Greeting Card' }}</span>
                    <span v-if="item.variant_label" class="text-base-content/60 ml-1">({{ item.variant_label }})</span>
                  </td>
                  <td>{{ item.quantity }}</td>
                  <td class="text-right">{{ formatPrice(item.unit_price ?? item.price) }}</td>
                  <td class="text-right font-bold">{{ formatPrice(item.total_price ?? (item.price * item.quantity)) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Status & Shipment Controls -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-stone-200/80 dark:border-stone-800">
          <form @submit.prevent="saveOrderStatus" class="space-y-3">
            <p class="font-extrabold uppercase tracking-wider text-[11px] text-base-content/60">Order Status</p>
            <select v-model="statusForm.status" class="select select-bordered select-sm rounded-xl w-full text-xs">
              <option v-for="s in ORDER_STATUSES" :key="s" :value="s">{{ s }}</option>
            </select>
            <textarea
              v-model="statusForm.notes"
              rows="2"
              placeholder="Internal order notes..."
              class="textarea textarea-bordered rounded-xl w-full text-xs"
            ></textarea>
            <button type="submit" class="btn btn-primary btn-xs rounded-xl font-bold" :disabled="savingStatus">
              {{ savingStatus ? 'Updating...' : 'Update Status' }}
            </button>
          </form>

          <form @submit.prevent="saveShipment" class="space-y-3">
            <p class="font-extrabold uppercase tracking-wider text-[11px] text-base-content/60">Shipment Tracking</p>
            <input
              v-model="shipmentForm.carrier"
              type="text"
              placeholder="Carrier (e.g. USPS, UPS)"
              class="input input-bordered input-sm rounded-xl w-full text-xs"
            />
            <input
              v-model="shipmentForm.tracking_number"
              type="text"
              placeholder="Tracking number"
              class="input input-bordered input-sm rounded-xl w-full text-xs font-mono"
            />
            <select v-model="shipmentForm.status" class="select select-bordered select-sm rounded-xl w-full text-xs">
              <option value="preparing">preparing</option>
              <option value="shipped">shipped</option>
              <option value="out_for_delivery">out_for_delivery</option>
              <option value="delivered">delivered</option>
              <option value="failed">failed</option>
            </select>
            <button type="submit" class="btn btn-outline btn-primary btn-xs rounded-xl font-bold" :disabled="savingShipment">
              {{ savingShipment ? 'Saving...' : 'Save Shipment' }}
            </button>
          </form>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import Modal from '../../components/ui/Modal.vue'
import {
  getAdminOrders,
  getAdminOrderDetails,
  updateAdminOrderStatus,
  upsertAdminShipment,
} from '../../services/adminService'
import { useToastStore } from '../../stores/toast'
import { formatPrice, formatDate } from '../../utils/formatters'

const ORDER_STATUSES = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']

const toast = useToastStore()
const loading = ref(true)
const error = ref('')
const orders = ref([])
const page = ref(1)
const totalPages = ref(1)
const searchQuery = ref('')
const statusFilter = ref('all')

// Detail modal
const isDetailOpen = ref(false)
const loadingDetail = ref(false)
const selectedOrder = ref(null)
const orderItems = ref([])
const currentShipment = ref(null)
const savingStatus = ref(false)
const savingShipment = ref(false)

const statusForm = ref({ status: 'pending', notes: '' })
const shipmentForm = ref({ carrier: '', tracking_number: '', status: 'preparing' })

let timer = null
function debouncedLoad() {
  clearTimeout(timer)
  timer = setTimeout(() => loadOrders(1), 250)
}

onUnmounted(() => {
  clearTimeout(timer)
})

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

async function loadOrders(targetPage = 1) {
  loading.value = true
  error.value = ''
  page.value = targetPage
  try {
    const res = await getAdminOrders({
      page: targetPage,
      perPage: 20,
      status: statusFilter.value,
      search: searchQuery.value,
    })
    orders.value = res.items || []
    totalPages.value = res.totalPages || 1
  } catch (err) {
    error.value = err?.message || 'Failed to load orders.'
  } finally {
    loading.value = false
  }
}

async function openOrderModal(orderId) {
  isDetailOpen.value = true
  loadingDetail.value = true
  try {
    const details = await getAdminOrderDetails(orderId)
    selectedOrder.value = details.order
    orderItems.value = details.items || []
    currentShipment.value = details.shipment
    statusForm.value = {
      status: details.order.status || 'pending',
      notes: details.order.notes || '',
    }
    shipmentForm.value = {
      carrier: details.shipment?.carrier || '',
      tracking_number: details.shipment?.tracking_number || '',
      status: details.shipment?.status || 'preparing',
    }
  } catch (err) {
    toast.error(err?.message || 'Failed to load order details')
    isDetailOpen.value = false
  } finally {
    loadingDetail.value = false
  }
}

async function saveOrderStatus() {
  if (!selectedOrder.value) return
  savingStatus.value = true
  try {
    await updateAdminOrderStatus(selectedOrder.value.id, statusForm.value.status, statusForm.value.notes)
    selectedOrder.value.status = statusForm.value.status
    toast.success('Order status updated')
    await loadOrders(page.value)
  } catch (err) {
    toast.error(err?.message || 'Failed to update order status')
  } finally {
    savingStatus.value = false
  }
}

async function saveShipment() {
  if (!selectedOrder.value) return
  savingShipment.value = true
  try {
    const saved = await upsertAdminShipment(selectedOrder.value.id, currentShipment.value?.id, shipmentForm.value)
    currentShipment.value = saved
    toast.success('Shipment tracking saved')
  } catch (err) {
    toast.error(err?.message || 'Failed to save shipment')
  } finally {
    savingShipment.value = false
  }
}

onMounted(() => loadOrders(1))
</script>
