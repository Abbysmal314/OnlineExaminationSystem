const { rateLimit } = require("express-rate-limit");

// Import Express
const express = require('express');

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Please try again later."
    }
});

// Create router
const router = express.Router();

// Temporary demonstration account
const DEMO_USERNAME = 'student';
const DEMO_PASSWORD = 'password123';

// Display login page
router.get('/login', (req, res) => {

    // If already logged in, go to dashboard
    if (req.session.user) {

        return res.redirect('/dashboard');

    }

    // Display login page
    res.render('login', {
        title: 'Login',
        error: req.query.error === '1'
    });

});

// Process login form
router.post(
    "/login", loginLimiter, (req, res) => {

    // Get username and password from form
    const { username, password } = req.body;

    // Check demonstration credentials
    if (
        username === DEMO_USERNAME &&
        password === DEMO_PASSWORD
    ) {

        // Create a new session to prevent session fixation
        return req.session.regenerate((err) => {

            if (err) {

                return res.status(500).send(
                    'Unable to create login session.'
                );

            }

            // Store user information in session
            req.session.user = {
                username: DEMO_USERNAME,
                role: 'student'
            };

            // Save session before redirecting
            req.session.save((err) => {

                if (err) {

                    return res.status(500).send(
                        'Unable to save login session.'
                    );

                }

                // Redirect to dashboard
                res.redirect('/dashboard');

            });

        });

    }

    // Invalid credentials
    res.redirect('/login?error=1');

});

// Logout route
router.post('/logout', (req, res) => {

    // Destroy the current session
    req.session.destroy((err) => {

        if (err) {

            return res.status(500).send(
                'Unable to log out.'
            );

        }

        // Remove session cookie from browser
        res.clearCookie('oes.sid', {
            httpOnly: true,
            sameSite: 'lax',
            secure: false,
            path: '/'
        });

        // Return to login page
        res.redirect('/login');

    });

});

// Export router
module.exports = router;
