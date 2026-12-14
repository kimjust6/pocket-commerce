import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

function setupGlobals(env = {}) {
  global.$os = {
    getenv: vi.fn((k) => env[k] || ''),
    readFile: vi.fn(() => '<html><head><title>Old</title><meta name="description" content="old" /></head><body><div id="app"></div></body></html>'),
  }
  global.$filepath = {
    join: vi.fn((...parts) => parts.join('/')),
  }
  global.toString = (v) => String(v)
  global.$app = {
    findRecordsByFilter: vi.fn(() => []),
  }
}

describe('pb_hooks/lib/seo.js', () => {
  let seo

  beforeEach(() => {
    setupGlobals()
    delete require.cache[require.resolve('../pb_hooks/lib/seo.js')]
    seo = require('../pb_hooks/lib/seo.js')
  })

  it('escapes HTML special characters', () => {
    expect(seo.escapeHtml(`<script>"a' & b</script>`)).toBe(
      '&lt;script&gt;&quot;a&#39; &amp; b&lt;/script&gt;'
    )
  })

  it('resolves relative paths and preserves absolute URLs', () => {
    expect(seo.resolveUrl('/shop', 'https://example.com')).toBe('https://example.com/shop')
    expect(seo.resolveUrl('shop', 'https://example.com')).toBe('https://example.com/shop')
    expect(seo.resolveUrl('https://cdn.example.com/x.webp', 'https://example.com')).toBe(
      'https://cdn.example.com/x.webp'
    )
  })

  it('parses product images from arrays, JSON strings, plain strings, and empty values', () => {
    expect(seo.parseProductImages(['/a.webp'])).toEqual(['/a.webp'])
    expect(seo.parseProductImages('["/b.webp"]')).toEqual(['/b.webp'])
    expect(seo.parseProductImages('/c.webp')).toEqual(['/c.webp'])
    expect(seo.parseProductImages(null)).toEqual([seo.DEFAULT_IMAGE])
  })

  it('derives origin from APP_URL, forwarded headers, or request.host', () => {
    setupGlobals({ APP_URL: 'https://cards.example.com/' })
    expect(seo.getOrigin({ requestInfo: () => ({ headers: {} }), request: {} })).toBe(
      'https://cards.example.com'
    )

    setupGlobals({})
    const origin = seo.getOrigin({
      requestInfo: () => ({
        headers: { 'x-forwarded-proto': 'https', 'x-forwarded-host': 'proxy.example.com' },
      }),
      request: { tls: false },
    })
    expect(origin).toBe('https://proxy.example.com')

    const reqHostOrigin = seo.getOrigin({
      requestInfo: () => ({ headers: {} }),
      request: { host: 'store.jkim.win', tls: false },
    })
    expect(reqHostOrigin).toBe('https://store.jkim.win')

    const localOrigin = seo.getOrigin({
      requestInfo: () => ({ headers: {} }),
      request: { host: 'localhost:8090', tls: false },
    })
    expect(localOrigin).toBe('http://localhost:8090')
  })

  it('falls back to alternative pb_public/index.html paths if hooksDir/../pb_public is missing', () => {
    global.$os.getwd = vi.fn(() => '/srv/app')
    global.$os.readFile = vi.fn((p) => {
      if (p === '/srv/app/pb_public/index.html') {
        return '<html><head><title>Old</title></head><body><div id="app"></div></body></html>'
      }
      throw new Error(`open ${p}: no such file or directory`)
    })

    const html = seo.renderSeoHtml('https://store.jkim.win', '/other/hooks', {
      title: 'Home',
      canonicalPath: '/',
    })
    expect(html).toContain('<title>Home | Pocket Commerce</title>')
  })

  it('injects SEO tags, escapes JSON-LD script breakouts, and populates #app bodyHtml', () => {
    const html = seo.renderSeoHtml('https://store.example.com', '/hooks', {
      title: 'Birthday Cat',
      description: 'Cute card',
      canonicalPath: '/shop/card/birthday-cat',
      bodyHtml: '<h1>Birthday Cat</h1>',
      jsonLd: { '@type': 'Product', name: '</script><script>alert(1)' },
    })

    expect(html).toContain('<title>Birthday Cat | Pocket Commerce</title>')
    expect(html).not.toContain('<title>Old</title>')
    expect(html).toContain('<link rel="canonical" href="https://store.example.com/shop/card/birthday-cat" />')
    expect(html).toContain('<meta property="og:locale" content="en_US" />')
    expect(html).toContain('<meta property="og:image:type" content="image/webp" />')
    expect(html).toContain('<meta property="og:image:width" content="1200" />')
    expect(html).toContain('<meta property="og:image:height" content="630" />')
    expect(html).toContain('<meta property="og:image:alt" content="Birthday Cat | Pocket Commerce" />')
    expect(html).toContain('<meta name="twitter:image:alt" content="Birthday Cat | Pocket Commerce" />')
    expect(html).toContain('\\u003c/script>')
    expect(html).toContain('<div id="app"><h1>Birthday Cat</h1></div>')
  })

  it('injects escaped #initial-route-data script and serializes catalog payloads', () => {
    const html = seo.renderSeoHtml('https://store.example.com', '/hooks', {
      title: 'Shop',
      canonicalPath: '/shop',
      initialRouteData: { route: 'shop', note: '</script>' },
    })

    expect(html).toContain('<script id="initial-route-data" type="application/json">')
    expect(html).toContain('"note":"\\u003c/script>"')

    const cats = [
      { id: 'c1', getString: (k) => ({ name: 'Birthday', slug: 'birthday', description: 'Bday' }[k] || '') },
    ]
    const prods = [
      {
        id: 'p1',
        get: (k) => (k === 'images' ? ['/img.webp'] : ''),
        getString: (k) => ({ name: 'Toast', slug: 'toast', status: 'active', category: 'c1' }[k] || ''),
      },
    ]

    const serializedCats = seo.serializeCategories(cats)
    const serializedProds = seo.serializeProductCards(prods, cats, { p1: 5.5 })
    expect(serializedCats[0].slug).toBe('birthday')
    expect(serializedProds[0].price).toBe(5.5)
    expect(serializedProds[0].categorySlug).toBe('birthday')
  })

  it('resolves PocketBase filenames in parseProductImages and serializeProductCards', () => {
    expect(seo.parseProductImages(['photo_abc.webp', '/local.webp'], 'prd123')).toEqual([
      '/api/files/products/prd123/photo_abc.webp',
      '/local.webp',
    ])

    const prods = [
      {
        id: 'prd_file',
        get: (k) => (k === 'images' ? ['front.webp', 'back.webp'] : ''),
        getString: (k) => ({ name: 'File Card', slug: 'file-card', status: 'active' }[k] || ''),
      },
      {
        id: 'prd_empty',
        get: (k) => (k === 'images' ? [] : ''),
        getString: (k) => ({ name: 'Empty Card', slug: 'empty-card', status: 'active' }[k] || ''),
      },
    ]
    const serialized = seo.serializeProductCards(prods, [], {})
    expect(serialized[0].images).toEqual([
      '/api/files/products/prd_file/front.webp',
      '/api/files/products/prd_file/back.webp',
    ])
    expect(serialized[0].primaryImage).toBe('/api/files/products/prd_file/front.webp')
    expect(serialized[1].images).toEqual(['/missing-image.svg'])
    expect(serialized[1].primaryImage).toBe('/missing-image.svg')
  })
})

