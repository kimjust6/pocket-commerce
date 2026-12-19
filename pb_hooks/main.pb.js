/// <reference path="../pb_data/types.d.ts" />

/**
 * Global HTTP security and caching middleware for PocketBase (GoJA runtime).
 * Mirrors pocket-blog's defensive header and static media caching strategy.
 */
routerUse((e) => {
    try {
        const header = e.response.header();
        header.set("X-Content-Type-Options", "nosniff");
        header.set("X-Frame-Options", "SAMEORIGIN");
        header.set("Referrer-Policy", "strict-origin-when-cross-origin");
        header.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

        const isDev = typeof $app !== "undefined" && typeof $app.isDev === "function" && $app.isDev();
        const devOrigin = isDev ? " http://localhost:5173" : "";
        const devWs = isDev ? " ws://localhost:5173" : "";

        const path = String(e?.request?.url?.path || e?.request?.url || "");
        if (path === "/api/oauth2-redirect" && String(e?.request?.method || "").toUpperCase() === "GET") {
            const rawQuery = String(e?.request?.url?.rawQuery || "");
            return e.redirect(302, rawQuery ? `/login?${rawQuery}` : "/login");
        }
        if (!path.startsWith("/_")) {
            header.set(
                "Content-Security-Policy",
                [
                    "default-src 'self'",
                    `script-src 'self' 'unsafe-inline'${devOrigin} https://js.stripe.com https://static.cloudflareinsights.com`,
                    "frame-src 'self' https://js.stripe.com https://checkout.stripe.com https://accounts.google.com",
                    "frame-ancestors 'self'",
                    "img-src 'self' data: blob: https://*.stripe.com https://lh3.googleusercontent.com",
                    `connect-src 'self'${devOrigin}${devWs} https://api.stripe.com https://checkout.stripe.com https://accounts.google.com https://cloudflareinsights.com`,
                    `style-src 'self' 'unsafe-inline'${devOrigin} https://fonts.googleapis.com`,
                    "font-src 'self' data: https://fonts.gstatic.com",
                    "object-src 'none'",
                    "base-uri 'self'",
                    "form-action 'self' https://checkout.stripe.com https://accounts.google.com",
                ].join("; ")
            );
        }

        if (path.startsWith("/api/stripe/")) {
            header.set("Cache-Control", "no-store");
        } else if (
            path.startsWith("/api/files/") ||
            path.startsWith("/assets/") ||
            /\.(webp|png|jpg|jpeg|gif|svg|ico|woff2)$/i.test(path)
        ) {
            header.set("Cache-Control", "public, max-age=31536000, immutable");
        } else if (!path.startsWith("/api/") && !path.startsWith("/_")) {
            header.set("Cache-Control", "no-cache, private, must-revalidate");
            header.set("Vary", "Cookie");
        }
    } catch (_) {}
    return e.next();
});
