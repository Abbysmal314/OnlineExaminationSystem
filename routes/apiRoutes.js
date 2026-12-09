const express = require("express");

const authRoutes = require("./api/authRoutes");

const userRoutes = require("./api/userRoutes");
const questionRoutes = require("./api/questionRoutes");
const quizRoutes = require("./api/quizRoutes");
const attemptRoutes = require("./api/attemptRoutes");
const quizAttemptRoutes = require("./api/quizAttemptRoutes");

const { requireAuth, requireRole } =
    require("../middleware/authMiddleware");

const router = express.Router();

// Public login route.
router.use("/auth", authRoutes);

// Everything below requires a valid JWT.
router.use(requireAuth);

// Administrators manage user records.
router.use("/users", requireRole("admin"), userRoutes);

// Instructors and administrators manage questions.
router.use(
    "/questions",
    requireRole("instructor", "admin"),
    questionRoutes
);

// Quiz routes contain both read and management operations.
// Individual write operations will check instructor/admin roles.
router.use("/quizzes", quizRoutes);

// Only students can start an examination.
router.use(
    "/quizzes",
    requireRole("student"),
    quizAttemptRoutes
);

// Attempt routes must check ownership inside the route handlers.
router.use("/attempts", attemptRoutes);

module.exports = router;