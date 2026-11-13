
const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: 150
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Choose a category"],
      index: true
    },

    brand: {
      type: String,
      trim: true,
      default: ""
    },

    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
      max: [1000000000, "Price is too large"]
    },

    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [1400, "Description cannot exceed 1400 characters"]
    },

    images: {
      type: [
        {
          url: { type: String, required: true },
          publicId: String
        }
      ],
      validate: {
        validator: (arr) => arr.length >= 1 && arr.length <= 4,
        message: "Upload 1 or 4 images"
      }
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin"
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin"
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

itemSchema.virtual("coverImage").get(function () {
  return this.images?.length ? this.images[0].url : null;
});

itemSchema.index({ name: "text", brand: "text" });

module.exports = mongoose.model("Item", itemSchema);
