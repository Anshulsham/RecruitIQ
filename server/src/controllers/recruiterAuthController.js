const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const redisClient = require('../config/redis');

// --- HELPERS ---
const generateTokens = async (user) => {
    // Standardized payload: used by userMiddleware & socketMain
    const payload = { 
        _id: user._id, 
        role: user.role, 
        plan: user.plan,
        email: user.emailId 
    };

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '15m' });
    
    // Refresh token only needs the ID to fetch the user later
    const refreshToken = jwt.sign({ _id: user._id }, process.env.REFRESH_SECRET, { expiresIn: '7d' });

    // Store Refresh Token in Redis for rotation/revocation
    await redisClient.set(`refresh_token:${user._id}`, refreshToken, { EX: 7 * 24 * 60 * 60 });

    return { accessToken, refreshToken };
};

const setTokenCookies = (res, accessToken, refreshToken) => {
    const commonOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
    };

    res.cookie('accessToken', accessToken, { ...commonOptions, maxAge: 15 * 60 * 1000 });
    res.cookie('refreshToken', refreshToken, { ...commonOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
};

// --- CONTROLLERS ---

exports.signup = async (req, res) => {
    try {
        const { firstName, lastName, emailId, password } = req.body;

        const existing = await User.findOne({ emailId });
        if (existing) return res.status(400).json({ message: "Email already exists" });

        // Password hashing is handled by User.js pre-save hook
        const newUser = await User.create({ firstName, lastName, emailId, password, role: 'recruiter' });
        
        const { accessToken, refreshToken } = await generateTokens(newUser);
        setTokenCookies(res, accessToken, refreshToken);

        res.status(201).json({ 
            success: true, 
            user: { firstName: newUser.firstName, emailId: newUser.emailId, role: newUser.role } 
        });
    } catch (err) {
        console.error("Signup Error:", err);
        res.status(500).json({ message: "Signup failed" });
    }
};

exports.login = async (req, res) => {
    try {
        const { emailId, password } = req.body;
        
        // Explicitly select password because of select:false in model
        const user = await User.findOne({ emailId }).select('+password');
        
        if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const { accessToken, refreshToken } = await generateTokens(user);
        setTokenCookies(res, accessToken, refreshToken);

        res.json({ 
            success: true, 
            user: { firstName: user.firstName, emailId: user.emailId, role: user.role } 
        });
    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).json({ message: "Login failed" });
    }
};

exports.refresh = async (req, res) => {
    try {
        const { refreshToken } = req.cookies;
        if (!refreshToken) return res.status(401).json({ message: "No refresh token" });

        const decoded = jwt.verify(refreshToken, process.env.REFRESH_SECRET);
        const storedToken = await redisClient.get(`refresh_token:${decoded._id}`);

        if (!storedToken || storedToken !== refreshToken) {
            return res.status(403).json({ message: "Token revoked" });
        }

        const user = await User.findById(decoded._id);
        const tokens = await generateTokens(user);
        setTokenCookies(res, tokens.accessToken, tokens.refreshToken);

        res.json({ success: true });
    } catch (err) {
        res.status(403).json({ message: "Session expired" });
    }
};

exports.logout = async (req, res) => {
    try {
        const { accessToken } = req.cookies;
        
        if (accessToken) {
            const decoded = jwt.decode(accessToken);
            if (decoded && decoded.exp) {
                const now = Math.floor(Date.now() / 1000);
                const ttl = decoded.exp - now;
                if (ttl > 0) {
                    await redisClient.set(`blacklist:${accessToken}`, 'true', { EX: ttl });
                }
            }
        }

        res.clearCookie('accessToken');
        res.clearCookie('refreshToken');
        res.json({ success: true, message: "Logged out safely" });
    } catch (err) {
        res.status(500).json({ message: "Logout failed" });
    }
};