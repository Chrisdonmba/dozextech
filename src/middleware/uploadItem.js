const { default: mongoose } = require('mongoose');

const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Multer keeps the files in memory instead of saving them to disk
const uploadItemImages = multer({
    storage: multer.memoryStorage(),
    fileFilter: (req, file, cb) => {
        const allowed = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, PNG and WEBP images are allowed."));
        }
    },
    limits: {
        files: 4,
        fileSize: 5 * 1024 * 1024
    }
});

// Sends multer's in-memory files to Cloudinary, returns [{ url, publicId }]
const uploadToCloud = (files = []) =>
    Promise.all(
        files.map(
            (file) =>
                new Promise((resolve, reject) => {
                    cloudinary.uploader
                        .upload_stream({ folder: "items" }, (error, result) => {
                            if (error) return reject(error);
                            resolve({
                                url: result.secure_url,
                                publicId: result.public_id
                            });
                        })
                        .end(file.buffer);
                })
        )
    );

// Deletes images from Cloudinary by publicId
const deleteFromCloud = (publicIds = []) =>
    Promise.all(
        publicIds.map((id) =>
            cloudinary.uploader
                .destroy(id)
                .catch((err) => console.error("Cloud delete failed:", err.message))
        )
    );

module.exports = uploadItemImages;
module.exports.uploadToCloud = uploadToCloud;
module.exports.deleteFromCloud = deleteFromCloud;