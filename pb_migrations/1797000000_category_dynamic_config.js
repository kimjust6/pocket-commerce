/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
    const categories = app.findCollectionByNameOrId("categories");
    if (!categories) return;

    const addFieldIfMissing = (name, factory) => {
        if (!categories.fields.getByName(name)) {
            categories.fields.add(factory());
        }
    };

    addFieldIfMissing("description", () => new TextField({
        name: "description",
    }));
    addFieldIfMissing("sort_order", () => new NumberField({
        name: "sort_order",
    }));
    addFieldIfMissing("featured", () => new BoolField({
        name: "featured",
    }));
    addFieldIfMissing("show_in_nav", () => new BoolField({
        name: "show_in_nav",
    }));
    addFieldIfMissing("accent_color", () => new TextField({
        name: "accent_color",
    }));

    app.save(categories);

    // Backfill existing categories with sensible defaults so the storefront
    // renders identically while being 100% driven by database configuration.
    const defaultsBySlug = {
        "birthday": {
            description: "Punny cards for everyone turning a year older.",
            sort_order: 1,
            featured: true,
            show_in_nav: true,
            accent_color: "bg-amber-500",
        },
        "animals": {
            description: "Hilarious greetings featuring cute critters.",
            sort_order: 2,
            featured: true,
            show_in_nav: true,
            accent_color: "bg-emerald-600",
        },
        "food": {
            description: "Deliciously funny cards for foodies.",
            sort_order: 3,
            featured: true,
            show_in_nav: true,
            accent_color: "bg-primary",
        },
        "love": {
            description: "Romantic puns to make your partner smile.",
            sort_order: 4,
            featured: true,
            show_in_nav: true,
            accent_color: "bg-rose-500",
        },
        "thank-you": {
            description: "Thoughtful notes to show your appreciation.",
            sort_order: 5,
            featured: false,
            show_in_nav: true,
            accent_color: "bg-sky-500",
        },
        "anniversary": {
            sort_order: 6,
            featured: false,
            show_in_nav: false,
        },
        "wedding": {
            sort_order: 7,
            featured: false,
            show_in_nav: false,
        },
        "congratulations": {
            sort_order: 8,
            featured: false,
            show_in_nav: false,
        },
        "farewell": {
            sort_order: 9,
            featured: false,
            show_in_nav: false,
        },
        "holidays": {
            sort_order: 10,
            featured: false,
            show_in_nav: false,
        },
        "encouragement": {
            sort_order: 11,
            featured: false,
            show_in_nav: false,
        },
    };

    const records = app.findRecordsByFilter("categories", "", "name", 200, 0);
    for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        const slug = rec.getString("slug");
        const cfg = defaultsBySlug[slug];
        if (!cfg) continue;

        if (cfg.description && !rec.getString("description")) {
            rec.set("description", cfg.description);
        }
        if (cfg.sort_order !== undefined && !rec.getInt("sort_order")) {
            rec.set("sort_order", cfg.sort_order);
        }
        if (cfg.featured !== undefined) {
            rec.set("featured", cfg.featured);
        }
        if (cfg.show_in_nav !== undefined) {
            rec.set("show_in_nav", cfg.show_in_nav);
        }
        if (cfg.accent_color && !rec.getString("accent_color")) {
            rec.set("accent_color", cfg.accent_color);
        }
        app.save(rec);
    }
}, (app) => {
    try {
        const categories = app.findCollectionByNameOrId("categories");
        if (!categories) return;
        const fields = ["description", "sort_order", "featured", "show_in_nav", "accent_color"];
        for (let i = 0; i < fields.length; i++) {
            const f = categories.fields.getByName(fields[i]);
            if (f) {
                categories.fields.removeById(f.id);
            }
        }
        app.save(categories);
    } catch (_) {}
});
