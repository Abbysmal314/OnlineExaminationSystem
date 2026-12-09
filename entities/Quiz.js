
const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
    name: "Quiz",
    tableName: "quizzes",

    columns: {
        id: {
            type: Number,
            primary: true,
            generated: true
        },

        title: {
            type: String,
            length: 150
        },

        description: {
            type: "text",
            nullable: true
        },

        status: {
            type: "enum",
            enum: ["draft", "published"],
            default: "draft"
        },

        durationMinutes: {
            type: Number,
            nullable: true
        },

        availableFrom: {
            type: "datetime",
            nullable: true
        },

        availableUntil: {
            type: "datetime",
            nullable: true
        },

        createdAt: {
            type: "datetime",
            createDate: true
        }
    },

    relations: {
        instructor: {
            type: "many-to-one",
            target: "User",
            inverseSide: "createdQuizzes",
            joinColumn: {
                name: "instructor_id"
            },
            nullable: false,
            onDelete: "RESTRICT"
        },

        quizQuestions: {
            type: "one-to-many",
            target: "QuizQuestion",
            inverseSide: "quiz"
        },

        attempts: {
            type: "one-to-many",
            target: "Attempt",
            inverseSide: "quiz"
        }
    }
});
