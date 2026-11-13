const mongoose = require("mongoose");

// key -> label and the base address used to build a link from a handle
const PLATFORMS = {
    facebook:  { label: "Facebook",    base: "https://facebook.com/" },
    instagram: { label: "Instagram",   base: "https://instagram.com/" },
    x:         { label: "X (Twitter)", base: "https://x.com/" },
    tiktok:    { label: "TikTok",      base: "https://tiktok.com/@" },
    youtube:   { label: "YouTube",     base: "https://youtube.com/@" },
    linkedin:  { label: "LinkedIn",    base: "https://linkedin.com/company/" },
    telegram:  { label: "Telegram",    base: "https://t.me/" },
    snapchat:  { label: "Snapchat",    base: "https://snapchat.com/add/" }
};

const socialSchema = new mongoose.Schema(
    {
        platform: {
            type: String,
            required: [true, "Choose a platform"],
            enum: {
                values: Object.keys(PLATFORMS),
                message: "Unsupported platform"
            },
            unique: true // one entry per platform
        },

        // What the admin typed, shown in the admin table (e.g. @dozextech)
        handle: {
            type: String,
            required: [true, "Handle is required"],
            trim: true,
            maxlength: 200
        },

        // Full link used on the website
        url: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },

        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" }
    },
    { timestamps: true }
);

const Social = mongoose.model("Social", socialSchema);
Social.PLATFORMS = PLATFORMS;

module.exports = Social;