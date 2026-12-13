<template>
  <div class="py-10 sm:py-12 bg-base-100 min-h-screen">
    <div class="container mx-auto px-4 md:px-8 max-w-6xl space-y-6">
      <Breadcrumbs :items="breadcrumbs" />

      <!-- Shared Account Header & Sub-Navigation -->
      <div class="bg-base-200/50 border border-stone-200/80 dark:border-stone-800 rounded-3xl p-6 sm:p-8 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-center gap-4">
            <div class="avatar">
              <div class="w-14 h-14 sm:w-16 sm:h-16 rounded-full ring-2 ring-primary/30 bg-base-100">
                <img :src="authStore.avatarUrl" :alt="authStore.user?.username || 'User'" @error="handleAvatarError" />
              </div>
            </div>
            <div class="space-y-0.5">
              <div class="flex items-center gap-2 flex-wrap">
                <h1 class="text-xl sm:text-2xl font-black text-base-content tracking-tight">
                  {{ title }}
                </h1>
                <span class="badge badge-ghost badge-sm font-semibold text-[11px]">Member</span>
              </div>
              <p class="text-xs text-base-content/60 font-medium">
                {{ subtitle || authStore.user?.email }}
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="handleLogout"
            class="btn btn-ghost btn-sm rounded-xl text-error font-bold text-xs gap-1.5 self-end sm:self-center"
          >
            <LogOut class="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        <nav aria-label="Account sections" class="flex flex-wrap gap-2 pt-2 border-t border-stone-200/60 dark:border-stone-800">
          <router-link
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            :class="[
              'btn btn-sm rounded-xl font-bold text-xs gap-1.5',
              route.path === item.to
                ? 'btn-primary shadow-xs'
                : 'btn-ghost text-base-content/70 hover:text-base-content'
            ]"
          >
            <component :is="item.icon" class="w-3.5 h-3.5" />
            {{ item.label }}
          </router-link>
        </nav>
      </div>

      <slot />
    </div>
  </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import { LayoutDashboard, LogOut, MapPin, User } from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth'
import { useToastStore } from '../../stores/toast'
import { handleAvatarError } from '../../utils/avatar'
import Breadcrumbs from '../ui/Breadcrumbs.vue'

defineProps({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    default: '',
  },
  breadcrumbs: {
    type: Array,
    required: true,
  },
})

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const navItems = [
  { to: '/account', label: 'Overview', icon: LayoutDashboard },
  { to: '/addresses', label: 'Shipping Addresses', icon: MapPin },
  { to: '/profile', label: 'Profile & Security', icon: User },
]

function handleLogout() {
  authStore.logout()
  toastStore.show('Signed out successfully.')
  router.push('/')
}
</script>
