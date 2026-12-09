
const express = require("express");

const userRoutes = require("./api/userRoutes");
const questionRoutes = require("./api/questionRoutes");
const quizRoutes = require("./api/quizRoutes");
const attemptRoutes = require("./api/attemptRoutes");
const quizAttemptRoutes = require("./api/quizAttemptRoutes");

const router = express.Router();

// User endpoints
router.use("/users", userRoutes);

// Question endpoints
router.use("/questions", questionRoutes);

// Quiz endpoints
router.use("/quizzes", quizRoutes);

// Start an attempt for a quiz
router.use("/quizzes", quizAttemptRoutes);

// Examination attempt and answer endpoints
router.use("/attempts", attemptRoutes);

module.exports = router;
