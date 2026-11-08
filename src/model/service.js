
const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Service name is required"],
            trim: true,
            minlength: [2, "Service name must be at least 2 characters"],
            maxlength: [30, "Service name cannot exceed 30 characters"],
            match: [
                /^[a-zA-Z0-9][a-zA-Z0-9 &()-]*$/,
                "Service name contains invalid characters"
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
            required: [true, "Service type is required"],
            enum: {
                values: ["Service"],
                message: "Service type must be Service"
            },
            default: "Service"
        },

        description: {
            type: String,
            trim: true,
            maxlength: [700, "Description cannot exceed 700 characters"],
            default: ""
        }
    },
    {
        timestamps: true
    }
);


// Prevent duplicate service names regardless of capitalization
serviceSchema.index(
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
serviceSchema.pre("validate", function () {

    if (this.isModified("name") && this.name) {

        this.slug = this.name
            .toLowerCase()
            .replace(/&/g, "and")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");

    }

});


module.exports = mongoose.model("Service", serviceSchema);
