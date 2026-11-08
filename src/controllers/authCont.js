const User = require("../model/user");
const { generateToken, cookieOptions } = require("../utils/jwt");




module.exports = {


    get_login: async (req, res) => {
        try {
            res.render('login')
        } catch (error) {

        }
    },


    adminSignup: async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validate required fields
        if (!name || !email || !password ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required.",
            });
        }

        const cleanName = String(name).trim();
        const cleanEmail = String(email).trim().toLowerCase();

        if (cleanName.length < 2 || cleanName.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Name must be between 2 and 80 characters.",
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address.",
            });
        }

        if (typeof password !== "string" || password.length < 8 || password.length > 12) {
            return res.status(400).json({
                success: false,
                message: "Password must contain between 8 and 12 characters.",
            });
        }

        

        // Only allow the first admin account to register.
        // const existingAdmin = await User.exists({
        //     role: { $in: ["admin", "superadmin"] },
        // });

        // if (existingAdmin) {
        //     return res.status(403).json({
        //         success: false,
        //         message: "Admin registration is closed.",
        //     });
        // }

        // Check duplicate email
        const existingUser = await User.findOne({ email: cleanEmail });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Unable to create this admin account.",
            });
        }

        // Never accept role from frontend.
        const newAdmin = await User.create({
            name: cleanName,
            email: cleanEmail,
            password,
            role: "admin",
            isActive: true,
        });

        return res.status(201).json({
            success: true,
            message: "Admin account created successfully. You can now sign in.",
            admin: {
                id: newAdmin._id,
                name: newAdmin.name,
                email: newAdmin.email,
                role: newAdmin.role,
            },
        });

    } catch (error) {
        console.error("Admin signup error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Unable to create this admin account.",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Something went wrong. Please try again.",
        });
    }
    },


    adminLogin: async (req, res) => {
    try {
        const { email, password, remember } = req.body;
        

        // Validate input
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            password.length > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email and password."
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        // Find admin account
        const admin = await User.findOne({
            email: cleanEmail,
            role: { $in: ["admin", "superadmin"] }
        }).select("+password");

        // Check account existence
        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Check account status
        if (!admin.isActive) {
            return res.status(403).json({
                success: false,
                message: "This account is currently disabled."
            });
        }

        // Compare password
        const passwordMatch = await admin.comparePassword(password);

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Update last login
        admin.lastLogin = new Date();
        await admin.save();

        // Remember device
        const rememberMe = remember === true;

        // Generate JWT
        const token = generateToken(admin, rememberMe);

        // Set authentication cookie
        res.cookie("jwt", token, {
            ...cookieOptions,
            maxAge: rememberMe
                ? 7 * 24 * 60 * 60 * 1000
                : undefined
        });

        // Successful login
        return res.status(200).json({
            success: true,
            message: "Login successful! Redirecting to dashboard...",
            redirect: "/admin/dashboard",
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role
            }
        });

    } catch (error) {
        console.error("Admin login error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong. Please try again later."
        });
    }
    },


// ======================================
// ADMIN LOGOUT
// ======================================

//     adminLogout: (req, res) => {
//     res.clearCookie("jwt", {
//         ...cookieOptions,
//     });

//     return res.redirect("/");
// },


}


