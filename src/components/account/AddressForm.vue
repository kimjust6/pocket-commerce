<template>
  <div class="bg-base-200/50 border border-stone-200/80 dark:border-stone-800 rounded-3xl p-6 space-y-4">
    <div>
      <h2 class="text-lg font-extrabold text-base-content">Add Shipping Address</h2>
      <p class="text-xs text-base-content/60">Save a new delivery destination to your account.</p>
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="text-xs font-bold text-base-content block mb-1">Full Name</label>
          <input
            v-model="draft.name"
            type="text"
            required
            placeholder="Recipient Name"
            class="input input-sm input-bordered w-full rounded-xl text-xs"
          />
        </div>

        <div>
          <label class="text-xs font-bold text-base-content block mb-1">Country</label>
          <select
            v-model="draft.country"
            required
            class="select select-sm select-bordered w-full rounded-xl text-xs"
          >
            <option v-for="country in COUNTRIES" :key="country" :value="country">
              {{ country }}
            </option>
          </select>
        </div>
      </div>

      <div>
        <label class="text-xs font-bold text-base-content block mb-1">Street Address</label>
        <input
          v-model="draft.street"
          type="text"
          required
          placeholder="123 Example Street"
          class="input input-sm input-bordered w-full rounded-xl text-xs"
        />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label class="text-xs font-bold text-base-content block mb-1">City</label>
          <input
            v-model="draft.city"
            type="text"
            required
            :placeholder="fieldLabels.cityPlaceholder"
            class="input input-sm input-bordered w-full rounded-xl text-xs"
          />
        </div>
        <div>
          <label class="text-xs font-bold text-base-content block mb-1">{{ fieldLabels.regionLabel }}</label>
          <input
            v-model="draft.state"
            type="text"
            :required="fieldLabels.regionRequired"
            :placeholder="fieldLabels.regionPlaceholder"
            class="input input-sm input-bordered w-full rounded-xl text-xs"
          />
        </div>
        <div>
          <label class="text-xs font-bold text-base-content block mb-1">{{ fieldLabels.postalLabel }}</label>
          <input
            v-model="draft.zip"
            type="text"
            required
            :placeholder="fieldLabels.postalPlaceholder"
            class="input input-sm input-bordered w-full rounded-xl text-xs"
          />
        </div>
      </div>

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <label class="cursor-pointer label justify-start gap-2 p-0">
          <input v-model="draft.is_default" type="checkbox" class="checkbox checkbox-xs checkbox-primary" />
          <span class="label-text text-xs text-base-content/80 font-semibold">Set as default shipping address</span>
        </label>

        <button
          type="submit"
          :disabled="saving"
          class="btn btn-primary btn-sm rounded-xl font-bold text-xs"
        >
          {{ saving ? 'Saving...' : 'Save Address' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { COUNTRIES, DEFAULT_COUNTRY, getAddressFieldLabels } from '../../utils/address'

const props = defineProps({
  saving: {
    type: Boolean,
    default: false,
  },
  defaultName: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['submit'])

function emptyDraft() {
  return {
    name: props.defaultName || '',
    country: DEFAULT_COUNTRY,
    street: '',
    city: '',
    state: '',
    zip: '',
    is_default: false,
  }
}

const draft = ref(emptyDraft())
const fieldLabels = computed(() => getAddressFieldLabels(draft.value.country))

function handleSubmit() {
  emit('submit', { ...draft.value })
  draft.value = emptyDraft()
}
</script>
