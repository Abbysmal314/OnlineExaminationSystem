
const express = require("express");
const { body, param } = require("express-validator");
const { requireRole } = require("../../middleware/authMiddleware");
const AppDataSource = require("../../config/data-source");
const asyncHandler = require("../../middleware/asyncHandler");
const validateRequest = require("../../middleware/validateRequest");

const router = express.Router();

const quizRepository = () =>
    AppDataSource.getRepository("Quiz");

const userRepository = () =>
    AppDataSource.getRepository("User");

const questionRepository = () =>
    AppDataSource.getRepository("Question");

const quizQuestionRepository = () =>
    AppDataSource.getRepository("QuizQuestion");

// Prepare a quiz response without exposing correct answers.
function publicQuiz(quiz) {
    return {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        status: quiz.status,
        durationMinutes: quiz.durationMinutes,
        availableFrom: quiz.availableFrom,
        availableUntil: quiz.availableUntil,
        createdAt: quiz.createdAt,

        instructor: quiz.instructor ? {
            id: quiz.instructor.id,
            username: quiz.instructor.username
        } : null,

        questions: (quiz.quizQuestions || []).map(item => ({
            id: item.id,
            questionOrder: item.questionOrder,
            question: item.question ? {
                id: item.question.id,
                prompt: item.question.prompt,
                questionType: item.question.questionType,
                options: item.question.options,
                points: item.question.points
            } : null
        }))
    };
}

// GET /api/quizzes
// Retrieve all quizzes
router.get(
    "/",
    
    asyncHandler(async (req, res) => {
        if (req.user.role === "student") {
    quizzes = quizzes.filter(quiz => quiz.status === "published");
}
        const quizzes = await quizRepository().find({
            relations: {
                instructor: true,
                quizQuestions: {
                    question: true
                }
            },
            order: {
                id: "ASC"
            }
        });

        res.status(200).json({
            success: true,
            count: quizzes.length,
            data: quizzes.map(publicQuiz)
        });
    })
);

// GET /api/quizzes/:id
// Retrieve one quiz
router.get(
    "/:id",
    param("id").isInt({ min: 1 }),
    validateRequest,
    asyncHandler(async (req, res) => {
        const quiz = await quizRepository().findOne({
            where: {
                id: Number(req.params.id)
            },
            relations: {
                instructor: true,
                quizQuestions: {
                    question: true
                }
            }
        });

        if (req.user.role === "student" && quiz.status !== "published") {
            return res.status(404).json({
             success: false,
                message: "Examination not found."
            });
        }
        
        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: "Quiz not found."
            });
        }

        res.status(200).json({
            success: true,
            data: publicQuiz(quiz)
        });
    })
);

// Only instructors and administrators can modify examinations.
router.use((req, res, next) => {
    if (req.method === "GET") {
        return next();
    }

    return requireRole("instructor", "admin")(req, res, next);
});

// POST /api/quizzes
// Create a quiz
router.post(
    "/",
    [
        body("title")
            .trim()
            .isLength({ min: 3, max: 150 })
            .withMessage("Quiz title must be between 3 and 150 characters."),

        body("description")
            .optional({ nullable: true })
            .isString(),

        body("status")
            .optional()
            .isIn(["draft", "published"]),

        body("durationMinutes")
            .optional({ nullable: true })
            .isInt({ min: 1 }),

        body("availableFrom")
            .optional({ nullable: true })
            .isISO8601(),

        body("availableUntil")
            .optional({ nullable: true })
            .isISO8601(),

        body("instructorId")
            .isInt({ min: 1 })
            .withMessage("A valid instructor ID is required.")
    ],
    validateRequest,
    asyncHandler(async (req, res) => {
        const instructor = await userRepository().findOneBy({
            id: Number(req.body.instructorId)
        });

        if (
            !instructor ||
            !["instructor", "admin"].includes(instructor.role)
        ) {
            return res.status(400).json({
                success: false,
                message: "The selected quiz creator must be an instructor or administrator."
            });
        }

        const quiz = quizRepository().create({
            title: req.body.title,
            description: req.body.description || null,
            status: req.body.status || "draft",
            durationMinutes: req.body.durationMinutes || null,
            availableFrom: req.body.availableFrom || null,
            availableUntil: req.body.availableUntil || null,
            instructor: instructor
        });

        const savedQuiz = await quizRepository().save(quiz);

        res.status(201).json({
            success: true,
            message: "Quiz created successfully.",
            data: {
                id: savedQuiz.id,
                title: savedQuiz.title,
                description: savedQuiz.description,
                status: savedQuiz.status,
                durationMinutes: savedQuiz.durationMinutes,
                instructorId: instructor.id
            }
        });
    })
);

// PUT /api/quizzes/:id
// Update a quiz
router.put(
    "/:id",
    [
        param("id").isInt({ min: 1 }),

        body("title")
            .trim()
            .isLength({ min: 3, max: 150 }),

        body("description")
            .optional({ nullable: true })
            .isString(),

        body("status")
            .isIn(["draft", "published"]),

        body("durationMinutes")
            .optional({ nullable: true })
            .isInt({ min: 1 }),

        body("availableFrom")
            .optional({ nullable: true })
            .isISO8601(),

        body("availableUntil")
            .optional({ nullable: true })
            .isISO8601(),

        body("instructorId")
            .isInt({ min: 1 })
    ],
    validateRequest,
    asyncHandler(async (req, res) => {
        const repository = quizRepository();

        const quiz = await repository.findOneBy({
            id: Number(req.params.id)
        });

        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: "Quiz not found."
            });
        }

        const instructor = await userRepository().findOneBy({
            id: Number(req.body.instructorId)
        });

        if (
            !instructor ||
            !["instructor", "admin"].includes(instructor.role)
        ) {
            return res.status(400).json({
                success: false,
                message: "The selected quiz creator must be an instructor or administrator."
            });
        }

        quiz.title = req.body.title;
        quiz.description = req.body.description || null;
        quiz.status = req.body.status;
        quiz.durationMinutes = req.body.durationMinutes || null;
        quiz.availableFrom = req.body.availableFrom || null;
        quiz.availableUntil = req.body.availableUntil || null;
        quiz.instructor = instructor;

        const updatedQuiz = await repository.save(quiz);

        res.status(200).json({
            success: true,
            message: "Quiz updated successfully.",
            data: {
                id: updatedQuiz.id,
                title: updatedQuiz.title,
                description: updatedQuiz.description,
                status: updatedQuiz.status,
                durationMinutes: updatedQuiz.durationMinutes,
                instructorId: instructor.id
            }
        });
    })
);

// DELETE /api/quizzes/:id
// Delete a quiz
router.delete(
    "/:id",
    param("id").isInt({ min: 1 }),
    validateRequest,
    asyncHandler(async (req, res) => {
        const quiz = await quizRepository().findOneBy({
            id: Number(req.params.id)
        });

        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: "Quiz not found."
            });
        }

        await quizRepository().remove(quiz);

        res.status(200).json({
            success: true,
            message: "Quiz deleted successfully."
        });
    })
);

// POST /api/quizzes/:quizId/questions
// Add a question to a quiz
router.post(
    "/:quizId/questions",
    [
        param("quizId").isInt({ min: 1 }),
        body("questionId").isInt({ min: 1 }),
        body("questionOrder").optional().isInt({ min: 1 })
    ],
    validateRequest,
    asyncHandler(async (req, res) => {
        const quiz = await quizRepository().findOneBy({
            id: Number(req.params.quizId)
        });

        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: "Quiz not found."
            });
        }

        const question = await questionRepository().findOneBy({
            id: Number(req.body.questionId)
        });

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found."
            });
        }

        const existing = await quizQuestionRepository().findOne({
            where: {
                quiz: { id: quiz.id },
                question: { id: question.id }
            }
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "This question is already assigned to the quiz."
            });
        }

        const quizQuestion = quizQuestionRepository().create({
            quiz: quiz,
            question: question,
            questionOrder: Number(req.body.questionOrder || 1)
        });

        const saved = await quizQuestionRepository().save(quizQuestion);

        res.status(201).json({
            success: true,
            message: "Question added to quiz successfully.",
            data: {
                id: saved.id,
                quizId: quiz.id,
                questionId: question.id,
                questionOrder: saved.questionOrder
            }
        });
    })
);

// DELETE /api/quizzes/:quizId/questions/:questionId
// Remove a question from a quiz
router.delete(
    "/:quizId/questions/:questionId",
    [
        param("quizId").isInt({ min: 1 }),
        param("questionId").isInt({ min: 1 })
    ],
    validateRequest,
    asyncHandler(async (req, res) => {
        const association = await quizQuestionRepository().findOne({
            where: {
                quiz: { id: Number(req.params.quizId) },
                question: { id: Number(req.params.questionId) }
            }
        });

        if (!association) {
            return res.status(404).json({
                success: false,
                message: "Question assignment not found."
            });
        }

        await quizQuestionRepository().remove(association);

        res.status(200).json({
            success: true,
            message: "Question removed from quiz successfully."
        });
    })
);

module.exports = router;