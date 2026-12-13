/**
 * Pure/testable Admin Portal helpers for PocketBase GoJA hooks.
 */

const ALLOWED_ORDER_STATUSES = [
    "pending",
    "paid",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
];

const ALLOWED_USER_ROLES = ["customer", "admin"];

function isAdminAuth(auth) {
    if (!auth) return false;
    if (typeof auth.isSuperuser === "function" && auth.isSuperuser()) {
        return true;
    }
    return typeof auth.getString === "function" && auth.getString("role") === "admin";
}

function isValidOrderStatus(status) {
    return ALLOWED_ORDER_STATUSES.indexOf(String(status || "")) !== -1;
}

function isValidUserRole(role) {
    return ALLOWED_USER_ROLES.indexOf(String(role || "")) !== -1;
}

function computeStoreStats(orders, products, variants, coupons) {
    const statusCounts = {
        pending: 0,
        paid: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
        refunded: 0,
    };

    let totalRevenue = 0;
    let pendingOrders = 0;

    for (let i = 0; i < (orders || []).length; i++) {
        const o = orders[i];
        const status = typeof o.getString === "function" ? o.getString("status") : String(o.status || "pending");
        if (Object.prototype.hasOwnProperty.call(statusCounts, status)) {
            statusCounts[status]++;
        }
        if (status === "pending" || status === "paid" || status === "processing") {
            pendingOrders++;
        }
        if (status !== "cancelled" && status !== "refunded") {
            const rawTotal = typeof o.get === "function"
                ? (o.get("total") ?? o.get("total_amount") ?? 0)
                : (o.total ?? o.total_amount ?? 0);
            const numTotal = Number(rawTotal);
            if (!isNaN(numTotal)) {
                totalRevenue += numTotal;
            }
        }
    }

    let activeProducts = 0;
    for (let i = 0; i < (products || []).length; i++) {
        const p = products[i];
        const status = typeof p.getString === "function" ? p.getString("status") : String(p.status || "");
        if (status === "active") {
            activeProducts++;
        }
    }

    let lowStockVariants = 0;
    for (let i = 0; i < (variants || []).length; i++) {
        const v = variants[i];
        const stock = typeof v.get === "function" ? Number(v.get("stock") ?? 0) : Number(v.stock ?? 0);
        if (!isNaN(stock) && stock <= 5) {
            lowStockVariants++;
        }
    }

    let activeCoupons = 0;
    for (let i = 0; i < (coupons || []).length; i++) {
        const c = coupons[i];
        const isActive = typeof c.get === "function" ? Boolean(c.get("is_active")) : Boolean(c.is_active);
        if (isActive) {
            activeCoupons++;
        }
    }

    return {
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalOrders: (orders || []).length,
        pendingOrders,
        totalProducts: (products || []).length,
        activeProducts,
        lowStockVariants,
        activeCoupons,
        statusCounts,
    };
}

module.exports = {
    ALLOWED_ORDER_STATUSES,
    ALLOWED_USER_ROLES,
    isAdminAuth,
    isValidOrderStatus,
    isValidUserRole,
    computeStoreStats,
};
