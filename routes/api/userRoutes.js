
const express = require("express");
const { body, param } = require("express-validator");

const AppDataSource = require("../../config/data-source");
const asyncHandler = require("../../middleware/asyncHandler");
const validateRequest = require("../../middleware/validateRequest");

const router = express.Router();

const userRepository = () =>
    AppDataSource.getRepository("User");

// Fields that are safe to return in API responses.
// Never return passwordHash to the client.
function publicUser(user) {
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
    };
}

// GET /api/users
// Retrieve all users
router.get(
    "/",
    asyncHandler(async (req, res) => {
        const users = await userRepository().find({
            order: {
                id: "ASC"
            }
        });

        res.status(200).json({
            success: true,
            count: users.length,
            data: users.map(publicUser)
        });
    })
);

// GET /api/users/:id
// Retrieve one user
router.get(
    "/:id",
    param("id").isInt({ min: 1 }),
    validateRequest,
    asyncHandler(async (req, res) => {
        const user = await userRepository().findOneBy({
            id: Number(req.params.id)
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        res.status(200).json({
            success: true,
            data: publicUser(user)
        });
    })
);

// POST /api/users
// Create a user
router.post(
    "/",
    [
        body("username")
            .trim()
            .isLength({ min: 3, max: 50 })
            .withMessage("Username must be between 3 and 50 characters."),

        body("email")
            .trim()
            .isEmail()
            .withMessage("Please enter a valid email address."),

        body("role")
            .optional()
            .isIn(["student", "instructor", "admin"])
            .withMessage("Invalid user role.")
    ],
    validateRequest,
    asyncHandler(async (req, res) => {
        const repository = userRepository();

        const user = repository.create({
            username: req.body.username,
            email: req.body.email,
            role: req.body.role || "student",
            passwordHash: null
        });

        const savedUser = await repository.save(user);

        res.status(201).json({
            success: true,
            message: "User created successfully.",
            data: publicUser(savedUser)
        });
    })
);

// PUT /api/users/:id
// Update a user
router.put(
    "/:id",
    [
        param("id").isInt({ min: 1 }),

        body("username")
            .trim()
            .isLength({ min: 3, max: 50 })
            .withMessage("Username must be between 3 and 50 characters."),

        body("email")
            .trim()
            .isEmail()
            .withMessage("Please enter a valid email address."),

        body("role")
            .isIn(["student", "instructor", "admin"])
            .withMessage("Invalid user role.")
    ],
    validateRequest,
    asyncHandler(async (req, res) => {
        const repository = userRepository();

        const user = await repository.findOneBy({
            id: Number(req.params.id)
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        user.username = req.body.username;
        user.email = req.body.email;
        user.role = req.body.role;

        const updatedUser = await repository.save(user);

        res.status(200).json({
            success: true,
            message: "User updated successfully.",
            data: publicUser(updatedUser)
        });
    })
);

// DELETE /api/users/:id
// Delete a user
router.delete(
    "/:id",
    param("id").isInt({ min: 1 }),
    validateRequest,
    asyncHandler(async (req, res) => {
        const repository = userRepository();

        const user = await repository.findOneBy({
            id: Number(req.params.id)
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        await repository.remove(user);

        res.status(200).json({
            success: true,
            message: "User deleted successfully."
        });
    })
);

module.exports = router;