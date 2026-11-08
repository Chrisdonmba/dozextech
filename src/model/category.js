
const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Category name is required"],
            trim: true,
            minlength: [2, "Category name must be at least 2 characters"],
            maxlength: [30, "Category name cannot exceed 30 characters"],
            match: [
                /^[a-zA-Z0-9][a-zA-Z0-9 &()-]*$/,
                "Category name contains invalid characters"
            ]
        },

        slug: {
            type: String,
            unique: true,
            lowercase: true,
            trim: true
        },

        type: {
            type: String,
            required: [true, "Category type is required"],
            enum: {
                values: ["Product"],
                message: "Category type must be Product"
            },
            default: "Product"
        },

        // description: {
        //     type: String,
        //     trim: true,
        //     maxlength: [700, "Description cannot exceed 700 characters"],
        //     default: ""
        // }
    },
    {
        timestamps: true
    }
);


// Prevent duplicate category names regardless of capitalization
categorySchema.index(
    { name: 1 },
    {
        unique: true,
        collation: {
            locale: "en",
            strength: 2
        }
    }
);


// Generate slug automatically
categorySchema.pre("validate", function () {

    if (this.isModified("name") && this.name) {

        this.slug = this.name
            .toLowerCase()
            .replace(/&/g, "and")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");

    }

});


module.exports = mongoose.model("Category", categorySchema);
