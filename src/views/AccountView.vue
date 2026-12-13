<template>
  <AccountLayout
    :title="`Welcome back, ${authStore.user?.name || authStore.user?.username || 'Customer'}!`"
    :breadcrumbs="[{ label: 'Home', to: '/' }, { label: 'My Account' }]"
  >
    <!-- Error / Missing Info Callouts -->
    <div v-if="loadError" class="alert alert-error text-xs rounded-2xl font-bold flex justify-between items-center">
      <span>{{ loadError }}</span>
      <button type="button" @click="loadData" class="btn btn-xs btn-ghost underline">Retry</button>
    </div>

    <div
      v-else-if="!loadingOrders && !loadingAddresses && missingAccountInfo"
      class="border border-primary/30 bg-primary/5 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div class="flex items-start gap-3">
        <AlertCircle class="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div class="space-y-0.5">
          <h2 class="text-sm font-extrabold text-base-content">Complete your account info</h2>
          <p class="text-xs text-base-content/70">
            Some of your account details are missing. Add your profile or shipping address for faster checkout.
          </p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <router-link
          v-if="!authStore.user?.name"
          to="/profile"
          class="btn btn-primary btn-xs rounded-xl font-bold"
        >
          Add Profile Info
        </router-link>
        <router-link
          v-if="addresses.length === 0"
          to="/addresses"
          class="btn btn-outline btn-primary btn-xs rounded-xl font-bold"
        >
          + Add Shipping Address
        </router-link>
      </div>
    </div>

    <!-- Account Overview Cards -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <!-- Profile Card -->
      <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs">
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-base-content/50 flex items-center gap-1.5">
              <User class="w-3.5 h-3.5 text-primary" />
              Profile
            </span>
            <router-link to="/profile" class="text-xs font-bold text-primary hover:underline">
              Edit Profile
            </router-link>
          </div>
          <div class="text-xs space-y-0.5">
            <p class="font-bold text-sm text-base-content">
              {{ authStore.user?.name || 'Name not set' }}
            </p>
            <p class="text-base-content/60 truncate">{{ authStore.user?.email }}</p>
          </div>
        </div>
      </div>

      <!-- Default Shipping Address Card -->
      <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs">
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-base-content/50 flex items-center gap-1.5">
              <MapPin class="w-3.5 h-3.5 text-primary" />
              Default Address
            </span>
            <router-link to="/addresses" class="text-xs font-bold text-primary hover:underline">
              Manage
            </router-link>
          </div>
          <div v-if="loadingAddresses" class="skeleton h-10 w-full rounded-xl"></div>
          <div v-else-if="defaultAddress" class="text-xs text-base-content/70 space-y-0.5">
            <p class="font-bold text-sm text-base-content flex items-center gap-1.5">
              <span class="truncate">{{ defaultAddress.name || authStore.user?.name || 'Saved Address' }}</span>
              <span class="badge badge-primary badge-xs font-bold">Default</span>
            </p>
            <p class="truncate">{{ defaultAddress.street }}</p>
            <p class="truncate">{{ formatAddressCityLine(defaultAddress) }}</p>
            <p class="truncate text-base-content/60">{{ defaultAddress.country || DEFAULT_COUNTRY }}</p>
          </div>
          <div v-else class="text-xs text-base-content/60">
            <p>No shipping address saved yet.</p>
            <router-link to="/addresses" class="text-primary font-bold hover:underline inline-block mt-1">
              + Add Shipping Address
            </router-link>
          </div>
        </div>
      </div>

      <!-- Orders Summary Card -->
      <div class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs">
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-base-content/50 flex items-center gap-1.5">
              <Package class="w-3.5 h-3.5 text-primary" />
              Orders
            </span>
            <router-link to="/shop" class="text-xs font-bold text-primary hover:underline">
              Shop Cards
            </router-link>
          </div>
          <div v-if="loadingOrders" class="skeleton h-10 w-full rounded-xl"></div>
          <div v-else class="text-xs text-base-content/70 space-y-0.5">
            <p class="font-black text-xl text-base-content">{{ orders.length }}</p>
            <p v-if="orders.length > 0">
              Latest: {{ formatPrice(orders[0].total_amount) }} •
              <span class="uppercase font-semibold">{{ orders[0].status || 'Pending' }}</span>
            </p>
            <p v-else>No orders placed yet.</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Tabbed Details Section -->
    <div class="space-y-6">
      <div class="flex gap-2 border-b border-stone-200 dark:border-stone-800">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          @click="activeTab = tab.id"
          :class="[
            'pb-3 px-4 font-bold text-sm border-b-2 transition-all flex items-center gap-2',
            activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-base-content/60 hover:text-base-content'
          ]"
        >
          <component :is="tab.icon" class="w-4 h-4" />
          <span>{{ tab.label }}</span>
          <span class="badge badge-sm badge-ghost font-bold">{{ tab.count }}</span>
        </button>
      </div>

      <OrderHistoryList
        v-if="activeTab === 'orders'"
        :orders="orders"
        :loading="loadingOrders"
      />

      <SavedAddressesPanel
        v-if="activeTab === 'addresses'"
        :addresses="addresses"
        :loading="loadingAddresses"
        :setting-default-id="settingDefaultId"
        @delete="handleDeleteAddress"
        @set-default="handleSetDefaultAddress"
      />
    </div>
  </AccountLayout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { AlertCircle, MapPin, Package, User } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import { getUserOrders } from '../services/orderService'
import { useAddresses, isMissingDbError } from '../composables/useAddresses'
import { formatPrice } from '../utils/formatters'
import { DEFAULT_COUNTRY, formatAddressCityLine } from '../utils/address'
import AccountLayout from '../components/account/AccountLayout.vue'
import OrderHistoryList from '../components/account/OrderHistoryList.vue'
import SavedAddressesPanel from '../components/account/SavedAddressesPanel.vue'

const authStore = useAuthStore()
const toastStore = useToastStore()

const activeTab = ref('orders')
const loadingOrders = ref(true)
const loadError = ref('')
const orders = ref([])

const {
  addresses,
  defaultAddress,
  loadingAddresses,
  settingDefaultId,
  loadAddresses,
  setDefaultAddress,
  removeAddress,
} = useAddresses()

const tabs = computed(() => [
  { id: 'orders', label: 'Order History', count: orders.value.length, icon: Package },
  { id: 'addresses', label: 'Saved Addresses', count: addresses.value.length, icon: MapPin },
])

const missingAccountInfo = computed(
  () => !authStore.user?.name || addresses.value.length === 0
)

async function loadData() {
  loadingOrders.value = true
  loadError.value = ''
  try {
    const [ordersResult, addressesResult] = await Promise.allSettled([
      getUserOrders(),
      loadAddresses(),
    ])

    if (ordersResult.status === 'fulfilled') {
      orders.value = ordersResult.value
    } else if (isMissingDbError(ordersResult.reason)) {
      orders.value = []
    } else {
      console.error('Orders load error:', ordersResult.reason)
      loadError.value = 'Could not load your account details. Please try again.'
    }

    if (addressesResult.status === 'rejected' && !isMissingDbError(addressesResult.reason)) {
      console.error('Addresses load error:', addressesResult.reason)
      loadError.value = 'Could not load your account details. Please try again.'
    }
  } finally {
    loadingOrders.value = false
  }
}

async function handleSetDefaultAddress(id) {
  try {
    await setDefaultAddress(id)
    toastStore.success('Default shipping address updated.')
  } catch (e) {
    console.error('Error setting default address:', e)
    toastStore.error('Could not update default address.')
  }
}

async function handleDeleteAddress(id) {
  try {
    await removeAddress(id)
    toastStore.success('Address deleted.')
  } catch (e) {
    console.error('Error deleting address:', e)
    toastStore.error('Could not delete address.')
  }
}

onMounted(() => {
  loadData()
})
</script>
