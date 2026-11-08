const mongoose = require('mongoose');

const bcryptjs = require('bcryptjs');

const userSchema = mongoose.Schema({
    
    lName: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
    },
    
    password: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        required: true,
        default: 'user',
    },
    date: {
        type: Date,
        default: Date.now
    }           
});


userSchema.pre('save', async function (next) {
    const salt = await bcryptjs.genSalt();
    this.password = await bcryptjs.hash(this.password, salt);
});

userSchema.statics.login = async function (email, password) {
    const user = await this.findOne({ email });
    
    if (user) {
        // Compare password
        const auth = await bcryptjs.compare(password, user.password);
        
        // console.log(auth);
        // Check if password match
        if (auth) {
            return user;
        }
        throw new Error('Incorrect Email or password');
    }
    throw new Error('Incorrect Email or password'); 
}
const User = mongoose.model('user', userSchema)

module.exports = User;