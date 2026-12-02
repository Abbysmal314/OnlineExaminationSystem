
// Import Express
const express = require('express');

// Import authentication middleware
const requireLogin = require('../middleware/sessionAuth');

// Create router
const router = express.Router();

// Protected dashboard route
router.get('/dashboard', requireLogin, (req, res) => {

    // Get current logged-in user
    const user = req.session.user;

    // Display dashboard
    res.render('dashboard', {

        title: 'Student Dashboard',

        username: user.username,

        role: user.role

    });

});

// Export router
module.exports = router;
