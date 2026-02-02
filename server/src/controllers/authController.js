const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const redisClient = require('../config/redis');

/**
 * HELPER: Generate Access & Refresh Tokens
 * Stores Refresh Token in Redis for instant revocation/rotation
 */
const generateTokens = async (user) => {
    const accessToken = jwt.sign(
        { _id: user._id, role: user.role, plan: user.plan, email: user.emailId },
        process.env.JWT_SECRET,
        { expiresIn: '15m' } // Short-lived for security
    );

    const refreshToken = jwt.sign(
        { _id: user._id },
        process.env.REFRESH_SECRET,
        { expiresIn: '7d' }
    );

    // Store Refresh Token in Redis (UserId -> Token)
    // EX: 7 days in seconds
    await redisClient.set(`refresh_token:${user._id}`, refreshToken, {
        EX: 7 * 24 * 60 * 60 
    });

    return { accessToken, refreshToken };
};

/**
 * HELPER: Set HttpOnly Cookies
 */
const setTokenCookies = (res, accessToken, refreshToken) => {
    res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000 // 15 mins
    });

    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
};

// --- MANUAL SIGNUP ---
exports.signup = async (req, res) => {
    try {
        const { firstName, lastName, emailId, password } = req.body;
        const existingUser = await User.findOne({ emailId });
        if (existingUser) return res.status(400).json({ message: "Email already registered" });

        const newUser = await User.create({ firstName, lastName, emailId, password, role: 'recruiter' });
        
        const { accessToken, refreshToken } = await generateTokens(newUser);
        setTokenCookies(res, accessToken, refreshToken);

        res.status(201).json({ success: true, user: { firstName, emailId, role: newUser.role } });
    } catch (err) {
        res.status(500).json({ message: "Error creating account" });
    }
};

// --- MANUAL LOGIN ---
exports.login = async (req, res) => {
    try {
        const { emailId, password } = req.body;
        const user = await User.findOne({ emailId }).select('+password');

        if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const { accessToken, refreshToken } = await generateTokens(user);
        setTokenCookies(res, accessToken, refreshToken);

        res.json({ success: true, user: { firstName: user.firstName, emailId: user.emailId } });
    } catch (err) {
        res.status(500).json({ message: "Login failed" });
    }
};
// --- SECURE LOGOUT ---
exports.logout = async (req, res) => {
    try {
        const { accessToken } = req.cookies;
        const userId = req.result?._id; // Populated by userMiddleware

        // 1. Blacklist current Access Token
        if (accessToken) {
            const decoded = jwt.decode(accessToken);
            const ttl = decoded.exp - Math.floor(Date.now() / 1000);
            if (ttl > 0) await redisClient.set(`blacklist:${accessToken}`, 'true', { EX: ttl });
        }

        // 2. Remove Refresh Token from Redis
        if (userId) await redisClient.del(`refresh_token:${userId}`);

        res.clearCookie('accessToken');
        res.clearCookie('refreshToken');
        res.json({ success: true, message: "Logged out" });
    } catch (err) {
        res.status(500).json({ message: "Logout failed" });
    }
};