// This is the older session-based dashboard route. The Vue application at /app
// uses the JWT-protected /api endpoints instead.
const express = require("express");
const requireLogin = require("../middleware/sessionAuth");
const router = express.Router();

router.get("/dashboard", requireLogin, (req, res) => {
    const user = req.session.user;
    res.render("dashboard", {
        title: "Student Dashboard",
        username: user.username,
        role: user.role
    });
});

module.exports = router;
