
const mongoose = require('mongoose');

const dbConnection = async () => {
    try {
        if (!process.env.DB_URL) {
            throw new Error('DB_URL is missing from environment variables');
        }

        await mongoose.connect(process.env.DB_URL);

        // console.log('MongoDB connected successfully');

    } catch (err) {
        console.error('MongoDB connection failed:', err.message);
        throw err;
    }
};

module.exports = { dbConnection };
