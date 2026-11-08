const express = require('express');
require('dotenv').config();

const { dbConnection } = require('./src/config/dbConfig');
const methodOverride = require("method-override");

const pageRoute = require('./src/routes/pageRoute');
const authRoute = require('./src/routes/authRoute');
const adminRoute = require('./src/routes/adminRoute');
const Whatsapp = require('./src/model/whatsapp'); // your real path

const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();

const port = process.env.APP_PORT || 9011;

app.use(methodOverride("_method"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// View engine
app.set('view engine', 'ejs');

// Static files (before routes)
app.use(express.static(path.join(__dirname, 'public')));

// Uploaded images: /uploads/items/xxx.jpg -> main_network/public/uploads/items/xxx.jpg
app.use('/uploads', express.static(
    path.join(__dirname, 'public', 'uploads')
));

app.use(async (req, res, next) => {
    try {
        const whatsapp = await Whatsapp.findOne().lean();
        res.locals.whatsappNumber = whatsapp ? whatsapp.phone : "";
    } catch (error) {
        res.locals.whatsappNumber = "";
    }
    next();
});

// Routes
app.use('/', pageRoute);
app.use('/app/doz/auth', authRoute);

app.use('/admin', (req, res, next) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    next();
});
app.use('/admin', adminRoute);
// app.use('/order', orderRoute);

// Database connection
dbConnection()
    .then(() => console.log('Db connected'))
    .catch((e) => console.log('Error:', e.message));

// Start server
app.listen(port, () => {
    console.log(`app listening at ${port}`);
});  