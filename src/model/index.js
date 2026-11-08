module.exports = {
  Admin: require("./Admin"),
  Category: require("./Category"),
  Item: require("./Item"),
};


const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: [true, "Name is required"], 
      trim: true, 
      maxlength: 150 
    },

    // sku: { 
    //   type: String, 
    //   required: [true, "SKU is required"], 
    //   unique: true, 
    //   uppercase: true, 
    //   trim: true 
    // },

    category: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "Category", 
      required: [true, "Choose a category"], 
      index: true 
    },

    brand: { 
      type: String, trim: true, default: "" },
      description: { 
      type: String, 
      required: [true, "Description is required"], 
      trim: true 
    },

    description: {
          type: String,
          trim: true,
          maxlength: [700, "Description cannot exceed 700 characters"],
          default: ""
    },

    // retailPrice: { 
    //   type: Number, 
    //   required: [true, "Retail price is required"], 
    //   min: 0 
    // },

    // wholesalePrice: { 
    //   type: Number, 
    //   min: 0, 
    //   default: 0 
    // },

    // null for services. For products the controller checks it is a number (see pre-validate below)
    // stock: { 
    //   type: Number, 
    //   min: 0, 
    //   default: null 
    // },

    // soldThrough: {
    //   type: [{ type: String, enum: ["Retail", "Wholesale", "Contract"] }],
    //   default: ["Retail"],
    // },

    // 3 or 4 images, first one is the cover. "url" is the public path, e.g. /uploads/abc.jpg
    images: {
      type: [{ url: { type: String, required: true }, publicId: String }],
      validate: {
        validator: (arr) => arr.length >= 3 && arr.length <= 4,
        message: "Upload 3 or 4 images",
      },
    },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Status label used by the products table and dashboard
// itemSchema.virtual("status").get(function () {
//   if (this.stock === null || this.stock === undefined) return "Service";
//   if (this.stock === 0) return "Out of stock";
//   if (this.stock < 10) return "Low stock";
//   return "In stock";
// });

itemSchema.virtual("coverImage").get(function () {
  return this.images && this.images.length ? this.images[0].url : null;
});

// Products need a stock number, services must not have one
// itemSchema.pre("validate", async function (next) {
//   const Category = mongoose.model("Category");
//   const cat = await Category.findById(this.category).select("type");
//   if (!cat) return next(new Error("Category does not exist"));
//   if (cat.type === "Service") this.stock = null;
//   else if (this.stock === null || this.stock === undefined) this.invalidate("stock", "Stock quantity is required for products");
//   next();
// });

itemSchema.index({ name: "text",  brand: "text" });

module.exports = mongoose.model("Item", itemSchema);
