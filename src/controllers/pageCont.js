const mongoose = require("mongoose");
const Item = require("../model/item");
const Category = require("../model/category");
const Service = require("../model/service");


module.exports = {
    get_home: async (req, res) => {
    try {
        const [featuredProducts, services] = await Promise.all([
            Item.find()
                .populate("category", "name")
                .sort({ createdAt: -1 })
                .limit(4)
                .lean(),
            Service.find().sort({ name: 1 }).lean()
        ]);

        return res.render("home", { featuredProducts, services });

    } catch (error) {
        console.error("Load home error:", error);

        // Still show the page, just without products and services
        return res.render("home", { featuredProducts: [], services: [] });
    }
},

    get_all: async (req, res) => {
        try {
            // All categories, no type filter
            const categories = await Category.find()
                .sort({ name: 1 })
                .lean();

            // Only accept a valid category ID from the query string
            const selected = String(req.query.category || "");
            const filter = {};
            let activeCategory = "";

            if (selected && mongoose.Types.ObjectId.isValid(selected)) {
                filter.category = selected;
                activeCategory = selected;
            }

            const products = await Item.find(filter)
                .populate("category", "name")
                .sort({ createdAt: -1 })
                .lean();

            return res.render("all_product", {
                products,
                categories,
                activeCategory
            });

        } catch (error) {
            console.error("Load shop error:", error);

            return res.render("all_product", {
                products: [],
                categories: [],
                activeCategory: ""
            });
        }
    },

    get_category: async (req, res) => {
        try {

            res.render("category")

        } catch (error) {

        }
    },

    // get_item_details: async (req, res) => {

    //     try {

    //         res.render("more_about")

    //     } catch (error) {

    //     }

    // },

    get_item_details: async (req, res) => {
        try {
            const { id } = req.params;

            // Bad IDs go back to the shop instead of crashing
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.redirect("/all");
            }

            const product = await Item.findById(id)
                .populate("category", "name")
                .lean();

            if (!product) {
                return res.redirect("/all");
            }

            // Up to 4 related items from the same category
            const categoryId = product.category?._id;

            let relatedProducts = categoryId
                ? await Item.find({ category: categoryId, _id: { $ne: product._id } })
                    .sort({ createdAt: -1 })
                    .limit(4)
                    .lean()
                : [];

            // Fewer than 4? Fill the rest with the newest other items
            if (relatedProducts.length < 4) {
                const excludeIds = [product._id, ...relatedProducts.map((p) => p._id)];

                const filler = await Item.find({ _id: { $nin: excludeIds } })
                    .sort({ createdAt: -1 })
                    .limit(4 - relatedProducts.length)
                    .lean();

                relatedProducts = [...relatedProducts, ...filler];
            }

            return res.render("more_about", { product, relatedProducts });

        } catch (error) {
            console.error("Load item details error:", error);
            return res.redirect("/all");
        }
    },

    get_about: async (req, res) => {
        try {
            res.render("about_us")
        } catch (error) {

        }
    },

    get_services: async (req, res) => {
        try {
            const services = await Service.find().sort({ name: 1 }).lean();
            return res.render("services", { services });

        } catch (error) {
            console.error("Load public services error:", error);
            return res.render("services", { services: [] });
        }
    },
}