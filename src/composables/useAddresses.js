import { ref, computed } from 'vue'
import { getUserAddresses, createAddress, updateAddress, deleteAddress } from '../services/addressService'

export function isMissingDbError(err) {
  return err?.status === 404 || err?.status === 400
}

export function useAddresses() {
  const addresses = ref([])
  const loadingAddresses = ref(false)
  const savingAddress = ref(false)
  const settingDefaultId = ref(null)

  const defaultAddress = computed(
    () => addresses.value.find((a) => a.is_default) || addresses.value[0] || null
  )

  async function loadAddresses() {
    loadingAddresses.value = true
    try {
      addresses.value = await getUserAddresses()
      return addresses.value
    } finally {
      loadingAddresses.value = false
    }
  }

  async function addAddress(addressData) {
    savingAddress.value = true
    try {
      const shouldBeDefault = Boolean(addressData.is_default) || addresses.value.length === 0
      if (shouldBeDefault) {
        const previousDefaults = addresses.value.filter((a) => a.is_default)
        await Promise.all(previousDefaults.map((a) => updateAddress(a.id, { is_default: false })))
      }
      const created = await createAddress({
        ...addressData,
        is_default: shouldBeDefault,
      })
      addresses.value = await getUserAddresses()
      return created
    } finally {
      savingAddress.value = false
    }
  }

  async function setDefaultAddress(id) {
    settingDefaultId.value = id
    try {
      const previousDefaults = addresses.value.filter((a) => a.id !== id && a.is_default)
      await Promise.all(previousDefaults.map((a) => updateAddress(a.id, { is_default: false })))
      await updateAddress(id, { is_default: true })
      addresses.value = addresses.value.map((a) => ({
        ...a,
        is_default: a.id === id,
      }))
    } finally {
      settingDefaultId.value = null
    }
  }

  async function removeAddress(id) {
    await deleteAddress(id)
    addresses.value = addresses.value.filter((a) => a.id !== id)
  }

  return {
    addresses,
    defaultAddress,
    loadingAddresses,
    savingAddress,
    settingDefaultId,
    loadAddresses,
    addAddress,
    setDefaultAddress,
    removeAddress,
  }
}
