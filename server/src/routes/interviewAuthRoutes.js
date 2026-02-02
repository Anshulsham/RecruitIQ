const express = require('express');
const router = express.Router();
const { verifyInviteToken } = require('../controllers/candidateAuthController');

/**
 * CANDIDATE ENTRY GATEWAY
 */

// @route   GET /api/interview-auth/verify
// This is the link sent in the candidate's email (e.g., .../verify?token=JWT_HERE)
router.get('/verify', verifyInviteToken);

module.exports = router;