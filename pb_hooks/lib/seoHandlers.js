/**
 * Testable SEO, Sitemap, and Robots.txt route handlers for PocketBase (GoJA runtime).
 * Mirrors pocket-blog's dependency-injected routeHandlers pattern.
 * CommonJS only.
 */

const NO_INDEX_PATHS = [
    "/cart",
    "/checkout",
    "/checkout/success",
    "/account",
    "/profile",
    "/login",
    "/register",
];

function sendSeoHtml(e, status, html) {
    try {
        e.response.header().set("Cache-Control", "no-cache, private, must-revalidate");
    } catch (_) {}
    return e.html(status, html);
}

function resolveDeps(deps = {}) {
    return {
        app: deps.app || (typeof $app !== "undefined" ? $app : null),
        seo: deps.seo || require("./seo.js"),
        hooksDir: deps.hooksDir !== undefined ? deps.hooksDir : typeof __hooks !== "undefined" ? __hooks : "",
    };
}

function handleRobotsTxt(e, deps = {}) {
    const { seo } = resolveDeps(deps);
    const origin = seo.getOrigin(e);
    const body = [
        "User-agent: *",
        "Allow: /",
        "Disallow: /account",
        "Disallow: /profile",
        "Disallow: /checkout",
        "Disallow: /cart",
        "Disallow: /login",
        "Disallow: /register",
        "Disallow: /_",
        "Disallow: /api/",
        `Sitemap: ${origin}/sitemap.xml`,
        "",
    ].join("\n");
    e.response.header().set("Content-Type", "text/plain; charset=utf-8");
    return e.string(200, body);
}

function handleSitemapXml(e, deps = {}) {
    const { app, seo } = resolveDeps(deps);
    const origin = seo.getOrigin(e);
    const urls = [
        { loc: `${origin}/`, changefreq: "weekly", priority: "1.0" },
        { loc: `${origin}/shop`, changefreq: "daily", priority: "0.9" },
    ];

    try {
        const categories = app ? app.findRecordsByFilter("categories", "", "sort_order,name", 100, 0) : [];
        for (let i = 0; i < categories.length; i++) {
            const slug = categories[i].getString("slug");
            if (slug) {
                urls.push({
                    loc: `${origin}/shop?category=${encodeURIComponent(slug)}`,
                    changefreq: "weekly",
                    priority: "0.7",
                });
            }
        }
    } catch (_) {}

    try {
        const products = app
            ? app.findRecordsByFilter("products", "status = 'active'", "-updated", 500, 0)
            : [];
        for (let i = 0; i < products.length; i++) {
            const slug = products[i].getString("slug");
            const updated = products[i].getString("updated");
            if (slug) {
                urls.push({
                    loc: `${origin}/shop/card/${encodeURIComponent(slug)}`,
                    lastmod: updated ? updated.slice(0, 10) : "",
                    changefreq: "weekly",
                    priority: "0.8",
                });
            }
        }
    } catch (_) {}

    const xmlEntries = urls
        .map((u) => {
            const parts = [`    <loc>${seo.escapeHtml(u.loc)}</loc>`];
            if (u.lastmod) parts.push(`    <lastmod>${seo.escapeHtml(u.lastmod)}</lastmod>`);
            if (u.changefreq) parts.push(`    <changefreq>${u.changefreq}</changefreq>`);
            if (u.priority) parts.push(`    <priority>${u.priority}</priority>`);
            return `  <url>\n${parts.join("\n")}\n  </url>`;
        })
        .join("\n");

    const xml =
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        `${xmlEntries}\n` +
        `</urlset>\n`;

    e.response.header().set("Content-Type", "application/xml; charset=utf-8");
    return e.string(200, xml);
}

function handleHomeRoute(e, deps = {}) {
    const { app, seo, hooksDir } = resolveDeps(deps);
    const origin = seo.getOrigin(e);
    let categories = [];
    let products = [];
    try {
        categories = app ? app.findRecordsByFilter("categories", "", "sort_order,name", 50, 0) : [];
    } catch (_) {}
    try {
        products = app ? app.findRecordsByFilter("products", "status = 'active'", "-id", 8, 0) : [];
    } catch (_) {}

    const bodyHtml = seo.buildHomeBodyHtml({
        categories,
        products,
    });

    const initialRouteData = {
        route: "home",
        categories: seo.serializeCategories(categories),
        products: {
            items: seo.serializeProductCards(products, categories),
            page: 1,
            perPage: 8,
            totalItems: products.length,
            totalPages: 1,
        },
    };

    const html = seo.renderSeoHtml(origin, hooksDir, {
        title: "Handcrafted Greeting Cards",
        description: seo.DEFAULT_DESCRIPTION,
        canonicalPath: "/",
        bodyHtml,
        jsonLd: seo.buildWebsiteSchema(origin),
        initialRouteData,
    });
    return sendSeoHtml(e, 200, html);
}

function handleShopRoute(e, deps = {}) {
    const { app, seo, hooksDir } = resolveDeps(deps);
    const query = e.request.url.query();
    const categorySlug = query.get("category");
    const rawSort = String(query.get("sort") || "-id");
    const sort = rawSort === "name" || rawSort === "-name" ? rawSort : "-id";
    const rawPage = Number(query.get("page") || 1);
    const perPage = 18;
    const page = !isNaN(rawPage) && rawPage > 1 ? Math.floor(rawPage) : 1;
    let title = "Shop All Cards";
    let description =
        "Browse handcrafted greeting cards for birthdays, thank you notes, love, foodies, and animal lovers.";
    let canonicalPath = "/shop";
    let filter = "status = 'active'";
    let filterParams = null;
    let categories = [];
    let products = [];

    try {
        categories = app ? app.findRecordsByFilter("categories", "", "sort_order,name", 50, 0) : [];
    } catch (_) {}

    let activeCategory = null;
    if (categorySlug && app) {
        try {
            const cat = app.findFirstRecordByData("categories", "slug", categorySlug);
            if (cat) {
                activeCategory = cat;
                const catName = cat.getString("name");
                title = `${catName} Greeting Cards`;
                description = `Shop handcrafted ${catName.toLowerCase()} greeting cards printed locally on 100% recycled paper stock.`;
                canonicalPath = `/shop?category=${encodeURIComponent(categorySlug)}`;
                filter = "status = 'active' && category = {:catId}";
                filterParams = { catId: cat.id };
            }
        } catch (_) {}
    }

    try {
        if (app) {
            products = filterParams
                ? app.findRecordsByFilter("products", filter, sort, 500, 0, filterParams)
                : app.findRecordsByFilter("products", filter, sort, 500, 0);
        }
    } catch (_) {}

    const totalItems = products.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * perPage;
    const pageProducts = products.slice(startIdx, startIdx + perPage);

    const bodyHtml = seo.buildCatalogBodyHtml({
        categories,
        activeCategory,
        title,
        description,
        products: pageProducts,
    });

    const initialRouteData = {
        route: "shop",
        queryOptions: {
            categorySlug: categorySlug || null,
            search: "",
            minPrice: null,
            maxPrice: null,
            sort,
            page: safePage,
            perPage,
        },
        categories: seo.serializeCategories(categories),
        products: {
            items: seo.serializeProductCards(pageProducts, categories),
            page: safePage,
            perPage,
            totalItems,
            totalPages,
        },
    };

    const origin = seo.getOrigin(e);
    const html = seo.renderSeoHtml(origin, hooksDir, {
        title,
        description,
        canonicalPath,
        bodyHtml,
        initialRouteData,
    });
    return sendSeoHtml(e, 200, html);
}

function handleProductDetailRoute(e, deps = {}) {
    const { app, seo, hooksDir } = resolveDeps(deps);
    const slug = e.request.pathValue("slug");
    const origin = seo.getOrigin(e);

    try {
        let product = null;
        if (app) {
            try {
                product = app.findFirstRecordByData("products", "slug", slug);
            } catch (_) {
                product = app.findRecordById("products", slug);
            }
        }

        if (product) {
            const name = product.getString("name");
            const description =
                product.getString("description") ||
                `${name} — handcrafted greeting card printed on 100% recycled cotton paper stock.`;
            const images = seo.parseProductImages(product.get("images"), product.id);
            const primaryImage = images[0] || seo.DEFAULT_IMAGE;

            const minPrice = seo.getMinVariantPrice(product.id);

            let reviews = [];
            try {
                reviews = app.findRecordsByFilter("reviews", "product = {:productId}", "", 200, 0, {
                    productId: product.id,
                });
            } catch (_) {}

            const productSlug = product.getString("slug") || slug;
            const canonicalPath = `/shop/card/${productSlug}`;
            const productSchema = seo.buildProductSchema({
                product,
                name,
                description,
                primaryImage,
                minPrice,
                canonicalPath,
                reviews,
                origin,
            });

            let categories = [];
            try {
                categories = app.findRecordsByFilter("categories", "", "sort_order,name", 50, 0);
            } catch (_) {}

            const catId = product.getString("category");
            const matchedCat = categories.find((c) => c.id === catId) || null;
            const categoryName = matchedCat ? matchedCat.getString("name") : "Greetings";
            const categorySlug = matchedCat ? matchedCat.getString("slug") : "";

            const bodyHtml = seo.buildProductBodyHtml({
                name,
                categoryName,
                categorySlug,
                primaryImage,
                minPrice,
                description,
                categories,
            });

            const html = seo.renderSeoHtml(origin, hooksDir, {
                title: name,
                description,
                image: primaryImage,
                type: "product",
                canonicalPath,
                bodyHtml,
                jsonLd: productSchema,
            });
            return sendSeoHtml(e, 200, html);
        }
    } catch (_) {}

    const fallbackHtml = seo.renderSeoHtml(origin, hooksDir, {
        title: "Card Not Found",
        description: seo.DEFAULT_DESCRIPTION,
        robots: "noindex, nofollow",
        canonicalPath: `/shop/card/${encodeURIComponent(slug)}`,
    });
    return sendSeoHtml(e, 404, fallbackHtml);
}

function handleNoIndexRoute(e, deps = {}) {
    const { seo, hooksDir } = resolveDeps(deps);
    const origin = seo.getOrigin(e);
    const path = e.request.url.path;
    const html = seo.renderSeoHtml(origin, hooksDir, {
        title: seo.NO_INDEX_TITLES[path] || "Pocket Commerce",
        robots: "noindex, nofollow",
        canonicalPath: path,
    });
    return sendSeoHtml(e, 200, html);
}

module.exports = {
    NO_INDEX_PATHS,
    sendSeoHtml,
    handleRobotsTxt,
    handleSitemapXml,
    handleHomeRoute,
    handleShopRoute,
    handleProductDetailRoute,
    handleNoIndexRoute,
};
