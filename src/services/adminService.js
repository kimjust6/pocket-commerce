import { pb } from './pbClient'

function assertAdmin() {
  if (!pb.authStore.isValid || pb.authStore.model?.role !== 'admin') {
    throw new Error('Admin access required')
  }
}

// --- Dashboard Stats ---

export async function getAdminStats() {
  assertAdmin()
  return await pb.send('/api/admin/stats', { method: 'GET' })
}

// --- Products & Variants ---

export async function getAdminProducts(options = {}) {
  assertAdmin()
  const {
    page = 1,
    perPage = 25,
    search = '',
    status = '',
    categoryId = '',
  } = options

  const parts = []
  if (status && status !== 'all') {
    parts.push(pb.filter('status = {:status}', { status }))
  }
  if (categoryId) {
    parts.push(pb.filter('category = {:categoryId}', { categoryId }))
  }
  if (search && search.trim()) {
    const q = search.trim()
    parts.push(pb.filter('(name ~ {:q} || slug ~ {:q} || description ~ {:q})', { q }))
  }

  const listResult = await pb.collection('products').getList(page, perPage, {
    filter: parts.join(' && '),
    sort: '-created',
    expand: 'category',
  })

  if (listResult.items.length > 0) {
    const prodIds = listResult.items.map((p) => p.id)
    const variantFilter = prodIds.map((_, idx) => `product = {:p${idx}}`).join(' || ')
    const variantParams = Object.fromEntries(prodIds.map((id, idx) => [`p${idx}`, id]))
    try {
      const allVariants = await pb.collection('product_variants').getFullList({
        filter: pb.filter(variantFilter, variantParams),
      })
      const byProduct = {}
      for (const v of allVariants) {
        if (!byProduct[v.product]) byProduct[v.product] = []
        byProduct[v.product].push(v)
      }
      listResult.items = listResult.items.map((p) => ({
        ...p,
        variants: byProduct[p.id] || [],
      }))
    } catch {
      listResult.items = listResult.items.map((p) => ({ ...p, variants: [] }))
    }
  }

  return listResult
}

export async function createAdminProduct(payload) {
  assertAdmin()
  return await pb.collection('products').create(payload)
}

export async function updateAdminProduct(id, payload) {
  assertAdmin()
  return await pb.collection('products').update(id, payload)
}

export async function deleteAdminProduct(id) {
  assertAdmin()
  return await pb.collection('products').delete(id)
}

export async function getAdminVariants(productId) {
  assertAdmin()
  return await pb.collection('product_variants').getFullList({
    filter: pb.filter('product = {:productId}', { productId }),
    sort: 'price',
  })
}

export async function createAdminVariant(payload) {
  assertAdmin()
  return await pb.collection('product_variants').create(payload)
}

export async function updateAdminVariant(id, payload) {
  assertAdmin()
  return await pb.collection('product_variants').update(id, payload)
}

export async function deleteAdminVariant(id) {
  assertAdmin()
  return await pb.collection('product_variants').delete(id)
}

// --- Orders & Shipments ---

export async function getAdminOrders(options = {}) {
  assertAdmin()
  const { page = 1, perPage = 25, status = '', search = '' } = options

  const parts = []
  if (status && status !== 'all') {
    parts.push(pb.filter('status = {:status}', { status }))
  }
  if (search && search.trim()) {
    const q = search.trim()
    parts.push(pb.filter('(id ~ {:q} || notes ~ {:q} || user.email ~ {:q} || user.name ~ {:q})', { q }))
  }

  return await pb.collection('orders').getList(page, perPage, {
    filter: parts.join(' && '),
    sort: '-created',
    expand: 'user,coupon',
  })
}

export async function getAdminOrderDetails(orderId) {
  assertAdmin()
  const order = await pb.collection('orders').getOne(orderId, {
    expand: 'user,coupon',
  })

  const [items, shipments, payments] = await Promise.all([
    pb.collection('order_items').getFullList({
      filter: pb.filter('order = {:orderId}', { orderId }),
      expand: 'variant',
    }).catch(() => []),
    pb.collection('shipments').getFullList({
      filter: pb.filter('order = {:orderId}', { orderId }),
    }).catch(() => []),
    pb.collection('payments').getFullList({
      filter: pb.filter('order = {:orderId}', { orderId }),
    }).catch(() => []),
  ])

  return {
    order,
    items,
    shipment: shipments[0] || null,
    payments,
  }
}

export async function updateAdminOrderStatus(orderId, status, notes = undefined) {
  assertAdmin()
  const body = { status }
  if (typeof notes === 'string') {
    body.notes = notes
  }
  return await pb.send(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body,
  })
}

export async function upsertAdminShipment(orderId, shipmentId, payload) {
  assertAdmin()
  const data = {
    order: orderId,
    carrier: payload.carrier || '',
    tracking_number: payload.tracking_number || '',
    status: payload.status || 'preparing',
    shipped_at: payload.shipped_at || null,
    delivered_at: payload.delivered_at || null,
  }
  if (shipmentId) {
    return await pb.collection('shipments').update(shipmentId, data)
  }
  return await pb.collection('shipments').create(data)
}

// --- Categories ---

export async function getAdminCategories() {
  assertAdmin()
  return await pb.collection('categories').getFullList({
    sort: 'sort_order,name',
    expand: 'parent',
  })
}

export async function createAdminCategory(payload) {
  assertAdmin()
  return await pb.collection('categories').create(payload)
}

export async function updateAdminCategory(id, payload) {
  assertAdmin()
  return await pb.collection('categories').update(id, payload)
}

export async function deleteAdminCategory(id) {
  assertAdmin()
  return await pb.collection('categories').delete(id)
}

// --- Coupons ---

export async function getAdminCoupons() {
  assertAdmin()
  return await pb.collection('coupons').getFullList({
    sort: '-created',
  })
}

export async function createAdminCoupon(payload) {
  assertAdmin()
  return await pb.collection('coupons').create(payload)
}

export async function updateAdminCoupon(id, payload) {
  assertAdmin()
  return await pb.collection('coupons').update(id, payload)
}

export async function deleteAdminCoupon(id) {
  assertAdmin()
  return await pb.collection('coupons').delete(id)
}

// --- Customers ---

export async function getAdminCustomers(options = {}) {
  assertAdmin()
  const { page = 1, perPage = 25, search = '' } = options

  const parts = []
  if (search && search.trim()) {
    const q = search.trim()
    parts.push(pb.filter('(email ~ {:q} || name ~ {:q} || username ~ {:q})', { q }))
  }

  return await pb.collection('users').getList(page, perPage, {
    filter: parts.join(' && '),
    sort: '-created',
  })
}

export async function updateAdminCustomerRole(userId, role) {
  assertAdmin()
  return await pb.collection('users').update(userId, { role })
}
