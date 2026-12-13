import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const adminLib = require('../pb_hooks/lib/admin.js')

function makeRecord(id, fields = {}) {
  return {
    id,
    get(k) {
      return fields[k]
    },
    getString(k) {
      return fields[k] !== undefined && fields[k] !== null ? String(fields[k]) : ''
    },
  }
}

describe('pb_hooks/lib/admin.js', () => {
  it('validates admin auth for admin role and superusers', () => {
    expect(adminLib.isAdminAuth(null)).toBe(false)
    expect(adminLib.isAdminAuth(makeRecord('u1', { role: 'customer' }))).toBe(false)
    expect(adminLib.isAdminAuth(makeRecord('u2', { role: 'admin' }))).toBe(true)
    expect(adminLib.isAdminAuth({ isSuperuser: () => true })).toBe(true)
  })

  it('validates allowed order statuses and user roles', () => {
    expect(adminLib.isValidOrderStatus('paid')).toBe(true)
    expect(adminLib.isValidOrderStatus('shipped')).toBe(true)
    expect(adminLib.isValidOrderStatus('invalid_status')).toBe(false)

    expect(adminLib.isValidUserRole('customer')).toBe(true)
    expect(adminLib.isValidUserRole('admin')).toBe(true)
    expect(adminLib.isValidUserRole('superadmin')).toBe(false)
  })

  it('computes store stats accurately excluding cancelled/refunded from revenue', () => {
    const orders = [
      makeRecord('o1', { status: 'paid', total: 24.5 }),
      makeRecord('o2', { status: 'pending', total_amount: 10.0 }),
      makeRecord('o3', { status: 'cancelled', total: 50.0 }),
      makeRecord('o4', { status: 'delivered', total: 15.25 }),
    ]
    const products = [
      makeRecord('p1', { status: 'active' }),
      makeRecord('p2', { status: 'draft' }),
      makeRecord('p3', { status: 'active' }),
    ]
    const variants = [
      makeRecord('v1', { stock: 2 }),
      makeRecord('v2', { stock: 5 }),
      makeRecord('v3', { stock: 20 }),
    ]
    const coupons = [
      makeRecord('c1', { is_active: true }),
      makeRecord('c2', { is_active: false }),
    ]

    const stats = adminLib.computeStoreStats(orders, products, variants, coupons)

    expect(stats.totalRevenue).toBe(49.75)
    expect(stats.totalOrders).toBe(4)
    expect(stats.pendingOrders).toBe(2)
    expect(stats.totalProducts).toBe(3)
    expect(stats.activeProducts).toBe(2)
    expect(stats.lowStockVariants).toBe(2)
    expect(stats.activeCoupons).toBe(1)
    expect(stats.statusCounts.paid).toBe(1)
    expect(stats.statusCounts.cancelled).toBe(1)
  })
})
