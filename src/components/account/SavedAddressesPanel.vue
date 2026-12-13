<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <div>
        <h3 class="font-extrabold text-lg text-base-content">Saved Shipping Addresses</h3>
        <p class="text-xs text-base-content/60">Manage your delivery destinations for quick checkout.</p>
      </div>
      <router-link
        v-if="showAddButton"
        to="/addresses"
        class="btn btn-primary btn-sm rounded-xl font-bold text-xs"
      >
        + Add New Address
      </router-link>
    </div>

    <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div v-for="n in 2" :key="n" class="skeleton h-32 w-full rounded-2xl"></div>
    </div>

    <div v-else-if="addresses.length === 0" class="text-center py-12 bg-base-200/40 rounded-3xl border border-stone-200/80 dark:border-stone-800 p-8 space-y-3">
      <MapPin class="w-10 h-10 text-base-content/30 mx-auto" />
      <h4 class="font-bold text-sm text-base-content">No saved addresses</h4>
      <p class="text-xs text-base-content/60">Save an address for faster checkout on future orders.</p>
      <router-link
        v-if="showAddButton"
        to="/addresses"
        class="btn btn-primary btn-sm rounded-xl font-bold text-xs mt-2"
      >
        + Add New Address
      </router-link>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div
        v-for="addr in addresses"
        :key="addr.id"
        :class="[
          'bg-base-100 border rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4 transition-all',
          addr.is_default
            ? 'border-primary ring-1 ring-primary/30'
            : 'border-stone-200/80 dark:border-stone-800'
        ]"
      >
        <div class="flex justify-between items-start gap-2">
          <div class="space-y-1 text-xs text-base-content/80">
            <div class="flex items-center gap-2 flex-wrap">
              <h4 class="font-bold text-sm text-base-content">{{ addr.name || 'Saved Address' }}</h4>
              <span v-if="addr.is_default" class="badge badge-primary badge-xs font-bold py-2 px-2">
                Default
              </span>
            </div>
            <p>{{ addr.street }}</p>
            <p>{{ formatAddressCityLine(addr) }}</p>
            <p class="text-base-content/60">{{ addr.country || DEFAULT_COUNTRY }}</p>
          </div>
          <button
            type="button"
            @click="$emit('delete', addr.id)"
            class="btn btn-ghost btn-circle btn-xs text-error shrink-0"
            aria-label="Delete address"
          >
            ✕
          </button>
        </div>

        <div class="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-stone-800">
          <span v-if="addr.is_default" class="text-[11px] font-bold text-primary">
            Default shipping address
          </span>
          <button
            v-else
            type="button"
            @click="$emit('set-default', addr.id)"
            :disabled="settingDefaultId === addr.id"
            class="btn btn-ghost btn-xs rounded-lg font-bold text-primary px-2"
          >
            {{ settingDefaultId === addr.id ? 'Updating...' : 'Set as Default' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { MapPin } from 'lucide-vue-next'
import { DEFAULT_COUNTRY, formatAddressCityLine } from '../../utils/address'

defineProps({
  addresses: {
    type: Array,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  settingDefaultId: {
    type: String,
    default: null,
  },
  showAddButton: {
    type: Boolean,
    default: true,
  },
})

defineEmits(['delete', 'set-default'])
</script>
