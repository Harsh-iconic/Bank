const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const tokenBlacklistModel = require("../models/blackList.model");

async function authMiddleware(req, res, next) {

    const token = req.cookies.token || req.header("Authorization")?.split(" ")[1];
    if (!token) {
        return res.status(401).json({ 
            message: "Unauthorized access. No token provided." 
        });
    }

    const isblacklisted = await tokenBlacklistModel.findOne({ token: token });
    if (isblacklisted) {
        return res.status(401).json({ 
            message: "Unauthorized access. Token is invalid." 
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const user = await userModel.findById(decoded.userId);

        req.user = user; // Attach user to request object for downstream use
        return next();

    } catch (err) {
        return res.status(401).json({ 
            message: "Unauthorized access, token is invalid." 
        });
    }
}


async function authSystemUserMiddleware(req, res, next) {

    const token = req.cookies.token || req.header("Authorization")?.split(" ")[1];
    if (!token) {
        return res.status(401).json({ 
            message: "Unauthorized access. No token provided." 
        });
    }

    const isblacklisted = await tokenBlacklistModel.findOne({ token: token });
    if (isblacklisted) {
        return res.status(401).json({ 
            message: "Unauthorized access. Token is invalid." 
        });
    }


    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const user = await userModel.findById(decoded.userId).select("+systemUser");

        if (!user.systemUser) {
            return res.status(403).json({ 
                message: "Access denied. Only system users can access this resource." 
            });
        }

        req.user = user; // Attach user to request object for downstream use
        return next();

    } catch (err) {
        return res.status(401).json({ 
            message: "Unauthorized access, token is invalid." 
        });
    }
}

module.exports ={
    authMiddleware,
    authSystemUserMiddleware
} 