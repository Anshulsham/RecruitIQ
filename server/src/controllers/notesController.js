const InterviewSession = require('../models/InterviewSession');

const updatePrivateNotes = async (req, res) => {
    try {
        const { sessionId, notes } = req.body;
        const recruiterId = req.result._id;

        // Ensure the recruiter owns this session
        const session = await InterviewSession.findOne({ _id: sessionId, recruiterId });

        if (!session) {
            return res.status(403).json({ message: "Unauthorized access to this session." });
        }

        session.recruiterNotes = notes;
        await session.save();

        res.status(200).json({ message: "Notes saved successfully" });
    } catch (err) {
        res.status(500).json({ message: "Error saving notes" });
    }
};

module.exports = { updatePrivateNotes };