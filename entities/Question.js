
const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
    name: "Question",
    tableName: "questions",

    columns: {
        id: {
            type: Number,
            primary: true,
            generated: true
        },

        prompt: {
            type: "text"
        },

        questionType: {
            type: String,
            length: 30,
            default: "multiple_choice"
        },

        options: {
            type: "json",
            nullable: true
        },

        correctAnswer: {
            type: "text"
        },

        points: {
            type: "decimal",
            precision: 8,
            scale: 2,
            default: 1
        },

        createdAt: {
            type: "datetime",
            createDate: true
        }
    },

    relations: {
        createdBy: {
            type: "many-to-one",
            target: "User",
            inverseSide: "createdQuestions",
            joinColumn: {
                name: "created_by_id"
            },
            nullable: false,
            onDelete: "RESTRICT"
        },

        quizQuestions: {
            type: "one-to-many",
            target: "QuizQuestion",
            inverseSide: "question"
        }
    }
});
