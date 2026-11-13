const route = require("express").Router();
const adminCont = require("../controllers/adminCont");
const { checkAdmin } = require("../middleware/authmiddlewares");
const uploadItemImages = require("../middleware/uploadItem");


// Wraps multer so upload errors come back as JSON instead of an HTML error page
const handleItemUpload = (req, res, next) => {
    uploadItemImages.array("images", 4)(req, res, (err) => {
        if (err) {
            const message =
                err.code === "LIMIT_FILE_SIZE"
                    ? "Each image must be 5MB or less."
                    : err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT"
                    ? "You can upload a maximum of 4 images."
                    : err.message;

            return res.status(400).json({ success: false, message });
        }
        next();
    });
};

// Protect all routes registered below this line
route.use(checkAdmin);

route.get("/dashboard", adminCont.get_dashboard);

route.get("/category", adminCont.get_category);
route.get("/edit-category/:id", adminCont.get_edit_category);

// Category operations
route.post("/add-category", adminCont.addCategory);
route.put("/update-category/:id", adminCont.updateCategory);
route.post("/delete-category/:id", adminCont.deleteCategory);
// route.delete("/delete-category/:id", checkAdmin, adminCont.deleteCategory);

// Service operations
route.get("/service", adminCont.get_services);
route.post("/add-service", adminCont.add_service);
route.get("/edit-service/:id", adminCont.get_edit_service);
route.put("/update-service/:id", adminCont.update_service);
route.delete("/delete-service/:id", adminCont.delete_service);

// Item operations
// Add item
route.get("/add-item", adminCont.get_add_item);
route.post("/add-items", handleItemUpload, adminCont.add_item);
route.get("/edit-item/:id", adminCont.get_edit_item);
route.put("/update-item/:id", handleItemUpload, adminCont.update_item);


// Products operations
route.get("/products", adminCont.get_products);

route.delete("/delete-item/:id", adminCont.delete_item);



// WhatsApp number (only one allowed)
route.get("/whatsapp", adminCont.get_whatsapp);
route.post("/whatsapp", adminCont.add_whatsapp);
route.put("/whatsapp", adminCont.update_whatsapp);
route.delete("/whatsapp", adminCont.delete_whatsapp);


// Social media handles
route.get("/social", adminCont.get_social);
route.post("/add-social", adminCont.add_social);
route.get("/edit-social/:id", adminCont.get_edit_social);
route.put("/update-social/:id", adminCont.update_social);
route.delete("/delete-social/:id", adminCont.delete_social);



route.get("/logout", adminCont.adminLogout);
module.exports = route;