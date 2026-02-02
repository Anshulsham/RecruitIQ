const InterviewSession = require('../models/InterviewSession');
const jwt = require('jsonwebtoken');

exports.verifyInviteToken = async (req, res) => {
    try {
        const { token } = req.query;

        // 1. Find the session with this token
        const session = await InterviewSession.findOne({ inviteToken: token });

        if (!session) {
            return res.status(404).json({ message: "Invalid or expired invite link." });
        }

        // 2. Check if the interview is still valid
        if (session.status === 'completed' || session.status === 'expired') {
            return res.status(400).json({ message: "This interview session is no longer active." });
        }

        // 3. Store the session ID in a temporary cookie for the OAuth callback to read
        res.cookie('attemptingSessionId', session._id, { 
            httpOnly: true, 
            maxAge: 30 * 60 * 1000, // 30 mins
            sameSite: 'lax' 
        });
        
        // 4. Redirect to the Google Auth route
        // Note: Ensure your route is /api/auth/google as per your index.js
        res.redirect('/api/auth/google'); 
    } catch (err) {
        console.error("Invite Verification Error:", err);
        res.status(500).json({ message: "Verification system error" });
    }
};

exports.verifyCandidateIdentity = async (req, res) => {
    try {
        // req.user is populated by Passport.js after Google OAuth
        const authenticatedEmail = req.user.emailId; 
        const sessionId = req.cookies.attemptingSessionId;

        if (!sessionId) {
            return res.status(400).send("Session context lost. Please click the link in your email again.");
        }

        const session = await InterviewSession.findById(sessionId);
        if (!session) return res.status(404).send("Interview session not found.");

        // --- THE IMPERSONATION KILLER ---
        // Verifies the Google Account email matches the invited email
        if (session.candidateEmail !== authenticatedEmail) {
            return res.status(403).send(`Access Denied: You must log in with ${session.candidateEmail}. You are logged in as ${authenticatedEmail}.`);
        }

        // 5. Success! Issue a short-lived Session-Specific JWT
        const sessionToken = jwt.sign(
            { 
                _id: req.user._id, 
                sessionId: session._id, 
                role: 'candidate',
                purpose: 'interview_access' 
            },
            process.env.JWT_SECRET,
            { expiresIn: '3h' } // Interview access valid for 3 hours
        );

        // Clear the temporary tracking cookie
        res.clearCookie('attemptingSessionId');

        // Set the secure sessionToken
        res.cookie('sessionToken', sessionToken, { 
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax'
        });

        // Redirect directly to the Interview Room
        res.redirect(`${process.env.CLIENT_URL}/interview/${session._id}`);

    } catch (err) {
        console.error("Identity Verification Error:", err);
        res.status(500).send("Critical identity verification failure.");
    }
};