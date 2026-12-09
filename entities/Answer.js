
const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
    name: "Answer",
    tableName: "answers",

    columns: {
        id: {
            type: Number,
            primary: true,
            generated: true
        },

        response: {
            type: "text",
            nullable: true
        },

        isCorrect: {
            type: Boolean,
            nullable: true
        },

        awardedPoints: {
            type: "decimal",
            precision: 8,
            scale: 2,
            nullable: true
        }
    },

    relations: {
        attempt: {
            type: "many-to-one",
            target: "Attempt",
            inverseSide: "answers",
            joinColumn: {
                name: "attempt_id"
            },
            nullable: false,
            onDelete: "CASCADE"
        },

        question: {
            type: "many-to-one",
            target: "Question",
            joinColumn: {
                name: "question_id"
            },
            nullable: false,
            onDelete: "RESTRICT"
        }
    }
});
