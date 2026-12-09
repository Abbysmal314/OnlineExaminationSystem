
const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
    name: "User",
    tableName: "users",

    columns: {
        id: {
            type: Number,
            primary: true,
            generated: true
        },

        username: {
            type: String,
            length: 50,
            unique: true
        },

        email: {
            type: String,
            length: 100,
            unique: true
        },

        passwordHash: {
            type: String,
            length: 255,
            nullable: true
        },

        role: {
            type: "enum",
            enum: ["student", "instructor", "admin"],
            default: "student"
        },

        createdAt: {
            type: "datetime",
            createDate: true
        }
    },

    relations: {
        createdQuestions: {
            type: "one-to-many",
            target: "Question",
            inverseSide: "createdBy"
        },

        createdQuizzes: {
            type: "one-to-many",
            target: "Quiz",
            inverseSide: "instructor"
        },

        attempts: {
            type: "one-to-many",
            target: "Attempt",
            inverseSide: "student"
        }
    }
});
