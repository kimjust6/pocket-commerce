/// <reference path="../pb_data/types.d.ts" />

/**
 * Admin Portal hooks and API endpoints for PocketBase (GoJA runtime).
 * - Protects `users.role` against self-escalation on create/update.
 * - Provides `/api/admin/stats` and `/api/admin/orders/{id}/status`.
 */

onRecordCreateRequest((e) => {
    const adminLib = require(__hooks + "/lib/admin.js");
    if (!adminLib.isAdminAuth(e.auth)) {
        e.record.set("role", "customer");
    } else if (!e.record.getString("role")) {
        e.record.set("role", "customer");
    }
    return e.next();
}, "users");

onRecordUpdateRequest((e) => {
    const adminLib = require(__hooks + "/lib/admin.js");
    if (!adminLib.isAdminAuth(e.auth)) {
        let originalRole = "customer";
        try {
            const existing = $app.findRecordById("users", e.record.id);
            if (existing) {
                originalRole = existing.getString("role") || "customer";
            }
        } catch (_) {}

        const requestedRole = e.record.getString("role") || "customer";
        if (requestedRole !== originalRole) {
            throw new ForbiddenError("Only admins can change user roles.");
        }
    }
    return e.next();
}, "users");

routerAdd("GET", "/api/admin/stats", (e) => {
    const adminLib = require(__hooks + "/lib/admin.js");
    if (!e.auth) {
        return e.json(401, { error: "Authentication required." });
    }
    if (!adminLib.isAdminAuth(e.auth)) {
        return e.json(403, { error: "Admin access required." });
    }

    let orders = [];
    let products = [];
    let variants = [];
    let coupons = [];

    try { orders = $app.findRecordsByFilter("orders", "id != ''", "-created", 500, 0); } catch (_) {}
    try { products = $app.findRecordsByFilter("products", "id != ''", "-created", 500, 0); } catch (_) {}
    try { variants = $app.findRecordsByFilter("product_variants", "id != ''", "", 1000, 0); } catch (_) {}
    try { coupons = $app.findRecordsByFilter("coupons", "id != ''", "", 200, 0); } catch (_) {}

    const stats = adminLib.computeStoreStats(orders, products, variants, coupons);
    return e.json(200, stats);
});

routerAdd("PATCH", "/api/admin/orders/{id}/status", (e) => {
    const adminLib = require(__hooks + "/lib/admin.js");
    if (!e.auth) {
        return e.json(401, { error: "Authentication required." });
    }
    if (!adminLib.isAdminAuth(e.auth)) {
        return e.json(403, { error: "Admin access required." });
    }

    const orderId = e.request.pathValue("id");
    if (!orderId) {
        return e.json(400, { error: "Missing order ID." });
    }

    const info = e.requestInfo();
    const body = info.body || {};
    const status = String(body.status || "").trim();

    if (!adminLib.isValidOrderStatus(status)) {
        return e.json(400, { error: "Invalid order status." });
    }

    let order;
    try {
        order = $app.findRecordById("orders", orderId);
    } catch (_) {
        return e.json(404, { error: "Order not found." });
    }

    order.set("status", status);
    if (typeof body.notes === "string") {
        order.set("notes", body.notes);
    }
    $app.save(order);

    return e.json(200, {
        id: order.id,
        status: order.getString("status"),
    });
});
