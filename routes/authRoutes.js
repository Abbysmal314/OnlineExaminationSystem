
const express = require("express");

const router = express.Router();

// Redirect the old login URL to the Vue application.
// The Vue application handles authentication through /api/auth/login.
router.get("/login", (req, res) => {
    res.redirect("/app");
});

// Redirect submissions from the old login form to the new application.
// Authentication must happen through the JWT login form in /app.
router.post("/login", (req, res) => {
    res.redirect(303, "/app");
});

module.exports = router;
