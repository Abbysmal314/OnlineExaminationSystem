
const bcrypt = require("bcryptjs");

const SALT_ROUNDS = 12;

// Convert a plain-text password into a secure hash.
async function hashPassword(password) {
    return bcrypt.hash(password, SALT_ROUNDS);
}

// Compare a submitted password against its stored hash.
async function verifyPassword(password, passwordHash) {
    if (!passwordHash) {
        return false;
    }

    return bcrypt.compare(password, passwordHash);
}

module.exports = {
    hashPassword,
    verifyPassword
};
