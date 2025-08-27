const express = require("express");
const router = express.Router();
const User = require("../models/user");
const {jwtAuthMiddleware, genrateToken} = require('../jwt');

//POST method to add a User in db
router.post('/signUp', async (req, res) => {
    try{
        const data = req.body;  //Assuming the request body conatins the User data

        //check if there is already an admin user
        const adminUser = await User.findOne({role: 'admin'});
        if (data.role === 'admin' && adminUser) {
            return res.status(400).json({error: 'Admin user already exist'});
        }

        //validate Addhar Card Number must be exactly 12 digit
        if (!/^\d{12}$/.test(data.aadharCardNumber)) {
            return res.status(400).json({ error: 'Aadhar Card Number must be exactly 12 digits' });
        }

        //check if the a user with the same Addhar Card Number already exist
        const existingUser = await User.findOne({addharCardNumber: data.aadharCardNumber});
        if(existingUser) {
            return res.status(400).json({error: 'User with the same name already exist'});      
        }

        //Create a new User document using the mongoose model
        const newUser = new User(data);

        //save the new User to database
        const response = await newUser.save();
        console.log("data Saved");

        const payload = {
            id: response.id,
        }
        console.log(JSON.stringify(payload));
        const token = genrateToken(payload);
        console.log('Token created is', token);

        res.status(200).json({response: response, token: token});
    }
    catch(err){
        console.log(err);
        res.status(500).json({error: "Internal Server Error"});
    }
})


//Login Route
router.post('/login', async (req, res,) => {
    try {
        //Extract username and password from request body
        const {addharCardNumber, password} = req.body;

        //Find the user by username 
        const user = await User.findOne({addharCardNumber: addharCardNumber});

        //If user does not exist or password does not match, return error
        if(!user || !(await user.comparePassword(password))) {
            return res.status(401).json({errpr: 'Invalid username or password'});
        }


        //generate token
        const payload = {
            id: user.id,
        }
        const token = genrateToken(payload);

        //return token as response
        res.json({token})
    }
    catch(err) {
        console.log(err);
        res.status(500).json(({error: 'Internal server error'}));
    }
});


//profile route
router.get('/profile', jwtAuthMiddleware, async(req, res) => {
    try {
        const userData = req.user;

        const userId = userData.id;
        const user = await User.findById(userId);

        res.status(200).json({user});
    }
    catch(err) {
        console.log(err);
        res.status(500).json(({error: 'Internal server error'}));
    }
});




// put route to change password of the given user
router.put('/profile/password', jwtAuthMiddleware, async(req, res) => {
    try {
        const userId = req.user.id;     //extract the id from the token
       
        const {currPassword, newPassword} = req.body;  //extract curr and new passwords from req body

        //Find the user by username 
        const user = await User.findById(userId);

        //if password does not match, then return error
        if((!await user.comparePassword(currPassword))){
            return res.status(401).json({error: 'Invalid password'});
        }

        //update user's password
        user.password = newPassword;
        await user.save();

        console.log("password Updated");
        res.status(200).json({message: 'password updated'});
    }
    catch(err) {
        console.log(err);
        res.status(500).json({error: "Internal Server Error"});
    }
})


module.exports = router;