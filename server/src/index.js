const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const passport = require('passport'); // ADDED: Required to use the passport object
const session = require('express-session'); // ADDED: Required for OAuth state persistence
const path = require('path');
const fs = require('fs');

// Environment and Config
require('dotenv').config();
require('./config/passport'); // Executes the strategy registrations

const connectDB = require('./config/db');
const sessionAuthMiddleware = require('./middleware/sessionAuthMiddleware');
const socketMain = require('./sockets/socketMain');

// Routes
const sessionRoutes = require('./routes/sessionRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const interviewAuthRoutes = require('./routes/interviewAuthRoutes');
const authRoutes = require('./routes/authRoutes');

// Workers
require('./workers/inviteWorker');

const app = express();
const server = http.createServer(app);

// 1. Middleware
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// 2. Session Setup (REQUIRED for Passport Google Strategy)
app.use(session({
    secret: process.env.SESSION_SECRET || 'interview_sync_secret',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false, // Set to true if using HTTPS
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// 3. Initialize Passport
app.use(passport.initialize());
app.use(passport.session()); // Allows persistent login sessions

// 4. Static Folder for PDF Reports
const reportsDir = path.join(__dirname, 'public/reports');
if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
}
app.use('/reports', express.static(reportsDir));
app.use('/reports', express.static(path.join(__dirname, '../public/reports')));
// 5. API Routes
app.use('/api/session', sessionRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/interview-auth', interviewAuthRoutes);
app.use('/api/auth', authRoutes);

// 6. Socket.io Setup
const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        methods: ["GET", "POST"],
        credentials: true
    }
});

io.use(sessionAuthMiddleware);
socketMain(io);

// 7. Database & Server Start
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    server.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
        console.log(`📅 Invite Worker is monitoring scheduled interviews...`);
    });
}).catch((err) => {
    console.error("❌ Critical: Database connection failed", err);
    process.exit(1);
});