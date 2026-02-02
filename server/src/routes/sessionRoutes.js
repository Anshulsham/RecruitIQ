
const express = require('express');
const router = express.Router();

const { createSession, endInterview, getRecruiterSessions, deleteSession } = require('../controllers/sessionController');
const userMiddleware = require('../middleware/userMiddleware');
const planMiddleware = require('../middleware/planMiddleware');

router.post('/create', userMiddleware, planMiddleware, createSession);

// LINE 11: This was crashing because getRecruiterSessions was undefined
router.get('/list', userMiddleware, getRecruiterSessions); 

router.post('/end', userMiddleware, endInterview);
router.delete('/delete/:sessionId', userMiddleware, deleteSession);

module.exports = router;