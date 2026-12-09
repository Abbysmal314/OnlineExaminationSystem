
const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
    name: "QuizQuestion",
    tableName: "quiz_questions",

    columns: {
        id: {
            type: Number,
            primary: true,
            generated: true
        },

        questionOrder: {
            type: Number,
            default: 1
        }
    },

    relations: {
        quiz: {
            type: "many-to-one",
            target: "Quiz",
            inverseSide: "quizQuestions",
            joinColumn: {
                name: "quiz_id"
            },
            nullable: false,
            onDelete: "CASCADE"
        },

        question: {
            type: "many-to-one",
            target: "Question",
            inverseSide: "quizQuestions",
            joinColumn: {
                name: "question_id"
            },
            nullable: false,
            onDelete: "RESTRICT"
        }
    }
});
