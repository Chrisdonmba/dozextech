const mongoose = require("mongoose");

const whatsappSchema = new mongoose.Schema(
    {
        // Fixed value + unique index = the database allows only one document
        singleton: {
            type: String,
            default: "main",
            unique: true,
            immutable: true
        },

        // Digits only, with country code and no "+" (the format wa.me needs)
        phone: {
            type: String,
            required: [true, "Phone number is required"],
            trim: true,
            match: [/^\d{10,15}$/, "Enter a valid phone number"]
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Admin"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Whatsapp", whatsappSchema);