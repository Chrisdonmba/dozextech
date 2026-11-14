// const fs = require("fs");
const path = require("path");
const { default: mongoose } = require('mongoose');

const User = require("../model/user");
const Item = require("../model/item");
const Category = require("../model/category");
const Service = require("../model/service");
const Whatsapp = require("../model/whatsapp");
const Social = require("../model/social");
const { uploadToCloud, deleteFromCloud } = require("../middleware/uploadItem");

// Removes files multer already saved when the request fails
const removeUploadedFiles = (files) => {
    if (!files || !files.length) return;

    files.forEach((file) => {
        fs.unlink(file.path, (err) => {
            if (err && err.code !== "ENOENT") {
                console.error("Cleanup failed:", err.message);
            }
        });
    });
};


// Deletes stored images from disk by their filename (publicId)
const deleteStoredImages = (publicIds) => {
    const uploadDir = path.join(__dirname, "../../public/uploads/items");

    publicIds.forEach((publicId) => {
        // path.basename blocks any attempt to escape the uploads folder
        const filePath = path.join(uploadDir, path.basename(publicId));

        fs.unlink(filePath, (err) => {
            if (err && err.code !== "ENOENT") {
                console.error("Could not delete image:", err.message);
            }
        });
    });
};

const NAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9 &()-]*$/;

// Returns an error message, or null when the input is fine
const validateServiceInput = (name, description) => {
    if (!name) return "Enter a service name.";
    if (name.length < 2) return "Service name must be at least 2 characters.";
    if (name.length > 30) return "Service name cannot exceed 30 characters.";
    if (!NAME_PATTERN.test(name)) {
        return "Service name can only contain letters, numbers, spaces, & ( ) and -.";
    }
    if (description.length > 700) return "Description cannot exceed 700 characters.";
    return null;
};

// Turns "0806 384 5161", "+234 806 384 5161" or "2348063845161" into "2348063845161"
const normalizePhone = (value) => {
    let digits = String(value || "").replace(/\D/g, "");

    // Nigerian local format 0XXXXXXXXXX -> 234XXXXXXXXXX
    if (digits.length === 11 && digits.startsWith("0")) {
        digits = "234" + digits.slice(1);
    }

    return digits;
};

const isValidPhone = (digits) => /^\d{10,15}$/.test(digits);

// Turns "@dozextech" or "https://instagram.com/dozextech" into { handle, url }
// Returns { error } when the input is not usable
const buildSocial = (platform, input) => {
    const config = Social.PLATFORMS[platform];
    if (!config) return { error: "Choose a valid platform." };

    const value = String(input || "").trim();
    if (!value) return { error: "Enter a handle or link." };

    // Full link: must be a real http(s) address
    if (/^https?:\/\//i.test(value)) {
        try {
            const parsed = new URL(value);
            if (!["http:", "https:"].includes(parsed.protocol)) {
                return { error: "Enter a valid link." };
            }
            return { handle: value, url: parsed.href };
        } catch (e) {
            return { error: "Enter a valid link." };
        }
    }

    // Handle: letters, numbers, dot, underscore, hyphen
    const username = value.replace(/^@/, "");
    if (!/^[A-Za-z0-9._-]{1,60}$/.test(username)) {
        return { error: "A handle can only contain letters, numbers, dots, underscores and hyphens." };
    }

    return { handle: "@" + username, url: config.base + username };
};

const platformList = () =>
    Object.entries(Social.PLATFORMS).map(([key, p]) => ({ key, label: p.label }));

module.exports = {
    get_dashboard: async (req, res) => {
        try {
            const [productCount, serviceCount, categoryCount] = await Promise.all([
                Item.countDocuments(),
                Service.countDocuments(),
                Category.countDocuments()
            ]);

            return res.render("./adminViews/home", {
                stats: { productCount, serviceCount, categoryCount }
            });

        } catch (error) {
            console.error("Load dashboard error:", error);

            // Still show the page, with zeros
            return res.render("./adminViews/home", {
                stats: { productCount: 0, serviceCount: 0, categoryCount: 0 }
            });
        }
    },

    get_add_item: async (req, res) => {
        try {
            const categories = await Category.find()
                .sort({ type: 1, name: 1 })
                .lean();

            // console.log(categories)

            res.render("./adminViews/add_item", {
                categories
            });

        } catch (error) {
            console.error("Load categories error:", error);
            res.status(500).send("Unable to load categories.");
        }
    },

    get_category: async (req, res) => {
        try {

            const categories = await Category.find().sort({ createdAt: -1 });

            return res.render("./adminViews/categories", {
                categories
            });

        } catch (error) {

            console.error("Get categories error:", error);

            return res.status(500).send("Unable to load categories.");

        }
    },

    addCategory: async (req, res) => {
        try {

            const { name, type } = req.body;

            // Check empty name
            if (!name || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Category name is required."
                });
            }

            // Check duplicate category name
            const existingCategory = await Category.findOne({
                name: name.trim()
            }).collation({
                locale: "en",
                strength: 2
            });

            if (existingCategory) {
                return res.status(409).json({
                    success: false,
                    message: "This category already exists."
                });
            }

            // Create category
            const category = await Category.create({
                name,
                type,
                // description
            });

            return res.status(201).json({
                success: true,
                message: "Category added successfully!",
                category
            });

        } catch (error) {

            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "This category already exists."
                });
            }

            if (error.name === "ValidationError") {
                return res.status(400).json({
                    success: false,
                    message: Object.values(error.errors)
                        .map(err => err.message)
                        .join(", ")
                });
            }

            console.error("Add category error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to add category. Please try again."
            });
        }
    },

    get_edit_category: async (req, res) => {
        try {

            const { id } = req.params;

            // Validate category ID
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).send("Invalid category ID.");
            }

            // Find category
            const category = await Category.findById(id);

            // Check if category exists
            if (!category) {
                return res.status(404).send("Category not found.");
            }

            // Render edit page
            return res.render("./adminViews/edit_category", {
                category
            });

        } catch (error) {

            console.error("Get edit category error:", error);

            return res.status(500).send("Unable to load category.");

        }
    },


    updateCategory: async (req, res) => {
        try {
            const { id } = req.params;
            const { name, type } = req.body;

            if (!name || typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Category name is required.",
                });
            }

            const cleanName = name.trim();

            if (cleanName.length > 30) {
                return res.status(400).json({
                    success: false,
                    message: "Category name cannot exceed 30 characters.",
                });
            }

            if (!["Product", "Service"].includes(type)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category type.",
                });
            }

            // if (
            //     description !== undefined &&
            //     (typeof description !== "string" || description.length > 1400)
            // ) {
            //     return res.status(400).json({
            //         success: false,
            //         message: "Description cannot exceed 1400 characters.",
            //     });
            // }

            if (!/^[0-9a-fA-F]{24}$/.test(id)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID.",
                });
            }

            const category = await Category.findById(id);

            if (!category) {
                return res.status(404).json({
                    success: false,
                    message: "Category not found.",
                });
            }

            // Check duplicate name excluding current category
            const duplicate = await Category.findOne({
                _id: { $ne: id },
                name: cleanName,
            }).collation({ locale: "en", strength: 2 });

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Another category already uses this name.",
                });
            }

            category.name = cleanName;
            category.type = type;
            // category.description = description?.trim() || "";

            await category.save();

            return res.status(200).json({
                success: true,
                message: "Category updated successfully.",
                category,
            });

        } catch (error) {
            console.error("Update category error:", error);

            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "Another category already uses this name.",
                });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to update category.",
            });
        }
    },

    deleteCategory: async (req, res) => {
        try {
            const { id } = req.params;

            if (!/^[0-9a-fA-F]{24}$/.test(id)) {
                return res.status(400).send("Invalid category ID.");
            }

            const category = await Category.findByIdAndDelete(id);

            if (!category) {
                return res.status(404).send("Category not found.");
            }

            return res.redirect("/admin/category");

        } catch (error) {
            console.error("Delete category error:", error);

            return res.status(500).send("Unable to delete category.");
        }
    },

    get_services: async (req, res) => {
        try {
            const services = await Service.find().sort({ name: 1 }).lean();
            return res.render("./adminViews/service", { services });
        } catch (error) {
            console.error("Load services error:", error);
            return res.status(500).send("Unable to load services.");
        }
    },

    add_service: async (req, res) => {
        try {
            const name = String(req.body.name || "").trim();
            const description = String(req.body.description || "").trim();

            const problem = validateServiceInput(name, description);
            if (problem) {
                return res.status(400).json({ success: false, message: problem });
            }

            const service = await Service.create({ name, description });

            return res.status(201).json({
                success: true,
                message: "Service added successfully!",
                service
            });

        } catch (error) {
            console.error("Add service error:", error);

            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "A service with this name already exists."
                });
            }

            if (error.name === "ValidationError") {
                return res.status(400).json({ success: false, message: error.message });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to add service. Please try again."
            });
        }
    },

    get_edit_service: async (req, res) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.redirect("/admin/service");
            }

            const service = await Service.findById(req.params.id).lean();
            if (!service) return res.redirect("/admin/service");

            return res.render("./adminViews/edit_service", { service });

        } catch (error) {
            console.error("Load service error:", error);
            return res.redirect("/admin/service");
        }
    },

    update_service: async (req, res) => {
        try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ success: false, message: "Invalid service." });
            }

            const name = String(req.body.name || "").trim();
            const description = String(req.body.description || "").trim();

            const problem = validateServiceInput(name, description);
            if (problem) {
                return res.status(400).json({ success: false, message: problem });
            }

            const service = await Service.findById(id);
            if (!service) {
                return res.status(404).json({ success: false, message: "Service not found." });
            }

            service.name = name;
            service.description = description;

            // save() runs the pre-validate hook, so the slug updates with the name
            await service.save();

            return res.json({
                success: true,
                message: "Service updated successfully!",
                service
            });

        } catch (error) {
            console.error("Update service error:", error);

            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "A service with this name already exists."
                });
            }

            if (error.name === "ValidationError") {
                return res.status(400).json({ success: false, message: error.message });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to update service. Please try again."
            });
        }
    },

    delete_service: async (req, res) => {
        try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ success: false, message: "Invalid service." });
            }

            const service = await Service.findByIdAndDelete(id);

            if (!service) {
                return res.status(404).json({ success: false, message: "Service not found." });
            }

            return res.json({ success: true, message: "Service deleted successfully." });

        } catch (error) {
            console.error("Delete service error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to delete service. Please try again."
            });
        }
    },


    add_item: async (req, res) => {
        let images = [];

        try {
            const { name, category, brand, description } = req.body;

            // Optional price: empty means "no price". Accepts "90,000" as well as "90000"
            const rawPrice = String(req.body.price ?? "").replace(/[,\s₦]/g, "");
            let price = null;

            if (rawPrice !== "") {
                price = Number(rawPrice);

                if (!Number.isFinite(price) || price < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "Enter a valid price."
                    });
                }
            }

            if (!name || !category || !description) {
                return res.status(400).json({
                    success: false,
                    message: "Please fill in all required fields."
                });
            }

            if (!req.files || req.files.length < 1 || req.files.length > 4) {
                return res.status(400).json({
                    success: false,
                    message: "Please upload 1 to 4 images."
                });
            }

            const categoryExists = await Category.findOne({
                _id: category,
                type: /^product$/i
            });

            if (!categoryExists) {
                return res.status(400).json({
                    success: false,
                    message: "Selected category does not exist."
                });
            }

            // Upload only after all checks pass
            images = await uploadToCloud(req.files);

            const newItem = new Item({
                name,
                category,
                brand: brand || "",
                price,
                description,
                images,
                createdBy: req.admin?._id || req.admin?.id
            });

            await newItem.save();

            return res.status(201).json({
                success: true,
                message: "Item added successfully!",
                item: newItem
            });

        } catch (error) {
            console.error("Add item error:", error);

            // Saving failed: remove what was already uploaded
            if (images.length) {
                await deleteFromCloud(images.map((img) => img.publicId));
            }

            if (error.name === "ValidationError") {
                return res.status(400).json({ success: false, message: error.message });
            }

            if (error.name === "CastError") {
                return res.status(400).json({ success: false, message: "Invalid category selected." });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to add item. Please try again."
            });
        }
    },



    get_products: async (req, res) => {
        try {
            const [products, categories] = await Promise.all([
                Item.find()
                    .populate("category", "name")
                    .sort({ createdAt: -1 })
                    .lean(),

                Category.find({ type: "Product" })
                    .sort({ name: 1 })
                    .lean()
            ]);


            return res.render("./adminViews/products", {
                products,
                categories
            });

        } catch (error) {
            console.error("Error loading products:", error);
            return res.status(500).send("Unable to load products.");
        }
    },

    delete_item: async (req, res) => {
        try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ success: false, message: "Invalid item." });
            }

            const item = await Item.findByIdAndDelete(id);

            if (!item) {
                return res.status(404).json({ success: false, message: "Item not found." });
            }

            // Remove images from Cloudinary. Old items saved before the switch
            // have local /uploads paths, which don't exist in Cloudinary, so skip them.
            const cloudIds = (item.images || [])
                .filter((img) => img.url && img.url.includes("res.cloudinary.com"))
                .map((img) => img.publicId);

            if (cloudIds.length) {
                await deleteFromCloud(cloudIds);
            }

            return res.json({ success: true, message: "Item deleted successfully." });

        } catch (error) {
            console.error("Delete item error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to delete item. Please try again."
            });
        }
    },

    get_edit_item: async (req, res) => {
        try {
            const [item, categories] = await Promise.all([
                Item.findById(req.params.id).lean(),
                Category.find().sort({ name: 1 }).lean()
            ]);

            if (!item) {
                return res.redirect("/admin/products");
            }

            return res.render("./adminViews/edit_item", { item, categories });

        } catch (error) {
            console.error("Get edit item error:", error);
            return res.redirect("/admin/products");
        }
    },

    update_item: async (req, res) => {
        const newFiles = req.files || [];
        let addedImages = [];

        try {
            const { name, category, brand, description } = req.body;

            // Optional price: empty means "no price". Accepts "90,000" as well as "90000"
            const rawPrice = String(req.body.price ?? "").replace(/[,\s₦]/g, "");
            let price = null;

            if (rawPrice !== "") {
                price = Number(rawPrice);

                if (!Number.isFinite(price) || price < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "Enter a valid price."
                    });
                }
            }

            let removeImages = req.body.removeImages || [];
            if (!Array.isArray(removeImages)) removeImages = [removeImages];

            if (!name || !category || !description) {
                return res.status(400).json({
                    success: false,
                    message: "Please fill in all required fields."
                });
            }

            const item = await Item.findById(req.params.id);

            if (!item) {
                return res.status(404).json({ success: false, message: "Item not found." });
            }

            const categoryExists = await Category.findOne({
                _id: category,
                type: /^product$/i
            });

            if (!categoryExists) {
                return res.status(400).json({
                    success: false,
                    message: "Selected category does not exist."
                });
            }

            const keptImages = item.images.filter((img) => !removeImages.includes(img.publicId));
            const removedImages = item.images.filter((img) => removeImages.includes(img.publicId));

            // Check the total before uploading anything
            if (keptImages.length + newFiles.length < 1 || keptImages.length + newFiles.length > 4) {
                return res.status(400).json({
                    success: false,
                    message: "An item must have between 1 and 4 images."
                });
            }

            addedImages = await uploadToCloud(newFiles);

            item.name = name;
            item.category = category;
            item.brand = brand || "";
            item.price = price; // null when left empty
            item.description = description;
            item.images = [...keptImages, ...addedImages];
            item.updatedBy = req.admin?._id || req.admin?.id;

            await item.save();

            // Delete old images only after the database update succeeded
            await deleteFromCloud(removedImages.map((img) => img.publicId));

            return res.json({
                success: true,
                message: "Item updated successfully!",
                item
            });

        } catch (error) {
            console.error("Update item error:", error);

            if (addedImages.length) {
                await deleteFromCloud(addedImages.map((img) => img.publicId));
            }

            if (error.name === "ValidationError") {
                return res.status(400).json({ success: false, message: error.message });
            }

            if (error.name === "CastError") {
                return res.status(400).json({ success: false, message: "Invalid item or category." });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to update item. Please try again."
            });
        }
    },


    get_whatsapp: async (req, res) => {
        try {
            const whatsapp = await Whatsapp.findOne().lean();
            return res.render("./adminViews/whatsapp", { whatsapp });
        } catch (error) {
            console.error("Load WhatsApp error:", error);
            return res.status(500).send("Unable to load WhatsApp number.");
        }
    },

    add_whatsapp: async (req, res) => {
        try {
            const phone = normalizePhone(req.body.phone);

            if (!isValidPhone(phone)) {
                return res.status(400).json({
                    success: false,
                    message: "Enter a valid phone number, for example 08063845161."
                });
            }

            const existing = await Whatsapp.findOne();
            if (existing) {
                return res.status(409).json({
                    success: false,
                    message: "A WhatsApp number already exists. Edit or delete it instead."
                });
            }

            const whatsapp = await Whatsapp.create({
                phone,
                updatedBy: req.admin?._id || req.admin?.id
            });

            return res.status(201).json({
                success: true,
                message: "WhatsApp number added successfully!",
                whatsapp
            });

        } catch (error) {
            console.error("Add WhatsApp error:", error);

            // Two requests at the same moment: the unique index stops the second
            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "A WhatsApp number already exists. Edit or delete it instead."
                });
            }

            if (error.name === "ValidationError") {
                return res.status(400).json({ success: false, message: error.message });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to add number. Please try again."
            });
        }
    },

    update_whatsapp: async (req, res) => {
        try {
            const phone = normalizePhone(req.body.phone);

            if (!isValidPhone(phone)) {
                return res.status(400).json({
                    success: false,
                    message: "Enter a valid phone number, for example 08063845161."
                });
            }

            const whatsapp = await Whatsapp.findOne();
            if (!whatsapp) {
                return res.status(404).json({
                    success: false,
                    message: "No WhatsApp number found. Add one first."
                });
            }

            whatsapp.phone = phone;
            whatsapp.updatedBy = req.admin?._id || req.admin?.id;
            await whatsapp.save();

            return res.json({
                success: true,
                message: "WhatsApp number updated successfully!",
                whatsapp
            });

        } catch (error) {
            console.error("Update WhatsApp error:", error);

            if (error.name === "ValidationError") {
                return res.status(400).json({ success: false, message: error.message });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to update number. Please try again."
            });
        }
    },

    delete_whatsapp: async (req, res) => {
        try {
            const deleted = await Whatsapp.findOneAndDelete();

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: "No WhatsApp number to delete."
                });
            }

            return res.json({
                success: true,
                message: "WhatsApp number deleted successfully."
            });

        } catch (error) {
            console.error("Delete WhatsApp error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to delete number. Please try again."
            });
        }
    },

    get_social: async (req, res) => {
        try {
            const socials = await Social.find().sort({ createdAt: 1 }).lean();
            const used = socials.map((s) => s.platform);

            return res.render("./adminViews/social", {
                socials,
                platforms: platformList(),
                used,
                labels: Object.fromEntries(
                    Object.entries(Social.PLATFORMS).map(([k, p]) => [k, p.label])
                )
            });
        } catch (error) {
            console.error("Load social error:", error);
            return res.status(500).send("Unable to load social media handles.");
        }
    },

    add_social: async (req, res) => {
        try {
            const platform = String(req.body.platform || "").toLowerCase();
            const built = buildSocial(platform, req.body.handle);

            if (built.error) {
                return res.status(400).json({ success: false, message: built.error });
            }

            const exists = await Social.findOne({ platform });
            if (exists) {
                return res.status(409).json({
                    success: false,
                    message: `${Social.PLATFORMS[platform].label} has already been added. Edit it instead.`
                });
            }

            const social = await Social.create({
                platform,
                handle: built.handle,
                url: built.url,
                updatedBy: req.admin?._id || req.admin?.id
            });

            return res.status(201).json({
                success: true,
                message: "Social media handle added successfully!",
                social
            });

        } catch (error) {
            console.error("Add social error:", error);

            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "This platform has already been added. Edit it instead."
                });
            }

            if (error.name === "ValidationError") {
                return res.status(400).json({ success: false, message: error.message });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to add handle. Please try again."
            });
        }
    },

    get_edit_social: async (req, res) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.redirect("/admin/social");
            }

            const social = await Social.findById(req.params.id).lean();
            if (!social) return res.redirect("/admin/social");

            return res.render("./adminViews/edit_social", {
                social,
                label: Social.PLATFORMS[social.platform]?.label || social.platform
            });

        } catch (error) {
            console.error("Load social error:", error);
            return res.redirect("/admin/social");
        }
    },

    update_social: async (req, res) => {
        try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ success: false, message: "Invalid handle." });
            }

            const social = await Social.findById(id);
            if (!social) {
                return res.status(404).json({ success: false, message: "Handle not found." });
            }

            // The platform cannot be changed, only the handle or link
            const built = buildSocial(social.platform, req.body.handle);
            if (built.error) {
                return res.status(400).json({ success: false, message: built.error });
            }

            social.handle = built.handle;
            social.url = built.url;
            social.updatedBy = req.admin?._id || req.admin?.id;
            await social.save();

            return res.json({
                success: true,
                message: "Social media handle updated successfully!",
                social
            });

        } catch (error) {
            console.error("Update social error:", error);

            if (error.name === "ValidationError") {
                return res.status(400).json({ success: false, message: error.message });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to update handle. Please try again."
            });
        }
    },

    delete_social: async (req, res) => {
        try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ success: false, message: "Invalid handle." });
            }

            const deleted = await Social.findByIdAndDelete(id);
            if (!deleted) {
                return res.status(404).json({ success: false, message: "Handle not found." });
            }

            return res.json({ success: true, message: "Social media handle deleted." });

        } catch (error) {
            console.error("Delete social error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to delete handle. Please try again."
            });
        }
    },


    adminLogout: (req, res) => {
        res.clearCookie("jwt", {
            ...cookieOptions,
        });

        return res.redirect("/");
    },

}