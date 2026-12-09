
const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
    name: "Attempt",
    tableName: "attempts",

    columns: {
        id: {
            type: Number,
            primary: true,
            generated: true
        },

        status: {
            type: "enum",
            enum: ["in_progress", "submitted", "graded"],
            default: "in_progress"
        },

        startedAt: {
            type: "datetime",
            createDate: true
        },

        submittedAt: {
            type: "datetime",
            nullable: true
        },

        score: {
            type: "decimal",
            precision: 8,
            scale: 2,
            nullable: true
        },

        resultReleased: {
            type: Boolean,
            default: false
        }
    },

    relations: {
        student: {
            type: "many-to-one",
            target: "User",
            inverseSide: "attempts",
            joinColumn: {
                name: "student_id"
            },
            nullable: false,
            onDelete: "RESTRICT"
        },

        quiz: {
            type: "many-to-one",
            target: "Quiz",
            inverseSide: "attempts",
            joinColumn: {
                name: "quiz_id"
            },
            nullable: false,
            onDelete: "RESTRICT"
        },

        answers: {
            type: "one-to-many",
            target: "Answer",
            inverseSide: "attempt"
        }
    }
});
