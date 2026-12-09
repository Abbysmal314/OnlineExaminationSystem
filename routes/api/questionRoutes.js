
const express = require("express");
const { body, param } = require("express-validator");

const AppDataSource = require("../../config/data-source");
const asyncHandler = require("../../middleware/asyncHandler");
const validateRequest = require("../../middleware/validateRequest");

const router = express.Router();

const questionRepository = () =>
    AppDataSource.getRepository("Question");

const userRepository = () =>
    AppDataSource.getRepository("User");

// GET /api/questions
// Retrieve all questions
router.get(
    "/",
    asyncHandler(async (req, res) => {
        const questions = await questionRepository().find({
            relations: {
                createdBy: true
            },
            order: {
                id: "ASC"
            }
        });

        res.status(200).json({
            success: true,
            count: questions.length,
            data: questions.map(question => ({
                id: question.id,
                prompt: question.prompt,
                questionType: question.questionType,
                options: question.options,
                correctAnswer: question.correctAnswer,
                points: question.points,
                createdAt: question.createdAt,
                createdBy: question.createdBy ? {
                    id: question.createdBy.id,
                    username: question.createdBy.username
                } : null
            }))
        });
    })
);

// GET /api/questions/:id
// Retrieve one question
router.get(
    "/:id",
    param("id").isInt({ min: 1 }),
    validateRequest,
    asyncHandler(async (req, res) => {
        const question = await questionRepository().findOne({
            where: {
                id: Number(req.params.id)
            },
            relations: {
                createdBy: true
            }
        });

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found."
            });
        }

        res.status(200).json({
            success: true,
            data: {
                id: question.id,
                prompt: question.prompt,
                questionType: question.questionType,
                options: question.options,
                correctAnswer: question.correctAnswer,
                points: question.points,
                createdAt: question.createdAt,
                createdBy: question.createdBy ? {
                    id: question.createdBy.id,
                    username: question.createdBy.username
                } : null
            }
        });
    })
);

// POST /api/questions
// Create a question
router.post(
    "/",
    [
        body("prompt")
            .trim()
            .notEmpty()
            .withMessage("Question prompt is required."),

        body("questionType")
            .isIn(["multiple_choice", "short_answer", "true_false"])
            .withMessage("Invalid question type."),

        body("options")
            .optional({ nullable: true })
            .isArray()
            .withMessage("Options must be an array."),

        body("correctAnswer")
            .trim()
            .notEmpty()
            .withMessage("Correct answer is required."),

        body("points")
            .isFloat({ gt: 0 })
            .withMessage("Points must be greater than zero."),

        body("createdById")
            .isInt({ min: 1 })
            .withMessage("A valid instructor ID is required.")
    ],
    validateRequest,
    asyncHandler(async (req, res) => {
        const creator = await userRepository().findOneBy({
            id: Number(req.body.createdById)
        });

        if (
            !creator ||
            !["instructor", "admin"].includes(creator.role)
        ) {
            return res.status(400).json({
                success: false,
                message: "The selected question creator must be an instructor or administrator."
            });
        }

        const question = questionRepository().create({
            prompt: req.body.prompt,
            questionType: req.body.questionType,
            options: req.body.options || null,
            correctAnswer: req.body.correctAnswer,
            points: Number(req.body.points),
            createdBy: creator
        });

        const savedQuestion =
            await questionRepository().save(question);

        res.status(201).json({
            success: true,
            message: "Question created successfully.",
            data: {
                id: savedQuestion.id,
                prompt: savedQuestion.prompt,
                questionType: savedQuestion.questionType,
                options: savedQuestion.options,
                correctAnswer: savedQuestion.correctAnswer,
                points: savedQuestion.points,
                createdById: creator.id
            }
        });
    })
);

// PUT /api/questions/:id
// Update a question
router.put(
    "/:id",
    [
        param("id").isInt({ min: 1 }),

        body("prompt")
            .trim()
            .notEmpty(),

        body("questionType")
            .isIn(["multiple_choice", "short_answer", "true_false"]),

        body("options")
            .optional({ nullable: true })
            .isArray(),

        body("correctAnswer")
            .trim()
            .notEmpty(),

        body("points")
            .isFloat({ gt: 0 }),

        body("createdById")
            .isInt({ min: 1 })
    ],
    validateRequest,
    asyncHandler(async (req, res) => {
        const repository = questionRepository();

        const question = await repository.findOneBy({
            id: Number(req.params.id)
        });

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found."
            });
        }

        const creator = await userRepository().findOneBy({
            id: Number(req.body.createdById)
        });

        if (
            !creator ||
            !["instructor", "admin"].includes(creator.role)
        ) {
            return res.status(400).json({
                success: false,
                message: "The selected question creator must be an instructor or administrator."
            });
        }

        question.prompt = req.body.prompt;
        question.questionType = req.body.questionType;
        question.options = req.body.options || null;
        question.correctAnswer = req.body.correctAnswer;
        question.points = Number(req.body.points);
        question.createdBy = creator;

        const updatedQuestion = await repository.save(question);

        res.status(200).json({
            success: true,
            message: "Question updated successfully.",
            data: {
                id: updatedQuestion.id,
                prompt: updatedQuestion.prompt,
                questionType: updatedQuestion.questionType,
                options: updatedQuestion.options,
                correctAnswer: updatedQuestion.correctAnswer,
                points: updatedQuestion.points,
                createdById: creator.id
            }
        });
    })
);

// DELETE /api/questions/:id
// Delete a question
router.delete(
    "/:id",
    param("id").isInt({ min: 1 }),
    validateRequest,
    asyncHandler(async (req, res) => {
        const repository = questionRepository();

        const question = await repository.findOneBy({
            id: Number(req.params.id)
        });

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Question not found."
            });
        }

        await repository.remove(question);

        res.status(200).json({
            success: true,
            message: "Question deleted successfully."
        });
    })
);

module.exports = router;