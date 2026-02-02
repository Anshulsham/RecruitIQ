const express = require('express');
const passport = require('passport');
const router = express.Router();
const { 
    signup, 
    login, 
    logout, 
    refresh 
} = require('../controllers/recruiterAuthController');
const { startVerification, finalizeJoin } = require('../controllers/interviewAuthController');

/**
 * RECRUITER LOCAL AUTH (Manual)
 */
router.post('/signup', signup);
router.post('/login', login);
router.get('/logout', logout);
router.get('/refresh', refresh);

/**
 * CANDIDATE GOOGLE AUTH (The Handshake)
 */

// STEP 1: The link in the candidate's email hits this first
// URL: /api/auth/verify-invite?token=...
router.get('/verify-invite', startVerification);

// STEP 2: Triggered by startVerification after saving the cookie
router.get('/google', passport.authenticate('google-candidate', { 
    scope: ['profile', 'email'],
    prompt: 'select_account' 
}));

// STEP 3: Google returns here. We use finalizeJoin to check the email match.
router.get('/google/callback', 
    passport.authenticate('google-candidate', { 
        session: true, // Keep session true to access req.user
        failureRedirect: `${process.env.CLIENT_URL}/login?error=google_failed` 
    }),
    finalizeJoin 
);

module.exports = router;