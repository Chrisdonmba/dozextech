
const mongoose = require('mongoose');

const dbConnection = async () => {
    try {
        await mongoose.connect(process.env.DB_URL);
        // console.log("Db connected");
    } catch (err) { 
        console.error(err);
    }
};

module.exports = { dbConnection };

