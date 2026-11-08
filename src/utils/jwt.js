const jwt = require("jsonwebtoken");

// Cookie configuration
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",   
    path: "/",
};

// Generate JWT
const generateToken = (user, remember = false) => {
    return jwt.sign(
        {
            id: user._id.toString(),
            role: user.role,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: remember ? "7d" : "2h",
            issuer: "admin-dashboard",
            audience: "admin-users",
        }
    );
};

module.exports = {
    cookieOptions,
    generateToken,
};