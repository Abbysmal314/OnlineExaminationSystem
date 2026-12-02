
// Middleware to check whether a user is logged in

function requireLogin(req, res, next) {

    // Check whether a user exists in the session
    if (req.session && req.session.user) {

        // User is logged in, continue to requested page
        return next();

    }

    // User is not logged in, redirect to login page
    res.redirect('/login');

}

// Export middleware so other files can use it
module.exports = requireLogin;
