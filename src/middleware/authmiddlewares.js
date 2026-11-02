const jwt = require('jsonwebtoken');
const User = require('../models/user');


const checkAdmin = async (req, res, next) => {
    const token = req.cookies.jwt;

    if (!token || token === undefined) {
        return res.redirect('/auth/login');
    }

    try {
        const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findOne({ _id: decodedToken.id, role: 'admin' });

        if (!user) {
            return res.redirect('/auth/login');
        }

        req.admin = decodedToken.id;
        res.locals._admin = user; // Set admin in res.locals
        res.locals._user = null; //  _user is null
        next();
    } catch (error) {
        if (error.message === 'jwt expired') { 
            return res.redirect('/auth/login');
        }
        return res.redirect('/auth/login');
    }
};  


module.exports = { checkAdmin }