const express = require("express");
const authRoutes = require("./authRoutes");
const userRoutes = require("./userRoutes");
const questionRoutes = require("./questionRoutes");
const quizRoutes = require("./quizRoutes");
const attemptRoutes = require("./attemptRoutes");
const quizAttemptRoutes = require("./quizAttemptRoutes");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

// Public authentication endpoint.
router.use("/auth", authRoutes);

// Every API endpoint below this point requires a valid JWT.
router.use(requireAuth);

router.use("/users", requireRole("admin"), userRoutes);
router.use("/questions", requireRole("instructor", "admin"), questionRoutes);

// Mount the specific student attempt-start endpoint before the general quiz routes.
// The student-only role check is applied to the POST route inside quizAttemptRoutes.
router.use("/quizzes", quizAttemptRoutes);
router.use("/quizzes", quizRoutes);

// Individual attempt routes enforce ownership with requireAttemptAccess.
router.use("/attempts", attemptRoutes);

module.exports = router;
