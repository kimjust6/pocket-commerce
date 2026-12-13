<template>
  <div class="container mx-auto px-4 md:px-8 max-w-7xl py-6 md:py-10">
    <!-- Top Admin Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-stone-200/80 dark:border-stone-800">
      <div class="flex items-center gap-3">
        <div class="p-2.5 rounded-2xl bg-primary/10 text-primary">
          <Shield class="w-6 h-6" />
        </div>
        <div>
          <h1 class="text-2xl md:text-3xl font-serif font-bold tracking-tight text-base-content">
            Admin Portal
          </h1>
          <p class="text-xs text-base-content/60">
            Manage store catalog, orders, promotions, and customers.
          </p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <router-link to="/shop" class="btn btn-ghost btn-sm rounded-xl text-xs font-bold gap-1.5">
          <Store class="w-4 h-4" />
          View Storefront
        </router-link>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Sidebar Navigation -->
      <aside class="lg:col-span-3">
        <nav
          aria-label="Admin navigation"
          class="bg-base-100 border border-stone-200/80 dark:border-stone-800 rounded-2xl p-2 flex lg:flex-col gap-1 overflow-x-auto"
        >
          <router-link
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            :exact="item.exact"
            class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors"
            :class="isActiveRoute(item) ? 'bg-primary text-primary-content shadow-xs' : 'text-base-content/70 hover:bg-base-200/70 hover:text-base-content'"
          >
            <component :is="item.icon" class="w-4 h-4 shrink-0" />
            <span>{{ item.label }}</span>
          </router-link>
        </nav>
      </aside>

      <!-- Main Admin Content -->
      <section class="lg:col-span-9 min-w-0">
        <router-view />
      </section>
    </div>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'
import {
  Shield,
  Store,
  LayoutDashboard,
  Package,
  ShoppingBag,
  FolderTree,
  TicketPercent,
  Users,
} from 'lucide-vue-next'

const route = useRoute()

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
  { to: '/admin/customers', label: 'Customers', icon: Users },
]

function isActiveRoute(item) {
  if (item.exact) {
    return route.path === item.to
  }
  return route.path.startsWith(item.to)
}
</script>
