
// Import required packages
const express = require('express');
const { engine } = require('express-handlebars');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');
require('dotenv').config();

// Import application routes
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

// Create Express application
const app = express();

// Define server port
const PORT = process.env.PORT || 3000;

// Configure Handlebars
app.engine('hbs', engine({
    extname: '.hbs',
    defaultLayout: 'main',
    layoutsDir: path.join(__dirname, 'views', 'layouts')
}));

// Set Handlebars as the view engine
app.set('view engine', 'hbs');

// Set location of Handlebars views
app.set('views', path.join(__dirname, 'views'));

// Configure static files
app.use(express.static(path.join(__dirname, 'public')));

// Parse form data
app.use(express.urlencoded({ extended: true }));

// Parse cookies
app.use(cookieParser());

// Configure sessions
app.use(session({

    name: 'oes.sid',

    secret: process.env.SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    cookie: {

        maxAge: 60 * 60 * 1000,

        httpOnly: true,

        secure: false,

        sameSite: 'lax'

    }

}));

// Make logged-in user information available
// to all Handlebars templates
app.use((req, res, next) => {

    res.locals.currentUser = req.session.user || null;

    next();

});

// Homepage route
app.get('/', (req, res) => {

    res.render('home', {

        title: 'Online Examination System',

        heading: 'Welcome to the Online Examination System'

    });

});

// About page route
app.get('/about', (req, res) => {

    res.render('about', {

        title: 'About Us'

    });

});

// Authentication routes
app.use('/', authRoutes);

// Dashboard routes
app.use('/', dashboardRoutes);

// 404 page for unknown routes
app.use((req, res) => {

    res.status(404).render('404', {

        title: 'Page Not Found'

    });

});

// Start Express server
app.listen(PORT, () => {

    console.log('-----------------------------------');

    console.log('Online Examination System');

    console.log('Server running successfully!');

    console.log(`Open http://localhost:${PORT}`);

    console.log('-----------------------------------');

});
