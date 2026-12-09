
const { createApp } = Vue;

createApp({
    delimiters: ["[[", "]]"],
    data() {
        return {
            currentRole: "student",
            currentUserId: "",
            currentUser: null,

            users: [],
            questions: [],
            quizzes: [],
            attempts: [],
            publishedQuizzes: [],

            dashboardLoaded: false,
            loading: false,
            submitting: false,

            activeQuiz: null,
            activeAttemptId: null,
            responses: {},
            lastAttempt: null,

            selectedQuestionIds: {},

            message: "",
            messageType: "success",

            questionForm: {
                prompt: "",
                questionType: "multiple_choice",
                optionsText: "",
                correctAnswer: "",
                points: 1
            },

            quizForm: {
                title: "",
                description: "",
                durationMinutes: 30,
                status: "draft"
            }
        };
    },

    async mounted() {
        await this.loadUsers();
    },

    methods: {
        async api(url, options = {}) {
            const response = await fetch(url, {
                ...options,
                headers: {
                    "Content-Type": "application/json",
                    ...(options.headers || {})
                }
            });

            const result = await response.json();

            if (!response.ok || result.success === false) {
                const details = result.errors
                    ? result.errors.map(error => error.message).join(" ")
                    : "";

                throw new Error(
                    result.message || details || "The request failed."
                );
            }

            return result;
        },

        showMessage(message, type = "success") {
            this.message = message;
            this.messageType = type;
        },

        async loadUsers() {
            try {
                const result = await this.api("/api/users");
                this.users = result.data || [];
            } catch (error) {
                this.showMessage(error.message, "error");
            }
        },

        async changeRole() {
            this.dashboardLoaded = false;
            this.activeQuiz = null;
            this.lastAttempt = null;
        },

        async loadDashboard() {
            if (!this.currentUserId) {
                this.showMessage("Please select a demo user.", "error");
                return;
            }

            this.loading = true;
            this.dashboardLoaded = false;
            this.activeQuiz = null;
            this.lastAttempt = null;

            try {
                this.currentUser = this.users.find(
                    user => Number(user.id) === Number(this.currentUserId)
                );

                if (!this.currentUser) {
                    throw new Error("The selected user could not be found.");
                }

                if (this.currentUser.role !== this.currentRole) {
                    throw new Error(
                        "Please select a user whose role matches the selected interface."
                    );
                }

                if (this.currentRole === "student") {
                    await this.loadStudentDashboard();
                } else {
                    await this.loadInstructorDashboard();
                }

                this.dashboardLoaded = true;
                this.showMessage("Dashboard loaded successfully.");
            } catch (error) {
                this.showMessage(error.message, "error");
            } finally {
                this.loading = false;
            }
        },

        async loadStudentDashboard() {
            const result = await this.api("/api/quizzes");

            this.publishedQuizzes = (result.data || []).filter(
                quiz => quiz.status === "published"
            );
        },

        async loadInstructorDashboard() {
            const [questionResult, quizResult, attemptResult] =
                await Promise.all([
                    this.api("/api/questions"),
                    this.api("/api/quizzes"),
                    this.api("/api/attempts")
                ]);

            this.questions = questionResult.data || [];
            this.quizzes = quizResult.data || [];
            this.attempts = attemptResult.data || [];
        },

        async startAttempt(quiz) {
            try {
                if (!quiz.quizQuestions || quiz.quizQuestions.length === 0) {
                    throw new Error(
                        "This examination does not have any questions yet."
                    );
                }

                const result = await this.api(
                    `/api/quizzes/${quiz.id}/attempts`,
                    {
                        method: "POST",
                        body: JSON.stringify({
                            studentId: Number(this.currentUserId)
                        })
                    }
                );

                this.activeAttemptId = result.data.id;
                this.activeQuiz = quiz;
                this.responses = {};

                this.showMessage("Examination started.");
            } catch (error) {
                this.showMessage(error.message, "error");
            }
        },

        async submitAttempt() {
            if (!this.activeAttemptId || !this.activeQuiz) {
                this.showMessage("No active examination was found.", "error");
                return;
            }

            this.submitting = true;

            try {
                const quizQuestions = this.activeQuiz.quizQuestions || [];

                for (const item of quizQuestions) {
                    const question = item.question;
                    const response = this.responses[question.id];

                    if (response === undefined || String(response).trim() === "") {
                        throw new Error(
                            `Please answer every question before submitting.`
                        );
                    }

                    await this.api(
                        `/api/attempts/${this.activeAttemptId}/answers`,
                        {
                            method: "POST",
                            body: JSON.stringify({
                                questionId: question.id,
                                response: String(response)
                            })
                        }
                    );
                }

                const result = await this.api(
                    `/api/attempts/${this.activeAttemptId}/submit`,
                    {
                        method: "POST",
                        body: JSON.stringify({})
                    }
                );

                this.lastAttempt = result.data;
                this.activeQuiz = null;
                this.activeAttemptId = null;
                this.responses = {};

                this.showMessage("Your examination was submitted successfully.");
            } catch (error) {
                this.showMessage(error.message, "error");
            } finally {
                this.submitting = false;
            }
        },

        async createQuestion() {
            try {
                const options =
                    this.questionForm.questionType === "multiple_choice"
                        ? this.questionForm.optionsText
                            .split("\n")
                            .map(option => option.trim())
                            .filter(option => option.length > 0)
                        : null;

                if (
                    this.questionForm.questionType === "multiple_choice" &&
                    options.length < 2
                ) {
                    throw new Error(
                        "A multiple-choice question needs at least two options."
                    );
                }

                const body = {
                    prompt: this.questionForm.prompt,
                    questionType: this.questionForm.questionType,
                    options: options,
                    correctAnswer: this.questionForm.correctAnswer,
                    points: Number(this.questionForm.points),
                    createdById: Number(this.currentUserId)
                };

                await this.api("/api/questions", {
                    method: "POST",
                    body: JSON.stringify(body)
                });

                this.questionForm = {
                    prompt: "",
                    questionType: "multiple_choice",
                    optionsText: "",
                    correctAnswer: "",
                    points: 1
                };

                await this.loadInstructorDashboard();
                this.showMessage("Question created successfully.");
            } catch (error) {
                this.showMessage(error.message, "error");
            }
        },

        async deleteQuestion(id) {
            if (!confirm("Are you sure you want to delete this question?")) {
                return;
            }

            try {
                await this.api(`/api/questions/${id}`, {
                    method: "DELETE"
                });

                await this.loadInstructorDashboard();
                this.showMessage("Question deleted successfully.");
            } catch (error) {
                this.showMessage(error.message, "error");
            }
        },

        async createQuiz() {
            try {
                const body = {
                    title: this.quizForm.title,
                    description: this.quizForm.description,
                    status: this.quizForm.status,
                    durationMinutes: Number(this.quizForm.durationMinutes),
                    instructorId: Number(this.currentUserId)
                };

                await this.api("/api/quizzes", {
                    method: "POST",
                    body: JSON.stringify(body)
                });

                this.quizForm = {
                    title: "",
                    description: "",
                    durationMinutes: 30,
                    status: "draft"
                };

                await this.loadInstructorDashboard();
                this.showMessage("Examination created successfully.");
            } catch (error) {
                this.showMessage(error.message, "error");
            }
        },

        async deleteQuiz(id) {
            if (!confirm("Are you sure you want to delete this examination?")) {
                return;
            }

            try {
                await this.api(`/api/quizzes/${id}`, {
                    method: "DELETE"
                });

                await this.loadInstructorDashboard();
                this.showMessage("Examination deleted successfully.");
            } catch (error) {
                this.showMessage(error.message, "error");
            }
        },

        async addQuestionToQuiz(quizId) {
            const questionId = this.selectedQuestionIds[quizId];

            if (!questionId) {
                this.showMessage("Please select a question.", "error");
                return;
            }

            try {
                const quiz = this.quizzes.find(
                    item => Number(item.id) === Number(quizId)
                );

                const questionOrder = (quiz.quizQuestions || []).length + 1;

                await this.api(`/api/quizzes/${quizId}/questions`, {
                    method: "POST",
                    body: JSON.stringify({
                        questionId: Number(questionId),
                        questionOrder: questionOrder
                    })
                });

                this.selectedQuestionIds[quizId] = "";
                await this.loadInstructorDashboard();

                this.showMessage("Question added to examination.");
            } catch (error) {
                this.showMessage(error.message, "error");
            }
        },

        async removeQuestionFromQuiz(quizId, questionId) {
            if (!confirm("Remove this question from the examination?")) {
                return;
            }

            try {
                await this.api(
                    `/api/quizzes/${quizId}/questions/${questionId}`,
                    {
                        method: "DELETE"
                    }
                );

                await this.loadInstructorDashboard();
                this.showMessage("Question removed from examination.");
            } catch (error) {
                this.showMessage(error.message, "error");
            }
        },

        formatDate(value) {
            return value ? new Date(value).toLocaleString() : "";
        }
    }
}).mount("#app");
