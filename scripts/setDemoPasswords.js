
require("reflect-metadata");
require("dotenv").config();

const { AppDataSource } = require("../config/data-source");
const User = require("../entities/User");
const { hashPassword } = require("../utils/passwordUtils");

async function setDemoPasswords() {
    try {
        await AppDataSource.initialize();

        const repository = AppDataSource.getRepository(User);

        const demoAccounts = [
            {
                username: "demo_instructor",
                email: "instructor@example.com",
                password: "Instructor123!",
                role: "instructor"
            },
            {
                username: "demo_student",
                email: "student@example.com",
                password: "Student123!",
                role: "student"
            },
            {
                username: "demo_admin",
                email: "admin@example.com",
                password: "Admin123!",
                role: "admin"
            }
        ];

        for (const account of demoAccounts) {
            let user = await repository.findOneBy({
                username: account.username
            });

            const passwordHash = await hashPassword(account.password);

            if (!user) {
                user = repository.create({
                    username: account.username,
                    email: account.email,
                    role: account.role,
                    passwordHash: passwordHash
                });
            } else {
                user.passwordHash = passwordHash;
                user.role = account.role;
            }

            await repository.save(user);

            console.log(
                `Account ready: ${account.username} (${account.role})`
            );
        }

        console.log("Demo account setup completed.");

    } catch (error) {
        console.error("Demo account setup failed:", error);
    } finally {
        if (AppDataSource && AppDataSource.isInitialized) {
            await AppDataSource.destroy();
        }
    }
}

setDemoPasswords();