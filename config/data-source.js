
require("reflect-metadata");

const { DataSource } = require("typeorm");
require("dotenv").config();

// Import database entities
const User = require("../entities/User");
const Question = require("../entities/Question");
const Quiz = require("../entities/Quiz");
const QuizQuestion = require("../entities/QuizQuestion");
const Attempt = require("../entities/Attempt");
const Answer = require("../entities/Answer");

// Configure the MySQL database connection
const AppDataSource = new DataSource({
    type: "mysql",

    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,

    // Register all database entities
    entities: [
        User,
        Question,
        Quiz,
        QuizQuestion,
        Attempt,
        Answer
    ],

    // Automatically create/update tables during development.
    synchronize: true,

    logging: false
});

module.exports = {
    AppDataSource
};