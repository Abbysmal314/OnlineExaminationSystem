
const express = require("express");
const { body, param } = require("express-validator");
const requireAttemptAccess =
    require("../../middleware/attemptAccess");

const { requireRole } =
    require("../../middleware/authMiddleware");
const AppDataSource = require("../../config/data-source");
const asyncHandler = require("../../middleware/asyncHandler");
const validateRequest = require("../../middleware/validateRequest");

const router = express.Router();

const attemptRepository = () =>
    AppDataSource.getRepository("Attempt");

const answerRepository = () =>
    AppDataSource.getRepository("Answer");

const userRepository = () =>
    AppDataSource.getRepository("User");

const quizRepository = () =>
    AppDataSource.getRepository("Quiz");

const quizQuestionRepository = () =>
    AppDataSource.getRepository("QuizQuestion");

// Return an attempt without exposing correct answers.
function publicAttempt(attempt) {
    return {
        id: attempt.id,
        status: attempt.status,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,

        // Only return the score after results are released.
        score: attempt.resultReleased ? attempt.score : null,
        resultReleased: attempt.resultReleased,

        student: attempt.student ? {
            id: attempt.student.id,
            username: attempt.student.username
        } : null,

        quiz: attempt.quiz ? {
            id: attempt.quiz.id,
            title: attempt.quiz.title
        } : null,

        answers: (attempt.answers || []).map(answer => ({
            id: answer.id,
            response: answer.response,
            question: answer.question ? {
                id: answer.question.id,
                prompt: answer.question.prompt
            } : null
        }))
    };
}

// GET /api/attempts
// Retrieve all examination attempts
router.get(
    "/",
    requireAttemptAccess,
    requireRole("instructor", "admin"),
    asyncHandler(async (req, res) => {
        const attempts = await attemptRepository().find({
            relations: {
                student: true,
                quiz: true,
                answers: {
                    question: true
                }
            },
            order: {
                id: "ASC"
            }
        });

        res.status(200).json({
            success: true,
            count: attempts.length,
            data: attempts.map(publicAttempt)
        });
    })
);

// GET /api/attempts/:id
// Retrieve one examination attempt
router.get(
    "/:id",
    param("id").isInt({ min: 1 }),
    validateRequest,
    requireAttemptAccess,
    asyncHandler(async (req, res) => {
        const attempt = await attemptRepository().findOne({
            where: {
                id: Number(req.params.id)
            },
            relations: {
                student: true,
                quiz: true,
                answers: {
                    question: true
                }
            }
        });

        if (!attempt) {
            return res.status(404).json({
                success: false,
                message: "Examination attempt not found."
            });
        }

        res.status(200).json({
            success: true,
            data: publicAttempt(attempt)
        });
    })
);

// POST /api/attempts/:attemptId/answers
// Submit an answer to a question
router.post(
    "/:attemptId/answers",
    [
        param("attemptId").isInt({ min: 1 }),

        body("questionId")
            .isInt({ min: 1 })
            .withMessage("A valid question ID is required."),

        body("response")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("An answer is required.")
    ],
    requireAttemptAccess,
    validateRequest,
    asyncHandler(async (req, res) => {
        const attempt = await attemptRepository().findOne({
            where: {
                id: Number(req.params.attemptId)
            },
            relations: {
                quiz: true
            }
        });

        if (!attempt) {
            return res.status(404).json({
                success: false,
                message: "Examination attempt not found."
            });
        }

        if (attempt.status !== "in_progress") {
            return res.status(400).json({
                success: false,
                message: "Answers cannot be changed because this attempt is not in progress."
            });
        }

        const questionAssignment =
            await quizQuestionRepository().findOne({
                where: {
                    quiz: {
                        id: attempt.quiz.id
                    },
                    question: {
                        id: Number(req.body.questionId)
                    }
                },
                relations: {
                    question: true
                }
            });

        if (!questionAssignment) {
            return res.status(400).json({
                success: false,
                message: "This question does not belong to the selected quiz."
            });
        }

        const existingAnswer = await answerRepository().findOne({
            where: {
                attempt: {
                    id: attempt.id
                },
                question: {
                    id: Number(req.body.questionId)
                }
            }
        });

        if (existingAnswer) {
            return res.status(409).json({
                success: false,
                message: "An answer for this question has already been submitted."
            });
        }

        const answer = answerRepository().create({
            attempt: attempt,
            question: questionAssignment.question,
            response: req.body.response
        });

        const savedAnswer = await answerRepository().save(answer);

        res.status(201).json({
            success: true,
            message: "Answer saved successfully.",
            data: {
                id: savedAnswer.id,
                attemptId: attempt.id,
                questionId: questionAssignment.question.id,
                response: savedAnswer.response
            }
        });
    })
);


// POST /api/attempts/:id/submit
// Submit an examination attempt
router.post(
    "/:id/submit",
    param("id").isInt({ min: 1 }),
    validateRequest,
    asyncHandler(async (req, res) => {
        const repository = attemptRepository();

        const attempt = await repository.findOneBy({
            id: Number(req.params.id)
        });

        if (!attempt) {
            return res.status(404).json({
                success: false,
                message: "Examination attempt not found."
            });
        }

        if (attempt.status !== "in_progress") {
            return res.status(400).json({
                success: false,
                message: "This examination attempt has already been submitted."
            });
        }

        attempt.status = "submitted";
        attempt.submittedAt = new Date();

        const savedAttempt = await repository.save(attempt);

        res.status(200).json({
            success: true,
            message: "Examination submitted successfully.",
            data: {
                id: savedAttempt.id,
                status: savedAttempt.status,
                submittedAt: savedAttempt.submittedAt
            }
        });
    })
);


// GET /api/attempts/:attemptId/answers
// Retrieve answers for an attempt
router.get(
    "/:attemptId/answers",
    param("attemptId").isInt({ min: 1 }),
    validateRequest,
    requireAttemptAccess,
    asyncHandler(async (req, res) => {
        const attempt = await attemptRepository().findOneBy({
            id: Number(req.params.attemptId)
        });

        if (!attempt) {
            return res.status(404).json({
                success: false,
                message: "Examination attempt not found."
            });
        }

        const answers = await answerRepository().find({
            where: {
                attempt: {
                    id: attempt.id
                }
            },
            relations: {
                question: true
            },
            order: {
                id: "ASC"
            }
        });

        res.status(200).json({
            success: true,
            count: answers.length,
            data: answers.map(answer => ({
                id: answer.id,
                response: answer.response,
                question: answer.question ? {
                    id: answer.question.id,
                    prompt: answer.question.prompt
                } : null
            }))
        });
    })
);

module.exports = router;