const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

//Define the user schema
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    age: {
        type: Number,
        required: true
    },
    email: {
        type: String
    },
    mobile: {
        type: String
    },
    address: {
        type: String,
        required: true
    },
    addharCardNumber: {
        type: Number,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ["voter", "admin"],
        default: 'voter'
    },
    isVoted: {
        type: Boolean,
        default: false
    }
    
});

//Hashing and salting of password
userSchema.pre('save', async function(next) {
    const user = this;    // userSchema me kisi bhi record me save operation perform hopga

    //Hash the only if it has beed modidied(or is new)
    if(!user.isModified('password')) return next();

    try{
        //hash password generation
        const salt = await bcrypt.genSalt(10);

        //hash password
        const hashedPassword = await bcrypt.hash(user.password, salt);

        //Override the plain password with the Hashed one
        user.password = hashedPassword;
        next();
    }
    catch(err) {
            next(err);
    }
})


userSchema.methods.comparePassword = async function(candidatePassword) {
     try {
        //Use bcrypt  to compare the provided password with the hashed password
        const isMatch = await bcrypt.compare(candidatePassword, this.password);
        return isMatch;
     }
     catch(err) {
        throw err;
     }
}



//creating user model
const User = mongoose.model('User', userSchema);
module.exports = User;