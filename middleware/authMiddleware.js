const jwt = require("jsonwebtoken");

// Verify the JWT sent by the browser.
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;

    // Expect an Authorization header containing a Bearer token.
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Authentication required. Please log in."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Store the verified user information on the request.
        req.user = {
            id: Number(decoded.sub),
            username: decoded.username,
            role: decoded.role
        };

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token."
        });
    }
}

// Restrict access to specified roles.
function requireRole(...allowedRoles) {
    return function (req, res, next) {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource."
            });
        }

        next();
    };
}

module.exports = {
    requireAuth,
    requireRole
};
