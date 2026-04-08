const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const emailService = require("../services/email.service");
const tokenBlacklistModel = require("../models/blackList.model");

/**
 * - user registration controller
 * - POST /api/auth/register
 */

async function UserRegisterController(req, res) {
    const { email, name, password } = req.body;

    const isExists = await userModel.findOne({ 
       email: email 
    });
  
    if (isExists) {
        return res.status(422).json({
            message: "User already exists with this email",
            status: "failed"
        });
    }

    const user = await userModel.create({
        email,
        name,
        password
    });

     const token = jwt.sign({userId: user._id}, process.env.JWT_SECRET, {expiresIn: "3d"})
     res.cookie("token", token);

    // Send registration email
    try {
        await emailService.sendRegistraionEmail(user.email, user.name);
    } catch (emailError) {
        console.error('Failed to send registration email:', emailError);
        // Don't fail registration if email fails, just log it
    }

    return res.status(201).json({
        user: {
            email: user.email,
            name: user.name,
            id: user._id
        },
        token
    });
}

/**
 * - user login controller          
 * - POST /api/auth/login   
 */
    
async function UserLoginController(req, res) {
    const { email, password } = req.body;

    const user = await userModel.findOne({ email }).select("+password");

    if (!user) {
        return res.status(401 ).json({
            message: "User not found",
            status: "failed"
        });
    }

    const isValidPassword = await user.comparePassword(password);

    if (!isValidPassword) {
        return res.status(401).json({
            message: "Invalid credentials",
            status: "failed"
        });
    }

    const token = jwt.sign({userId: user._id}, process.env.JWT_SECRET, {expiresIn: "3d"})
    res.cookie("token", token);

    return res.status(200).json({
        user: {
            email: user.email,
            name: user.name,
            id: user._id
        },
        token
    });
}

/**
 * - user logout controller
 * - POST /api/auth/logout
 */

async function UserLogoutController(req, res) {
    const token = req.cookies.token || req.header("Authorization")?.split(" ")[1];  
    if (!token) {
        return res.status(400).json({
            message: "User logged out successfully"
        });
    }   


    await tokenBlacklistModel.create({
        token: token
    });

    res.clearCookie("token")


    res.status(200).json({
        message: "User logged out successfully"
    });     
}



module.exports = {
    UserRegisterController,
    UserLoginController,
    UserLogoutController
};