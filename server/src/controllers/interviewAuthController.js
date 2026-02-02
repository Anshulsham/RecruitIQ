const jwt = require('jsonwebtoken');
const InterviewSession = require('../models/InterviewSession');

/**
 * PHASE 1: Triggered when candidate clicks the email link
 * URL: /api/interview-auth/verify-invite?token=...
 */
exports.startVerification = async (req, res) => {
    try {
        const { token } = req.query;
        if (!token) return res.redirect(`${process.env.CLIENT_URL}/join-error?reason=no_token`);

        // Verify token exists and is valid before even going to Google
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Store the invite token in a temporary cookie to persist across Google Redirect
        res.cookie('pendingInviteToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 10 * 60 * 1000 // 10 minutes
        });

        // Redirect to the Google Auth route
        res.redirect(`http://localhost:5000/api/auth/google`);
    } catch (err) {
        res.redirect(`${process.env.CLIENT_URL}/join-error?reason=invalid_token`);
    }
};

/**
 * PHASE 2: Called by your Google Callback route after passport finishes
 */
exports.finalizeJoin = async (req, res) => {
    try {
        const inviteToken = req.cookies.pendingInviteToken;
        const authenticatedUser = req.user; // Populated by Passport

        if (!inviteToken || !authenticatedUser) {
            return res.redirect(`${process.env.CLIENT_URL}/join-error?reason=session_lost`);
        }

        const decoded = jwt.verify(inviteToken, process.env.JWT_SECRET);
        const session = await InterviewSession.findById(decoded.sessionId);

        // Security Check: Email Match
        if (session.candidateEmail.toLowerCase() !== authenticatedUser.emailId.toLowerCase()) {
            return res.redirect(`${process.env.CLIENT_URL}/join-error?reason=email_mismatch`);
        }

        // Issue the final Session JWT
        const sessionToken = jwt.sign(
            { 
                userId: authenticatedUser._id, 
                role: 'candidate', 
                sessionId: session._id, 
                purpose: 'interview_access' 
            },
            process.env.JWT_SECRET,
            { expiresIn: '4h' }
        );

        res.cookie('sessionToken', sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 4 * 60 * 60 * 1000 
        });

        res.clearCookie('pendingInviteToken');
        
        // Final Redirect to the actual frontend room
        res.redirect(`${process.env.CLIENT_URL}/interview/${session._id}`);

    } catch (error) {
        res.redirect(`${process.env.CLIENT_URL}/join-error?reason=internal_error`);
    }
};