/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
    // 1. Add `role` field to `users` and allow admin read/update access
    try {
        const users = app.findCollectionByNameOrId("users");
        if (users) {
            if (!users.fields.getByName("role")) {
                users.fields.add(new SelectField({
                    name: "role",
                    values: ["customer", "admin"],
                    maxSelect: 1,
                }));
            }
            users.listRule = "id = @request.auth.id || @request.auth.role = 'admin'";
            users.viewRule = "id = @request.auth.id || @request.auth.role = 'admin'";
            users.updateRule = "id = @request.auth.id || @request.auth.role = 'admin'";
            app.save(users);
        }
    } catch (e) {
        console.log("[MIGRATION] Error updating users collection:", e);
    }

    // 2. Allow admins to view/list draft & archived products
    try {
        const products = app.findCollectionByNameOrId("products");
        if (products) {
            products.listRule = "status = 'active' || @request.auth.role = 'admin'";
            products.viewRule = "status = 'active' || @request.auth.role = 'admin'";
            app.save(products);
        }
    } catch (e) {
        console.log("[MIGRATION] Error updating products collection:", e);
    }

    // 3. Allow admins to view/list all orders, order_items, payments, and shipments
    const orderScopedRules = [
        { name: "orders", rule: "user = @request.auth.id || @request.auth.role = 'admin'" },
        { name: "order_items", rule: "order.user = @request.auth.id || @request.auth.role = 'admin'" },
        { name: "payments", rule: "order.user = @request.auth.id || @request.auth.role = 'admin'" },
        { name: "shipments", rule: "order.user = @request.auth.id || @request.auth.role = 'admin'" },
    ];

    for (let i = 0; i < orderScopedRules.length; i++) {
        const item = orderScopedRules[i];
        try {
            const col = app.findCollectionByNameOrId(item.name);
            if (col) {
                col.listRule = item.rule;
                col.viewRule = item.rule;
                app.save(col);
            }
        } catch (e) {
            console.log("[MIGRATION] Error updating " + item.name + " collection:", e);
        }
    }
}, (app) => {
    try {
        const users = app.findCollectionByNameOrId("users");
        if (users) {
            users.listRule = "id = @request.auth.id";
            users.viewRule = "id = @request.auth.id";
            users.updateRule = "id = @request.auth.id";
            app.save(users);
        }
    } catch (_) {}
});
