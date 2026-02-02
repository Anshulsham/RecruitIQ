// server/src/middlewares/sessionAuthMiddleware.js
const jwt = require('jsonwebtoken');
const redisClient = require('../config/redis');
const InterviewSession = require('../models/InterviewSession');

const sessionAuthMiddleware = async (socket, next) => {
    try {
        const rawCookies = socket.handshake.headers.cookie;
        
        // 1. Get Data from the 'auth' object sent by client
        const { intendedRole, sessionId } = socket.handshake.auth;

        if (!rawCookies) return next(new Error("Authentication error: No cookies"));

        const cookies = rawCookies.split(';').reduce((acc, c) => {
            const [k, v] = c.trim().split('=');
            if (k && v) acc[k.trim()] = v;
            return acc;
        }, {});

        // 2. EXCLUSIVE TOKEN SELECTION
        // If they claim to be a recruiter, we ONLY look for accessToken
        let token;
        if (intendedRole === 'recruiter') {
            token = cookies['accessToken'];
        } else {
            token = cookies['sessionToken'];
        }
        
        if (!token) {
            return next(new Error(`Missing ${intendedRole === 'recruiter' ? 'accessToken' : 'sessionToken'}`));
        }

        // 3. Redis Blacklist Check
        const isBlacklisted = await redisClient.get(`blacklist:${token}`);
        if (isBlacklisted) return next(new Error("Token revoked"));

        // 4. Verify JWT
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // 5. SECURITY CROSS-CHECK
        // Prevent a candidate from pretending to be a recruiter even if they have both cookies
        if (decoded.role !== intendedRole) {
            return next(new Error("Role mismatch: Unauthorized access"));
        }

        // 6. Populate Socket Object
        socket.userId = decoded._id || decoded.userId;
        socket.userRole = decoded.role;
        socket.sessionId = sessionId || decoded.sessionId;

        if (!socket.sessionId) return next(new Error("Session context missing"));

        // 7. TIME WINDOW ENFORCEMENT (Strictly for Candidates)
        if (socket.userRole === 'candidate') {
            const session = await InterviewSession.findById(socket.sessionId);
            if (!session) return next(new Error("Session not found"));

            const now = new Date();
            const scheduledTime = new Date(session.scheduledTime);
            const startTimeWindow = new Date(scheduledTime.getTime() - 15 * 60 * 1000); 
            const endTimeWindow = new Date(scheduledTime.getTime() + (session.duration * 60 * 1000));

            if (now < startTimeWindow) {
                return next(new Error(`Window opens at ${startTimeWindow.toLocaleTimeString()}`));
            }
            if (now > endTimeWindow) {
                return next(new Error("Interview session expired."));
            }
        }

        console.log(`✅ ${socket.userRole.toUpperCase()} Verified | Session: ${socket.sessionId}`);
        next();
    } catch (err) {
        console.error("Socket Auth Error:", err.message);
        next(new Error("Authentication failed"));
    }
};

module.exports = sessionAuthMiddleware;