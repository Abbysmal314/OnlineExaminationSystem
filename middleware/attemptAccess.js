
const { AppDataSource } = require("../config/data-source");
const Attempt = require("../entities/Attempt");

async function requireAttemptAccess(req, res, next) {
    try {
        const repository = AppDataSource.getRepository(Attempt);

        const attempt = await repository.findOne({
            where: {
                id: Number(req.params.id || req.params.attemptId)
            },
            relations: {
                student: true,
                quiz: {
                    instructor: true
                }
            }
        });

        if (!attempt) {
            return res.status(404).json({
                success: false,
                message: "Examination attempt not found."
            });
        }

        const user = req.user;

        let allowed = false;

        if (user.role === "admin") {
            allowed = true;
        }

        if (
            user.role === "student" &&
            Number(attempt.student.id) === Number(user.id)
        ) {
            allowed = true;
        }

        if (
            user.role === "instructor" &&
            Number(attempt.quiz.instructor.id) === Number(user.id)
        ) {
            allowed = true;
        }

        if (!allowed) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this attempt."
            });
        }

        // Store the loaded attempt for the route to use.
        req.attempt = attempt;

        next();

    } catch (error) {
        next(error);
    }
}

module.exports = requireAttemptAccess;