<template>
  <AccountLayout
    title="Shipping Addresses"
    subtitle="Manage your saved shipping addresses and choose a default address for checkout."
    :breadcrumbs="[
      { label: 'Home', to: '/' },
      { label: 'My Account', to: '/account' },
      { label: 'Shipping Addresses' }
    ]"
  >
    <div v-if="loadError" class="alert alert-error text-xs rounded-2xl font-bold flex justify-between items-center">
      <span>{{ loadError }}</span>
      <button type="button" @click="fetchAddresses" class="btn btn-xs btn-ghost underline">Retry</button>
    </div>

    <div class="space-y-8">
      <AddressForm
        :saving="savingAddress"
        :default-name="authStore.user?.name || ''"
        @submit="handleSaveAddress"
      />

      <SavedAddressesPanel
        :addresses="addresses"
        :loading="loadingAddresses"
        :setting-default-id="settingDefaultId"
        :show-add-button="false"
        @delete="handleDeleteAddress"
        @set-default="handleSetDefaultAddress"
      />
    </div>
  </AccountLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import { useAddresses, isMissingDbError } from '../composables/useAddresses'
import AccountLayout from '../components/account/AccountLayout.vue'
import SavedAddressesPanel from '../components/account/SavedAddressesPanel.vue'
import AddressForm from '../components/account/AddressForm.vue'

const authStore = useAuthStore()
const toastStore = useToastStore()

const loadError = ref('')

const {
  addresses,
  loadingAddresses,
  savingAddress,
  settingDefaultId,
  loadAddresses,
  addAddress,
  setDefaultAddress,
  removeAddress,
} = useAddresses()

async function fetchAddresses() {
  loadError.value = ''
  try {
    await loadAddresses()
  } catch (err) {
    if (isMissingDbError(err)) {
      addresses.value = []
      return
    }
    console.error('Error loading addresses:', err)
    loadError.value = 'Could not load your shipping addresses. Please try again.'
  }
}

async function handleSaveAddress(addressData) {
  try {
    await addAddress(addressData)
    toastStore.success('Address saved!')
  } catch (err) {
    console.error('Error saving address:', err)
    toastStore.error('Could not save address.')
  }
}

async function handleSetDefaultAddress(id) {
  try {
    await setDefaultAddress(id)
    toastStore.success('Default shipping address updated.')
  } catch (err) {
    console.error('Error updating default address:', err)
    toastStore.error('Could not update default address.')
  }
}

async function handleDeleteAddress(id) {
  try {
    await removeAddress(id)
    toastStore.success('Address deleted.')
  } catch (err) {
    console.error('Error deleting address:', err)
    toastStore.error('Could not delete address.')
  }
}

onMounted(fetchAddresses)
</script>
