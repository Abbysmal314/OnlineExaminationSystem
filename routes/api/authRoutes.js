
const express = require("express");
const jwt = require("jsonwebtoken");
const { body } = require("express-validator");

const { AppDataSource } = require("../../config/data-source");
const User = require("../../entities/User");

const asyncHandler = require("../../middleware/asyncHandler");
const validateRequest = require("../../middleware/validateRequest");
const { verifyPassword } = require("../../utils/passwordUtils");

const router = express.Router();

function userRepository() {
    return AppDataSource.getRepository(User);
}

// POST /api/auth/login
router.post(
    "/login",

    body("username")
        .trim()
        .notEmpty()
        .withMessage("Username is required."),

    body("password")
        .notEmpty()
        .withMessage("Password is required."),

    validateRequest,

    asyncHandler(async (req, res) => {
        const { username, password } = req.body;

        const user = await userRepository().findOneBy({
            username: username
        });

        // Use the same message for unknown usernames and incorrect passwords.
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        const passwordIsValid = await verifyPassword(
            password,
            user.passwordHash
        );

        if (!passwordIsValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        // Create a signed JWT.
        const token = jwt.sign(
            {
                username: user.username,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                subject: String(user.id),
                expiresIn: process.env.JWT_EXPIRES_IN || "1h"
            }
        );

        // Never return the password hash.
        res.status(200).json({
            success: true,
            message: "Login successful.",
            token: token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });
    })
);

module.exports = router;
