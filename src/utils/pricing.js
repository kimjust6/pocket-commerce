import pricingConfig from '../../pb_hooks/lib/pricing.config.json'

export const SHIPPING_CONFIG = pricingConfig.shipping

export const COUPONS = Object.fromEntries(
  Object.entries(pricingConfig.coupons).map(([code, cfg]) => [
    code,
    {
      code: cfg.code || code,
      type: cfg.type,
      discount: cfg.type === 'percent' ? Number(cfg.value || 0) : 0,
      freeShipping: Boolean(cfg.freeShipping || cfg.type === 'free_shipping'),
      message: cfg.message || '',
    },
  ])
)

export function validateCoupon(code) {
  const cleanCode = (code || '').trim().toUpperCase()
  const coupon = COUPONS[cleanCode]
  if (!coupon) {
    return { success: false, coupon: null, message: 'Invalid promo code.' }
  }
  return {
    success: true,
    coupon: {
      code: coupon.code,
      discount: coupon.discount,
      freeShipping: coupon.freeShipping,
    },
    message: coupon.message,
  }
}

export function calculateSubtotal(items) {
  return (items || []).reduce((sum, item) => sum + item.price * (item.quantity || 1), 0)
}

export function calculateDiscount(subtotal, coupon) {
  if (!coupon || !coupon.discount) return 0
  return (subtotal * coupon.discount) / 100
}

export function calculateShipping(subtotal, coupon) {
  if (subtotal === 0) return 0
  if (coupon?.freeShipping) return 0
  return subtotal >= SHIPPING_CONFIG.freeThreshold ? 0 : SHIPPING_CONFIG.standardRate
}

export function calculateTax(subtotal, discountAmount) {
  const taxableAmount = Math.max(0, subtotal - discountAmount)
  return taxableAmount * SHIPPING_CONFIG.taxRate
}

export function calculateTotal(subtotal, discountAmount, shippingAmount, taxAmount) {
  if (subtotal === 0) return 0
  return Math.max(0, subtotal - discountAmount + shippingAmount + taxAmount)
}
