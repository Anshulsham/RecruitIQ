const jwt = require("jsonwebtoken");
const User = require("../models/User");
const redisClient = require("../config/redis");

const userMiddleware = async (req, res, next) => {
    try {
        // 1. Get Token from cookies (Handles both roles)
        const token = req.cookies.accessToken || req.cookies.sessionToken;
        
        if (!token) {
            return res.status(401).json({ message: "Authentication required, please login" });
        }

        // 2. SECURITY: Check if the token is blacklisted in Redis
        const isBlacklisted = await redisClient.get(`blacklist:${token}`);
        if (isBlacklisted) {
            return res.status(401).json({ message: "Session revoked. Please login again." });
        }

        // 3. Verify Token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // 4. Find User in DB
        // Recruiters use _id, Candidates (sessionToken) might use userId
        const userId = decoded._id || decoded.userId;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(401).json({ message: "User no longer exists" });
        }

        // 5. Attach data for next middleware/controller
        req.result = user;
        req.token = token; // Useful for logout logic
        req.userRole = decoded.role;
        
        next();
    } catch (err) {
        console.error("Auth Middleware Error:", err.message);
        res.status(401).json({ error: "Unauthorized", message: "Invalid or expired token" });
    }
};

module.exports = userMiddleware;