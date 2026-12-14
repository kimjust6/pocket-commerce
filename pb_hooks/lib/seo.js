const SITE_NAME = "Pocket Commerce";
const DEFAULT_DESCRIPTION =
    "Explore our collection of funny, thoughtful, and custom-illustrated cards printed locally on 100% recycled paper stock.";
const DEFAULT_IMAGE = "/og-image.webp";
const DEFAULT_IMAGE_TYPE = "image/webp";
const DEFAULT_IMAGE_WIDTH = "1200";
const DEFAULT_IMAGE_HEIGHT = "630";
const DEFAULT_PRODUCT_IMAGE = "/missing-image.svg";

function escapeHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getOrigin(e) {
    const envUrl = $os.getenv("APP_URL");
    if (envUrl) return String(envUrl).replace(/\/+$/, "");

    const info = typeof e?.requestInfo === "function" ? e.requestInfo() : null;
    const headers = info && info.headers ? info.headers : {};
    const reqHost = e && e.request && e.request.host ? String(e.request.host) : "";
    const host =
        headers["x-forwarded-host"] ||
        headers["X-Forwarded-Host"] ||
        headers["host"] ||
        headers["Host"] ||
        reqHost ||
        "localhost:8090";

    let proto =
        headers["x-forwarded-proto"] ||
        headers["X-Forwarded-Proto"] ||
        (e && e.request && e.request.url && e.request.url.scheme ? String(e.request.url.scheme) : "") ||
        (e && e.request && e.request.tls ? "https" : "");
    if (!proto) {
        proto = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host) ? "http" : "https";
    }
    return `${proto}://${host}`.replace(/\/+$/, "");
}

function resolveUrl(pathOrUrl, origin) {
    const val = String(pathOrUrl || "");
    if (!val) return origin;
    if (val.indexOf("http://") === 0 || val.indexOf("https://") === 0) return val;
    return origin + (val.charAt(0) === "/" ? val : "/" + val);
}

function loadIndexTemplate(hooksDir) {
    const candidates = [];
    if (hooksDir) {
        candidates.push($filepath.join(hooksDir, "..", "pb_public", "index.html"));
    }
    if (typeof $os !== "undefined" && typeof $os.getwd === "function") {
        try {
            candidates.push($filepath.join($os.getwd(), "pb_public", "index.html"));
        } catch (_) {}
    }
    candidates.push("pb_public/index.html");
    candidates.push("/pb_public/index.html");

    let lastErr = null;
    for (let i = 0; i < candidates.length; i++) {
        try {
            const content = toString($os.readFile(candidates[i]));
            if (content) return content;
        } catch (err) {
            lastErr = err;
        }
    }
    throw lastErr || new Error("Unable to locate pb_public/index.html");
}

function stripDefaultSeoTags(html) {
    return html
        .replace(/<title>[\s\S]*?<\/title>/i, "")
        .replace(/<meta\s+name=["'](?:description|robots|twitter:[^"']+)["'][^>]*\/?>/gi, "")
        .replace(/<meta\s+property=["']og:[^"']+["'][^>]*\/?>/gi, "")
        .replace(/<link\s+rel=["']canonical["'][^>]*\/?>/gi, "");
}

function renderSeoHtml(originOrEvent, hooksDir, opts) {
    const origin = typeof originOrEvent === "string" ? originOrEvent : getOrigin(originOrEvent);
    const fullTitle = opts.title
        ? `${opts.title} | ${SITE_NAME}`
        : `${SITE_NAME} | Handcrafted Stationery & Greeting Cards`;
    const description = opts.description || DEFAULT_DESCRIPTION;
    const robots = opts.robots || "index, follow";
    const type = opts.type || "website";
    const canonicalUrl = resolveUrl(opts.canonicalPath || "/", origin);
    const resolvedImage = opts.image || DEFAULT_IMAGE;
    const isDefaultImage = resolvedImage === DEFAULT_IMAGE;
    const imageUrl = resolveUrl(resolvedImage, origin);
    const imageAlt = opts.imageAlt || fullTitle;

    const headTags = [
        `<title>${escapeHtml(fullTitle)}</title>`,
        `<meta name="description" content="${escapeHtml(description)}" />`,
        `<meta name="robots" content="${escapeHtml(robots)}" />`,
        `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
        `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
        `<meta property="og:locale" content="en_US" />`,
        `<meta property="og:type" content="${escapeHtml(type)}" />`,
        `<meta property="og:title" content="${escapeHtml(fullTitle)}" />`,
        `<meta property="og:description" content="${escapeHtml(description)}" />`,
        `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
        `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
        `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />`,
    ];
    if (isDefaultImage) {
        headTags.push(
            `<meta property="og:image:type" content="${DEFAULT_IMAGE_TYPE}" />`,
            `<meta property="og:image:width" content="${DEFAULT_IMAGE_WIDTH}" />`,
            `<meta property="og:image:height" content="${DEFAULT_IMAGE_HEIGHT}" />`
        );
    }
    headTags.push(
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="${escapeHtml(fullTitle)}" />`,
        `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
        `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
        `<meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}" />`
    );

    if (opts.jsonLd) {
        const safeJson = JSON.stringify(opts.jsonLd).replace(/</g, "\\u003c");
        headTags.push(`<script id="seo-json-ld" type="application/ld+json">${safeJson}</script>`);
    }

    if (opts.initialRouteData) {
        const safePayload = JSON.stringify(opts.initialRouteData).replace(/</g, "\\u003c");
        headTags.push(`<script id="initial-route-data" type="application/json">${safePayload}</script>`);
    }

    const baseHtml = stripDefaultSeoTags(loadIndexTemplate(hooksDir));
    let rendered = baseHtml.replace("</head>", `    ${headTags.join("\n    ")}\n  </head>`);
    if (opts.bodyHtml) {
        rendered = rendered.replace(/<div id="app"([^>]*)><\/div>/i, `<div id="app"$1>${opts.bodyHtml}</div>`);
    }
    return rendered;
}

function getMinVariantPrice(productId) {
    try {
        const variants = $app.findRecordsByFilter(
            "product_variants",
            "product = {:productId}",
            "",
            50,
            0,
            { productId }
        );
        let minPrice = null;
        for (let i = 0; i < variants.length; i++) {
            const p = Number(variants[i].get("price"));
            if (!isNaN(p) && (minPrice === null || p < minPrice)) {
                minPrice = p;
            }
        }
        return minPrice !== null ? minPrice : 4.99;
    } catch (_) {
        return 4.99;
    }
}

function getMinVariantPricesByProduct(products) {
    const map = {};
    if (!products || products.length === 0) return map;
    try {
        const params = {};
        const clauses = [];
        for (let i = 0; i < products.length; i++) {
            const key = `p${i}`;
            params[key] = products[i].id;
            clauses.push(`product = {:${key}}`);
        }
        const variants = $app.findRecordsByFilter(
            "product_variants",
            clauses.join(" || "),
            "",
            500,
            0,
            params
        );
        for (let i = 0; i < variants.length; i++) {
            const prodId = variants[i].getString("product");
            const p = Number(variants[i].get("price"));
            if (!isNaN(p) && (map[prodId] === undefined || p < map[prodId])) {
                map[prodId] = p;
            }
        }
    } catch (_) {}
    return map;
}

function selectNavCategories(categories) {
    const list = categories || [];
    const flagged = list.filter((c) => readBoolField(c, "show_in_nav"));
    return flagged.length > 0 ? flagged : list.slice(0, 5);
}

function selectFeaturedCategories(categories) {
    const list = categories || [];
    const flagged = list.filter((c) => readBoolField(c, "featured"));
    return flagged.length > 0 ? flagged : list.slice(0, 4);
}

function renderNavHtml(categories) {
    const catLinks = selectNavCategories(categories)
        .map((c) => {
            const slug = c.getString("slug");
            const name = c.getString("name");
            return `<a href="/shop?category=${encodeURIComponent(slug)}">${escapeHtml(name)}</a>`;
        })
        .join(" ");
    return `<header><nav aria-label="Primary"><a href="/">Hey Card Shop</a> <a href="/shop">All Cards</a> ${catLinks}</nav></header>`;
}

function renderFooterHtml(categories) {
    const catLinks = selectNavCategories(categories)
        .map((c) => {
            const slug = c.getString("slug");
            const name = c.getString("name");
            return `<a href="/shop?category=${encodeURIComponent(slug)}">${escapeHtml(name)}</a>`;
        })
        .join(" ");
    return (
        `<footer>` +
        `<p>Hey Card Shop — Handcrafted, thoughtful, and witty greeting cards printed locally on 100% recycled paper stock.</p>` +
        `<nav aria-label="Shop Cards">${catLinks}</nav>` +
        `<nav aria-label="Account &amp; Help"><a href="/cart">Shopping Cart</a> <a href="/account">Order History</a> <a href="/profile">Account Settings</a> <a href="/login">Sign In</a></nav>` +
        `</footer>`
    );
}

function renderProductListHtml(products, minPricesByProduct, categories) {
    if (!products || products.length === 0) return "";
    const priceMap = minPricesByProduct || getMinVariantPricesByProduct(products);
    const catById = {};
    (categories || []).forEach((c) => {
        catById[c.id] = c;
    });

    const items = products
        .map((p) => {
            const slug = p.getString("slug");
            const name = p.getString("name");
            const desc = p.getString("description") || "";
            const catId = p.getString("category");
            const cat = catById[catId];
            const catName = cat ? cat.getString("name") : "Greetings";
            const images = parseProductImages(p.get("images"), p.id, DEFAULT_PRODUCT_IMAGE);
            const img = images[0] || DEFAULT_PRODUCT_IMAGE;
            const rawPrice = priceMap[p.id] !== undefined ? priceMap[p.id] : 4.99;
            const price = Number(rawPrice).toFixed(2);
            return (
                `<article>` +
                `<a href="/shop/card/${encodeURIComponent(slug)}">` +
                `<img src="${escapeHtml(img)}" alt="${escapeHtml(name)}" />` +
                `<span>${escapeHtml(catName)}</span>` +
                `<h2>${escapeHtml(name)}</h2>` +
                `</a>` +
                `<p>$${price}</p>` +
                (desc ? `<p>${escapeHtml(desc)}</p>` : "") +
                `</article>`
            );
        })
        .join("");
    return `<section>${items}</section>`;
}

function resolveProductImage(img, productId) {
    const clean = String(img || "").replace(/"/g, "").trim();
    if (!clean) return "";
    if (
        clean.indexOf("http://") === 0 ||
        clean.indexOf("https://") === 0 ||
        clean.charAt(0) === "/"
    ) {
        return clean;
    }
    return productId ? `/api/files/products/${productId}/${clean}` : clean;
}

function parseProductImages(raw, productId, fallbackImage) {
    const fallback = fallbackImage || DEFAULT_IMAGE;
    let list = [];
    if (Array.isArray(raw)) {
        list = raw;
    } else if (raw && typeof raw === "object" && typeof raw.length === "number") {
        for (let i = 0; i < raw.length; i++) {
            list.push(raw[i]);
        }
    } else if (typeof raw === "string" && raw) {
        try {
            const parsed = JSON.parse(raw);
            list = Array.isArray(parsed) ? parsed : [raw];
        } catch (_) {
            list = [raw];
        }
    }

    const resolved = [];
    for (let i = 0; i < list.length; i++) {
        const url = resolveProductImage(list[i], productId);
        if (url) resolved.push(url);
    }
    return resolved.length > 0 ? resolved : [fallback];
}

const NO_INDEX_TITLES = {
    "/cart": "Your Shopping Cart",
    "/checkout": "Secure Checkout",
    "/checkout/success": "Order Confirmed",
    "/account": "My Account",
    "/profile": "Profile Settings",
    "/login": "Sign In",
    "/register": "Create Account",
};

function buildWebsiteSchema(origin) {
    return {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: `${origin}/`,
        potentialAction: {
            "@type": "SearchAction",
            target: `${origin}/shop?search={search_term_string}`,
            "query-input": "required name=search_term_string",
        },
    };
}

function buildProductSchema({ product, name, description, primaryImage, minPrice, canonicalPath, reviews, origin }) {
    const schema = {
        "@context": "https://schema.org",
        "@type": "Product",
        name,
        description,
        image: [resolveUrl(primaryImage, origin)],
        sku: product.id,
        brand: { "@type": "Brand", name: SITE_NAME },
        offers: {
            "@type": "Offer",
            url: resolveUrl(canonicalPath, origin),
            priceCurrency: "USD",
            price: Number(minPrice !== null ? minPrice : 4.99).toFixed(2),
            itemCondition: "https://schema.org/NewCondition",
            availability: "https://schema.org/InStock",
        },
    };

    if (reviews && reviews.length > 0) {
        let sum = 0;
        for (let i = 0; i < reviews.length; i++) {
            sum += Number(reviews[i].get("rating") || 5);
        }
        schema.aggregateRating = {
            "@type": "AggregateRating",
            ratingValue: (sum / reviews.length).toFixed(1),
            reviewCount: reviews.length,
        };
    }

    return schema;
}

function buildHomeBodyHtml({ categories, products, minPricesByProduct }) {
    const list = categories || [];
    const featured = selectFeaturedCategories(list);
    const primary = featured[0] || list[0] || null;
    const primaryCta = primary
        ? `<a href="/shop?category=${encodeURIComponent(primary.getString("slug"))}">${escapeHtml(primary.getString("name"))}</a>`
        : "";

    const occasionCards = featured
        .map((c) => {
            const slug = c.getString("slug");
            const name = c.getString("name");
            const desc = c.getString("description") || "Explore handcrafted cards in this collection.";
            const img = c.getString("image");
            const imgHtml = img
                ? `<img src="/api/files/categories/${escapeHtml(c.id)}/${escapeHtml(img)}" alt="${escapeHtml(name)}" />`
                : "";
            return (
                `<a href="/shop?category=${encodeURIComponent(slug)}">` +
                imgHtml +
                `<h3>${escapeHtml(name)}</h3>` +
                `<p>${escapeHtml(desc)}</p>` +
                `</a>`
            );
        })
        .join("");

    const occasionSection =
        featured.length > 0
            ? `<section><h2>Shop by Occasion</h2><p>Browse cards tailored to every moment</p>${occasionCards}</section>`
            : "";

    return (
        `<div style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap">` +
        renderNavHtml(list) +
        `<main>` +
        `<section>` +
        `<h1>Greeting Cards for Every Celebration</h1>` +
        `<p>Funny, thoughtful, and custom-illustrated cards printed locally with soy ink on 300gsm 100% recycled cotton paper.</p>` +
        `<a href="/shop">Shop All Cards</a> ${primaryCta}` +
        `</section>` +
        `<section>` +
        `<h2>Best Sellers</h2>` +
        `<p>Our most-sent handcrafted greeting cards</p>` +
        `<a href="/shop">View All Cards</a>` +
        renderProductListHtml(products, minPricesByProduct, list) +
        `</section>` +
        occasionSection +
        `<section>` +
        `<h3>100% Recycled Paper</h3><h3>Handcrafted Original Art</h3><h3>Fast Shipping</h3>` +
        `</section>` +
        `</main>` +
        renderFooterHtml(list) +
        `</div>`
    );
}

function buildCatalogBodyHtml({ categories, activeCategory, title, description, products, minPricesByProduct }) {
    const list = categories || [];
    const catFilterLinks = list
        .map((c) => {
            const slug = c.getString("slug");
            const name = c.getString("name");
            return `<a href="/shop?category=${encodeURIComponent(slug)}">${escapeHtml(name)}</a>`;
        })
        .join(" ");
    const heading = activeCategory ? activeCategory.getString("name") : title || "All Greeting Cards";

    return (
        `<div style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap">` +
        renderNavHtml(list) +
        `<main>` +
        `<h1>${escapeHtml(heading)}</h1>` +
        `<p>${escapeHtml(description)}</p>` +
        `<aside aria-label="Categories"><h2>Categories</h2><a href="/shop">All Categories</a> ${catFilterLinks}</aside>` +
        renderProductListHtml(products, minPricesByProduct, list) +
        `</main>` +
        renderFooterHtml(list) +
        `</div>`
    );
}

function buildProductBodyHtml({ name, categoryName, categorySlug, primaryImage, minPrice, description, categories }) {
    const list = categories || [];
    const catBreadcrumb =
        categoryName && categorySlug
            ? `<a href="/shop?category=${encodeURIComponent(categorySlug)}">${escapeHtml(categoryName)}</a> `
            : "";
    return (
        `<div style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap">` +
        (list.length > 0 ? renderNavHtml(list) : "") +
        `<nav aria-label="Breadcrumb"><a href="/">Home</a> <a href="/shop">Shop</a> ${catBreadcrumb}<span>${escapeHtml(name)}</span></nav>` +
        `<main>` +
        (categoryName ? `<span>${escapeHtml(categoryName)}</span>` : "") +
        `<h1>${escapeHtml(name)}</h1>` +
        `<img src="${escapeHtml(primaryImage)}" alt="${escapeHtml(name)}" />` +
        `<p>$${Number(minPrice !== null ? minPrice : 4.99).toFixed(2)}</p>` +
        `<p>${escapeHtml(description)}</p>` +
        `</main>` +
        (list.length > 0 ? renderFooterHtml(list) : "") +
        `</div>`
    );
}

function readBoolField(record, field) {
    if (record && typeof record.getBool === "function") return Boolean(record.getBool(field));
    if (record && typeof record.get === "function") return Boolean(record.get(field));
    return false;
}

function readIntField(record, field) {
    if (record && typeof record.getInt === "function") return Number(record.getInt(field) || 0);
    if (record && typeof record.get === "function") {
        const val = Number(record.get(field));
        if (!isNaN(val)) return val;
    }
    return 0;
}

function serializeCategories(categories) {
    return (categories || []).map((c) => ({
        id: c.id,
        collectionId: "categories",
        name: c.getString("name"),
        slug: c.getString("slug"),
        description: c.getString("description"),
        parent: c.getString("parent"),
        image: c.getString("image"),
        sort_order: readIntField(c, "sort_order"),
        featured: readBoolField(c, "featured"),
        show_in_nav: readBoolField(c, "show_in_nav"),
        accent_color: c.getString("accent_color"),
    }));
}

function serializeProductCards(products, categories, minPricesByProduct) {
    const list = products || [];
    const priceMap = minPricesByProduct || getMinVariantPricesByProduct(list);
    const catById = {};
    (categories || []).forEach((c) => {
        catById[c.id] = c;
    });

    return list.map((p) => {
        const images = parseProductImages(p.get("images"), p.id, DEFAULT_PRODUCT_IMAGE);
        const catId = p.getString("category");
        const cat = catById[catId];
        const price = priceMap[p.id] !== undefined ? priceMap[p.id] : 4.99;
        return {
            id: p.id,
            name: p.getString("name"),
            slug: p.getString("slug"),
            description: p.getString("description"),
            status: p.getString("status"),
            category: catId,
            categoryName: cat ? cat.getString("name") : "Greetings",
            categorySlug: cat ? cat.getString("slug") : "birthday",
            images,
            primaryImage: images[0] || DEFAULT_PRODUCT_IMAGE,
            price,
            compareAtPrice: 0,
            variants: [],
            created: p.getString("created"),
            updated: p.getString("updated"),
        };
    });
}

module.exports = {
    SITE_NAME,
    DEFAULT_DESCRIPTION,
    DEFAULT_IMAGE,
    NO_INDEX_TITLES,
    escapeHtml,
    getOrigin,
    resolveUrl,
    renderSeoHtml,
    parseProductImages,
    getMinVariantPrice,
    getMinVariantPricesByProduct,
    renderNavHtml,
    renderFooterHtml,
    renderProductListHtml,
    buildWebsiteSchema,
    buildProductSchema,
    buildHomeBodyHtml,
    buildCatalogBodyHtml,
    buildProductBodyHtml,
    serializeCategories,
    serializeProductCards,
};
