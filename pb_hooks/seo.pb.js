/// <reference path="../pb_data/types.d.ts" />

/**
 * Server-Side SEO Injection, Sitemap, and Robots.txt route registrations (GoJA runtime).
 * Delegates handler logic to pb_hooks/lib/seoHandlers.js for testability.
 */

routerAdd("GET", "/robots.txt", (e) => {
    return require(__hooks + "/lib/seoHandlers.js").handleRobotsTxt(e);
});

routerAdd("GET", "/sitemap.xml", (e) => {
    return require(__hooks + "/lib/seoHandlers.js").handleSitemapXml(e);
});

routerAdd("GET", "/{$}", (e) => {
    return require(__hooks + "/lib/seoHandlers.js").handleHomeRoute(e);
});

routerAdd("GET", "/shop", (e) => {
    return require(__hooks + "/lib/seoHandlers.js").handleShopRoute(e);
});

routerAdd("GET", "/shop/card/{slug}", (e) => {
    return require(__hooks + "/lib/seoHandlers.js").handleProductDetailRoute(e);
});

const seoHandlers = require(__hooks + "/lib/seoHandlers.js");
for (let i = 0; i < seoHandlers.NO_INDEX_PATHS.length; i++) {
    routerAdd("GET", seoHandlers.NO_INDEX_PATHS[i], (e) => {
        return require(__hooks + "/lib/seoHandlers.js").handleNoIndexRoute(e);
    });
}
