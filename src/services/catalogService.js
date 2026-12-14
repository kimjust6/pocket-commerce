import { pb, getFileUrl } from './pbClient'

const DEFAULT_PRODUCT_IMAGE = '/missing-image.svg'
const DEFAULT_PRODUCT_PRICE = 4.99

/**
 * Normalize product images from array, JSON string, or single string.
 * Resolves PocketBase file names to full file URLs when a record is provided.
 */
export function normalizeProductImages(rawImages, record = null) {
  let images = []
  if (Array.isArray(rawImages)) {
    images = rawImages
  } else if (typeof rawImages === 'string' && rawImages) {
    try {
      const parsed = JSON.parse(rawImages)
      images = Array.isArray(parsed) ? parsed : [rawImages]
    } catch {
      images = [rawImages]
    }
  }
  const resolved = images
    .map((img) => String(img || '').trim())
    .filter(Boolean)
    .map((img) => (record ? getFileUrl(record, img) : img))
    .filter(Boolean)
  return resolved.length > 0 ? resolved : [DEFAULT_PRODUCT_IMAGE]
}

/**
 * Compute minimum price and its compareAtPrice across product variants.
 */
export function extractVariantPricing(variants = []) {
  let minPrice = null
  let compareAtPrice = null
  for (const v of variants) {
    if (minPrice === null || v.price < minPrice) {
      minPrice = v.price
      compareAtPrice = v.compare_at_price
    }
  }
  return {
    price: minPrice !== null ? minPrice : DEFAULT_PRODUCT_PRICE,
    compareAtPrice: compareAtPrice || 0,
  }
}

/**
 * Normalize a raw PocketBase product record with its variants and optional reviews.
 */
export function normalizeProduct(product, variants = [], reviews = undefined) {
  const images = normalizeProductImages(product.images, product)
  const { price, compareAtPrice } = extractVariantPricing(variants)

  const normalized = {
    ...product,
    images,
    primaryImage: images[0] || DEFAULT_PRODUCT_IMAGE,
    price,
    compareAtPrice,
    variants,
    categoryName: product.expand?.category?.name || 'Greetings',
    categorySlug: product.expand?.category?.slug || 'birthday',
  }

  if (reviews !== undefined) {
    normalized.reviews = reviews
  }

  return normalized
}

export async function getCategories() {
  return await pb.collection('categories').getFullList({
    sort: 'sort_order,name',
  })
}

export async function getProducts(options = {}, requestOptions = {}) {
  const {
    categorySlug = null,
    search = '',
    minPrice = null,
    maxPrice = null,
    sort = '-id',
    page = 1,
    perPage = 30,
  } = options
  const signal = requestOptions?.signal || options?.signal
  const fetchOpts = signal ? { signal } : {}

  const filterParts = ["status = 'active'"]

  if (categorySlug) {
    try {
      const cat = await pb.collection('categories').getFirstListItem(
        pb.filter('slug = {:slug}', { slug: categorySlug }),
        fetchOpts
      )
      if (cat) {
        filterParts.push(pb.filter('category = {:catId}', { catId: cat.id }))
      }
    } catch (err) {
      if (err?.name === 'AbortError' || err?.isAbort) throw err
      // ignore if category not found
    }
  }

  if (search) {
    filterParts.push(pb.filter('(name ~ {:q} || description ~ {:q})', { q: search }))
  }

  const filter = filterParts.join(' && ')

  const result = await pb.collection('products').getList(page, perPage, {
    filter,
    sort,
    expand: 'category',
    ...fetchOpts,
  })

  const productIds = result.items.map((p) => p.id)
  const variantsByProduct = {}
  if (productIds.length > 0) {
    try {
      const variantsFilter = productIds
        .map((id, i) => pb.filter(`product = {:p${i}}`, { [`p${i}`]: id }))
        .join(' || ')
      const variants = await pb.collection('product_variants').getFullList({
        filter: variantsFilter,
        ...fetchOpts,
      })
      variants.forEach((v) => {
        if (!variantsByProduct[v.product]) {
          variantsByProduct[v.product] = []
        }
        variantsByProduct[v.product].push(v)
      })
    } catch (vErr) {
      if (vErr?.name === 'AbortError' || vErr?.isAbort) throw vErr
      console.warn('Variants fetch warning:', vErr)
    }
  }

  const processedItems = result.items.map((p) =>
    normalizeProduct(p, variantsByProduct[p.id] || [])
  )

  const filteredItems = processedItems.filter((p) => {
    if (minPrice !== null && minPrice !== '' && p.price < Number(minPrice)) return false
    if (maxPrice !== null && maxPrice !== '' && p.price > Number(maxPrice)) return false
    return true
  })

  return {
    ...result,
    items: filteredItems,
  }
}

export async function getProduct(slugOrId, requestOptions = {}) {
  const signal = requestOptions?.signal
  const fetchOpts = signal ? { signal } : {}

  try {
    let product
    try {
      product = await pb.collection('products').getFirstListItem(pb.filter('slug = {:slug}', { slug: slugOrId }), {
        expand: 'category',
        ...fetchOpts,
      })
    } catch (err) {
      if (err?.name === 'AbortError' || err?.isAbort) throw err
      product = await pb.collection('products').getOne(slugOrId, {
        expand: 'category',
        ...fetchOpts,
      })
    }

    if (!product) return null

    const variants = await pb.collection('product_variants').getFullList({
      filter: pb.filter('product = {:productId}', { productId: product.id }),
      ...fetchOpts,
    })

    let reviews = []
    try {
      reviews = await pb.collection('reviews').getFullList({
        filter: pb.filter('product = {:productId}', { productId: product.id }),
        expand: 'user',
        sort: '-id',
        ...fetchOpts,
      })
    } catch (err) {
      if (err?.name === 'AbortError' || err?.isAbort) throw err
    }

    return normalizeProduct(product, variants, reviews)
  } catch (err) {
    if (err?.name === 'AbortError' || err?.isAbort) throw err
    console.error('Error getting product details:', err)
    return null
  }
}

export async function createReview(reviewData) {
  return await pb.collection('reviews').create(reviewData)
}
