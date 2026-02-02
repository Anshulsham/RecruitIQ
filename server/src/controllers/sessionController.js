const InterviewSession = require('../models/InterviewSession');
const User = require('../models/User');

// 1. Create a new session with robust Conflict Validation
const createSession = async (req, res) => {
    try {
        const recruiterId = req.result._id; 
        const { 
            candidateName, 
            candidateEmail, 
            scholarNo, 
            collegeName, 
            resumeLink, 
            scheduledTime 
        } = req.body;

        // Validation: Future time only
        const newStartTime = new Date(scheduledTime);
        if (newStartTime <= new Date()) {
            return res.status(400).json({ message: "Interview must be scheduled for a future time." });
        }

        // --- ENHANCED CONFLICT CHECK ---
        const duration = req.allowedDuration || 60; // Default to 60 if not provided
        const newEndTime = new Date(newStartTime.getTime() + duration * 60000);

        // Find any session that overlaps with this new time window
        const overlappingSession = await InterviewSession.findOne({
            recruiterId,
            status: 'scheduled', // Only check against active upcoming interviews
            $and: [
                {
                    // Existing session starts before the new session ends
                    scheduledTime: { $lt: newEndTime }
                },
                {
                    // Existing session ends after the new session starts
                    $expr: {
                        $gt: [
                            { $add: ["$scheduledTime", { $multiply: ["$duration", 60000] }] },
                            newStartTime
                        ]
                    }
                }
            ]
        });

        if (overlappingSession) {
            const conflictTime = new Date(overlappingSession.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            return res.status(400).json({ 
                success: false,
                message: `Time Slot Conflict: You already have an interview scheduled at ${conflictTime} for ${overlappingSession.duration} minutes.` 
            });
        }
        // --- END CONFLICT CHECK ---

        const newSession = await InterviewSession.create({
            recruiterId,
            candidateName,
            candidateEmail,
            scholarNo,
            collegeName,
            resumeLink,
            scheduledTime,
            duration: duration, 
            status: 'scheduled',
            invitationSent: false
        });

        // Increment count for plan tracking
        await User.findByIdAndUpdate(recruiterId, { $inc: { roomsCreatedCount: 1 } });

        res.status(201).json({
            success: true,
            message: "Interview Session Scheduled Successfully",
            sessionId: newSession._id
        });

    } catch (err) {
        console.error("Session Creation Error:", err);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

// 2. Fetch all sessions for a specific recruiter
const getRecruiterSessions = async (req, res) => {
    try {
        const recruiterId = req.result._id; 
        
        const sessions = await InterviewSession.find({ recruiterId })
            .sort({ scheduledTime: -1 }); 

        res.status(200).json({
            success: true,
            sessions
        });
    } catch (err) {
        console.error("Fetch Sessions Error:", err);
        res.status(500).json({ message: "Failed to fetch sessions" });
    }
};

// 3. End an active interview
const endInterview = async (req, res) => {
    try {
        const { sessionId } = req.body;
        const recruiterId = req.result._id;

        const session = await InterviewSession.findOne({ _id: sessionId, recruiterId });
        if (!session) return res.status(404).json({ message: "Session not found" });

        session.status = 'completed';
        await session.save();

        res.status(200).json({ 
            message: "Interview ended successfully.",
            redirectUrl: "/dashboard" 
        });

    } catch (err) {
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const deleteSession = async (req, res) => {
    try {
        const { sessionId } = req.params; // Get ID from URL
        const recruiterId = req.result._id;

        const session = await InterviewSession.findOneAndDelete({ 
            _id: sessionId, 
            recruiterId: recruiterId 
        });

        if (!session) {
            return res.status(404).json({ message: "Session not found or unauthorized" });
        }

        res.status(200).json({ 
            success: true, 
            message: "Interview session deleted successfully" 
        });

    } catch (err) {
        console.error("Delete Session Error:", err);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

module.exports = { 
    createSession, 
    getRecruiterSessions, 
    endInterview,
    deleteSession
};