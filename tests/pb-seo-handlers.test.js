import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const seoHandlers = require('../pb_hooks/lib/seoHandlers.js')

function makeRecord(id, fields = {}) {
  return {
    id,
    get: (k) => fields[k],
    getString: (k) => (fields[k] == null ? '' : String(fields[k])),
  }
}

function makeEvent({ path = '/', query = {}, pathParams = {} } = {}) {
  const headers = {}
  return {
    request: {
      url: {
        path,
        query: () => ({ get: (k) => query[k] || '' }),
      },
      pathValue: (k) => pathParams[k] || '',
    },
    response: {
      header: () => ({
        set: (k, v) => {
          headers[k] = v
        },
      }),
    },
    string: (status, body) => ({ status, body, headers }),
    html: (status, body) => ({ status, body, headers }),
  }
}

function makeMockSeo() {
  return {
    DEFAULT_DESCRIPTION: 'Default store description',
    DEFAULT_IMAGE: '/og-image.webp',
    NO_INDEX_TITLES: { '/cart': 'Your Shopping Cart' },
    escapeHtml: (s) => String(s || ''),
    getOrigin: () => 'https://store.example.com',
    buildHomeBodyHtml: vi.fn(() => '<main>Home</main>'),
    buildCatalogBodyHtml: vi.fn(() => '<main>Catalog</main>'),
    buildProductBodyHtml: vi.fn(() => '<main>Product</main>'),
    buildWebsiteSchema: vi.fn(() => ({ '@type': 'WebSite' })),
    buildProductSchema: vi.fn(() => ({ '@type': 'Product' })),
    serializeCategories: vi.fn((cats) => cats.map((c) => ({ id: c.id, slug: c.getString('slug') }))),
    serializeProductCards: vi.fn((prods) => prods.map((p) => ({ id: p.id, slug: p.getString('slug') }))),
    parseProductImages: vi.fn((raw) => (Array.isArray(raw) ? raw : ['/og-image.webp'])),
    getMinVariantPrice: vi.fn(() => 5.5),
    renderSeoHtml: vi.fn((_origin, _hooksDir, opts) => JSON.stringify(opts)),
  }
}

describe('pb_hooks/lib/seoHandlers.js', () => {
  it('renders robots.txt with sitemap URL and disallowed private/admin routes', () => {
    const res = seoHandlers.handleRobotsTxt(makeEvent(), { seo: makeMockSeo() })
    expect(res.status).toBe(200)
    expect(res.headers['Content-Type']).toBe('text/plain; charset=utf-8')
    expect(res.body).toContain('Disallow: /login')
    expect(res.body).toContain('Disallow: /register')
    expect(res.body).toContain('Disallow: /_')
    expect(res.body).toContain('Disallow: /api/')
    expect(res.body).toContain('Sitemap: https://store.example.com/sitemap.xml')
  })

  it('renders sitemap.xml with categories and active products', () => {
    const app = {
      findRecordsByFilter: vi.fn((col) => {
        if (col === 'categories') return [makeRecord('c1', { slug: 'birthday' })]
        if (col === 'products') return [makeRecord('p1', { slug: 'toast-card', updated: '2026-12-01 00:00:00Z' })]
        return []
      }),
    }
    const res = seoHandlers.handleSitemapXml(makeEvent(), { app, seo: makeMockSeo() })
    expect(res.status).toBe(200)
    expect(res.headers['Content-Type']).toBe('application/xml; charset=utf-8')
    expect(res.body).toContain('https://store.example.com/shop?category=birthday')
    expect(res.body).toContain('https://store.example.com/shop/card/toast-card')
  })

  it('handles home route with injected app and sets no-cache headers', () => {
    const app = {
      findRecordsByFilter: vi.fn((col) => {
        if (col === 'categories') return [makeRecord('c1', { slug: 'birthday' })]
        if (col === 'products') return [makeRecord('p1', { slug: 'toast-card' })]
        return []
      }),
    }
    const seo = makeMockSeo()
    const res = seoHandlers.handleHomeRoute(makeEvent(), { app, seo, hooksDir: '/hooks' })
    expect(res.status).toBe(200)
    expect(res.headers['Cache-Control']).toBe('no-cache, private, must-revalidate')
    const rendered = JSON.parse(res.body)
    expect(rendered.initialRouteData.route).toBe('home')
    expect(rendered.initialRouteData.products.items).toHaveLength(1)
  })

  it('handles shop route with category filter', () => {
    const app = {
      findRecordsByFilter: vi.fn(() => [makeRecord('p1', { slug: 'bday-card' })]),
      findFirstRecordByData: vi.fn(() => makeRecord('c1', { name: 'Birthday', slug: 'birthday' })),
    }
    const seo = makeMockSeo()
    const res = seoHandlers.handleShopRoute(makeEvent({ query: { category: 'birthday' } }), {
      app,
      seo,
      hooksDir: '/hooks',
    })
    expect(res.status).toBe(200)
    const rendered = JSON.parse(res.body)
    expect(rendered.title).toBe('Birthday Greeting Cards')
    expect(rendered.canonicalPath).toBe('/shop?category=birthday')
  })

  it('returns 200 for found product and 404 for missing product', () => {
    const seo = makeMockSeo()
    const appFound = {
      findFirstRecordByData: vi.fn(() =>
        makeRecord('p1', { name: 'Toast Card', slug: 'toast-card', description: 'Crisp', images: ['/toast.webp'] })
      ),
      findRecordsByFilter: vi.fn(() => []),
    }
    const okRes = seoHandlers.handleProductDetailRoute(
      makeEvent({ pathParams: { slug: 'toast-card' } }),
      { app: appFound, seo, hooksDir: '/hooks' }
    )
    expect(okRes.status).toBe(200)
    expect(JSON.parse(okRes.body).type).toBe('product')

    const appMissing = {
      findFirstRecordByData: vi.fn(() => {
        throw new Error('not found')
      }),
      findRecordById: vi.fn(() => {
        throw new Error('not found')
      }),
    }
    const notFoundRes = seoHandlers.handleProductDetailRoute(
      makeEvent({ pathParams: { slug: 'missing-card' } }),
      { app: appMissing, seo, hooksDir: '/hooks' }
    )
    expect(notFoundRes.status).toBe(404)
    expect(JSON.parse(notFoundRes.body).robots).toBe('noindex, nofollow')
  })

  it('renders noindex routes with title mapping', () => {
    const res = seoHandlers.handleNoIndexRoute(makeEvent({ path: '/cart' }), {
      seo: makeMockSeo(),
      hooksDir: '/hooks',
    })
    expect(res.status).toBe(200)
    const rendered = JSON.parse(res.body)
    expect(rendered.title).toBe('Your Shopping Cart')
    expect(rendered.robots).toBe('noindex, nofollow')
  })
})
