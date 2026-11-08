const jwt = require("jsonwebtoken");
const User = require("../model/user");

const checkAdmin = async (req, res, next) => {

    const token = req.cookies?.jwt;

    if (!token) {
        return res.redirect("/");
    }

    try {

        const decodedToken = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                issuer: "admin-dashboard",
                audience: "admin-users"
            }
        );

        const user = await User.findOne({
            _id: decodedToken.id,
            role: { $in: ["admin", "superadmin"] },
            isActive: true
        });

        // Verify account and role
        if (!user || user.role !== decodedToken.role) {

            res.clearCookie("jwt", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                path: "/"
            });

            return res.redirect("/");
        }

        // Store authenticated admin
        req.admin = user._id;
        req.adminUser = user;

        res.locals._admin = user;
        res.locals._user = null;

        return next();

    } catch (error) {

        console.error("Admin authentication error:", error.message);

        res.clearCookie("jwt", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/"
        });

        return res.redirect("/");
    }
};

module.exports = { checkAdmin };