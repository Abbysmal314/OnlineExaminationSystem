
const express = require("express");
const { body, param } = require("express-validator");

const AppDataSource = require("../../config/data-source");
const asyncHandler = require("../../middleware/asyncHandler");
const validateRequest = require("../../middleware/validateRequest");

const router = express.Router();

const attemptRepository = () =>
    AppDataSource.getRepository("Attempt");

const userRepository = () =>
    AppDataSource.getRepository("User");

const quizRepository = () =>
    AppDataSource.getRepository("Quiz");

// POST /api/quizzes/:quizId/attempts
// Start an examination attempt
router.post(
    "/:quizId/attempts",
    [
        param("quizId").isInt({ min: 1 }),
        body("studentId").isInt({ min: 1 })
    ],
    validateRequest,
    asyncHandler(async (req, res) => {
        const quiz = await quizRepository().findOneBy({
            id: Number(req.params.quizId)
        });
        
        if (Number(studentId) !== Number(req.user.id)) {
    return res.status(403).json({
        success: false,
        message: "You can only start examinations for your own account."
    });
}

        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: "Quiz not found."
            });
        }

        if (quiz.status !== "published") {
            return res.status(400).json({
                success: false,
                message: "This quiz is not available for attempts."
            });
        }

        const student = await userRepository().findOneBy({
            id: Number(req.body.studentId)
        });

        if (!student || student.role !== "student") {
            return res.status(400).json({
                success: false,
                message: "A valid student account is required."
            });
        }

        const now = new Date();

        if (quiz.availableFrom && now < new Date(quiz.availableFrom)) {
            return res.status(400).json({
                success: false,
                message: "This quiz is not available yet."
            });
        }

        if (quiz.availableUntil && now > new Date(quiz.availableUntil)) {
            return res.status(400).json({
                success: false,
                message: "The availability period for this quiz has ended."
            });
        }

        const attempt = attemptRepository().create({
            student: student,
            quiz: quiz,
            status: "in_progress"
        });

        const savedAttempt = await attemptRepository().save(attempt);

        res.status(201).json({
            success: true,
            message: "Examination attempt started successfully.",
            data: {
                id: savedAttempt.id,
                status: savedAttempt.status,
                studentId: student.id,
                quizId: quiz.id,
                startedAt: savedAttempt.startedAt
            }
        });
    })
);

module.exports = router;
