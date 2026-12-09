const { engine } = require("express-handlebars");
const path = require("path");
const session = require("express-session");
const cookieParser = require("cookie-parser");
require("dotenv").config();
const {AppDataSource} = require("./config/data-source");

// Existing Phase 2 routes
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

// New Phase 4 API routes
const apiRoutes = require("./routes/apiRoutes");

const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const app = express();

// Phase 6 - HTTP security headers
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                ...helmet.contentSecurityPolicy.getDefaultDirectives(),

                // Vue is loaded from the unpkg CDN in this project.
                "script-src": [
                    "'self'",
                    "https://unpkg.com",
                    "'unsafe-eval'"
                ],

                // Avoid forcing HTTPS while testing on localhost.
                "upgrade-insecure-requests":
                    process.env.NODE_ENV === "production"
                        ? []
                        : null
            }
        }
    })
);

// ----------------------------------
// Configure Handlebars
// ----------------------------------

app.engine(
    "hbs",
    engine({
        extname: ".hbs",
        defaultLayout: "main",
        layoutsDir: path.join(__dirname, "views/layouts")
    })
);

app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));

// ----------------------------------
// Middleware
// ----------------------------------

// Serve public CSS, images, and other files
app.use(express.static(path.join(__dirname, "public")));

// Parse JSON request bodies for the REST API
app.use(express.json({ limit: "1mb" }));

// Parse HTML form data
app.use(express.urlencoded({ extended: true }));

// Configure cookies and sessions
app.use(cookieParser());

app.use(
    session({
        name: "oes.sid",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            maxAge: 60 * 60 * 1000,
            httpOnly: true,
            secure: false,
            sameSite: "lax"
        }
    })
);

// Make the logged-in user available to Handlebars
app.use((req, res, next) => {
    res.locals.currentUser = req.session.user || null;
    next();
});

// ----------------------------------
// Website Routes
// ----------------------------------

app.get("/", (req, res) => {
    res.render("home", {
        title: "Online Examination System"
    });
});

app.get("/about", (req, res) => {
    res.render("about", {
        title: "About"
    });
});

// Existing Phase 2 routes
app.use("/", authRoutes);
app.use("/", dashboardRoutes);

// ----------------------------------
// Phase 4 REST API
// ----------------------------------

app.use("/api", apiRoutes);

// Return JSON for unknown API endpoints
app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found."
    });
});

// Phase 5 - Vue application
app.get("/app", (req, res) => {
    res.render("app", {
        title: "Online Examination System"
    });
});

// ----------------------------------
// Website 404 Page
// ----------------------------------

app.use((req, res) => {
    res.status(404).render("404", {
        title: "Page Not Found"
    });
});

// ----------------------------------
// Central Error Handler
// ----------------------------------

app.use((error, req, res, next) => {
    console.error("Application error:", error);

    const databaseError = error.driverError || error;
    const errorCode = databaseError.code;

    // Duplicate username or email
    if (errorCode === "ER_DUP_ENTRY") {
        return res.status(409).json({
            success: false,
            message: "A record with that unique value already exists."
        });
    }

    // Record cannot be deleted because another record references it
    if (errorCode === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({
            success: false,
            message: "This record cannot be deleted because other records depend on it."
        });
    }

    // Invalid foreign-key reference
    if (errorCode === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({
            success: false,
            message: "One of the referenced records does not exist."
        });
    }

    // General server error
    res.status(500).json({
        success: false,
        message: "An unexpected server error occurred."
    });
});

// ----------------------------------
// Start Server
// ----------------------------------

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from the .env file.");
        }

        await AppDataSource.initialize();

        console.log("Successfully connected to MySQL database.");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Unable to start application:", error);
        process.exit(1);
    }
}

startServer();