
const AppDataSource = require("../config/data-source");

async function testDatabase() {
    try {
        // Connect to MySQL
        await AppDataSource.initialize();

        console.log("Connected to MySQL successfully!");

        // Get repositories for each entity
        const userRepository = AppDataSource.getRepository("User");
        const questionRepository = AppDataSource.getRepository("Question");
        const quizRepository = AppDataSource.getRepository("Quiz");
        const quizQuestionRepository =
            AppDataSource.getRepository("QuizQuestion");
        const attemptRepository = AppDataSource.getRepository("Attempt");
        const answerRepository = AppDataSource.getRepository("Answer");

        // --------------------------------
        // 1. CREATE OR FIND AN INSTRUCTOR
        // --------------------------------

        let instructor = await userRepository.findOneBy({
            username: "demo_instructor"
        });

        if (!instructor) {
            instructor = userRepository.create({
                username: "demo_instructor",
                email: "instructor@example.com",
                role: "instructor"
            });

            instructor = await userRepository.save(instructor);
        }

        console.log("Instructor record ready.");

        // --------------------------------
        // 2. CREATE OR FIND A STUDENT
        // --------------------------------

        let student = await userRepository.findOneBy({
            username: "demo_student"
        });

        if (!student) {
            student = userRepository.create({
                username: "demo_student",
                email: "student@example.com",
                role: "student"
            });

            student = await userRepository.save(student);
        }

        console.log("Student record ready.");

        // --------------------------------
        // 3. CREATE OR FIND A QUESTION
        // --------------------------------

        let question = await questionRepository.findOne({
            where: {
                prompt: "What does HTML stand for?",
                createdBy: {
                    id: instructor.id
                }
            }
        });

        if (!question) {
            question = questionRepository.create({
                prompt: "What does HTML stand for?",
                questionType: "multiple_choice",
                options: [
                    "Hyper Text Markup Language",
                    "High Tech Modern Language",
                    "Home Tool Markup Language",
                    "Hyperlink Text Management Language"
                ],
                correctAnswer: "Hyper Text Markup Language",
                points: 1,
                createdBy: instructor
            });

            question = await questionRepository.save(question);
        }

        console.log("Question record ready.");

        // --------------------------------
        // 4. CREATE OR FIND A QUIZ
        // --------------------------------

        let quiz = await quizRepository.findOne({
            where: {
                title: "Introduction to Web Development",
                instructor: {
                    id: instructor.id
                }
            }
        });

        if (!quiz) {
            quiz = quizRepository.create({
                title: "Introduction to Web Development",
                description: "A sample examination for testing.",
                status: "draft",
                durationMinutes: 30,
                instructor: instructor
            });

            quiz = await quizRepository.save(quiz);
        }

        console.log("Quiz record ready.");

        // --------------------------------
        // 5. CONNECT QUESTION TO QUIZ
        // --------------------------------

        let quizQuestion = await quizQuestionRepository.findOne({
            where: {
                quiz: {
                    id: quiz.id
                },
                question: {
                    id: question.id
                }
            }
        });

        if (!quizQuestion) {
            quizQuestion = quizQuestionRepository.create({
                quiz: quiz,
                question: question,
                questionOrder: 1
            });

            quizQuestion = await quizQuestionRepository.save(quizQuestion);
        }

        console.log("Question connected to quiz.");

        // --------------------------------
        // 6. CREATE OR FIND AN ATTEMPT
        // --------------------------------

        let attempt = await attemptRepository.findOne({
            where: {
                student: {
                    id: student.id
                },
                quiz: {
                    id: quiz.id
                }
            }
        });

        if (!attempt) {
            attempt = attemptRepository.create({
                student: student,
                quiz: quiz,
                status: "in_progress"
            });

            attempt = await attemptRepository.save(attempt);
        }

        console.log("Examination attempt ready.");

        // --------------------------------
        // 7. CREATE OR FIND AN ANSWER
        // --------------------------------

        let answer = await answerRepository.findOne({
            where: {
                attempt: {
                    id: attempt.id
                },
                question: {
                    id: question.id
                }
            }
        });

        if (!answer) {
            answer = answerRepository.create({
                attempt: attempt,
                question: question,
                response: "Hyper Text Markup Language"
            });

            answer = await answerRepository.save(answer);
        }

        console.log("Answer record ready.");

        // --------------------------------
        // 8. READ THE SAVED DATABASE RECORDS
        // --------------------------------

        const savedQuiz = await quizRepository.findOne({
            where: {
                id: quiz.id
            },
            relations: {
                instructor: true,
                quizQuestions: {
                    question: true
                }
            }
        });

        const savedAttempt = await attemptRepository.findOne({
            where: {
                id: attempt.id
            },
            relations: {
                student: true,
                quiz: true,
                answers: {
                    question: true
                }
            }
        });

        console.log("\n========== DATABASE TEST RESULTS ==========");

        console.log("\nInstructor:");
        console.log(instructor);

        console.log("\nStudent:");
        console.log(student);

        console.log("\nQuiz and its questions:");
        console.log(JSON.stringify(savedQuiz, null, 2));

        console.log("\nStudent attempt and answers:");
        console.log(JSON.stringify(savedAttempt, null, 2));

        console.log("\nDatabase Create and Read tests completed!");

    } catch (error) {
        console.error("Database test failed:");
        console.error(error);

    } finally {
        if (AppDataSource.isInitialized) {
            await AppDataSource.destroy();
        }
    }
}

testDatabase();
