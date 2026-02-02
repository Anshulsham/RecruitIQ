const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
    recruiterId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Candidate Details
    candidateName: { type: String, required: true },
    candidateEmail: { type: String, required: true },
    scholarNo: { type: String, required: true },
    collegeName: { type: String, required: true },
    resumeLink: { type: String },
    
    // Timing & Logic
    scheduledTime: { type: Date, required: true },
    duration: { 
        type: Number, 
        default: 60, 
        max: 90 
    }, 
    status: {
        type: String,
        enum: ['scheduled', 'live', 'completed', 'expired'],
        default: 'scheduled'
    },
    
    // Tracking & Automation
    invitationSent: { type: Boolean, default: false },
    isCandidateJoined: { type: Boolean, default: false },
    
    /** * FIX 1: Add sparse: true and unique: true. 
     * This prevents duplicate key errors when the token is null/undefined.
     */
    inviteToken: { 
        type: String, 
        unique: true, 
        sparse: true 
    }, 
    
    // Results (Stored for AI Summary)
    recruiterNotes: { type: String, default: "" },
    documentContent: { type: String, default: "" },
    summaryPdfUrl: String,

    /** * TTL INDEX: Automatic deletion.
     */
    expireAt: { 
        type: Date, 
        index: { expires: 0 } 
    }

}, { timestamps: true });

// Compound indexes
sessionSchema.index({ recruiterId: 1, scheduledTime: 1 });
sessionSchema.index({ scheduledTime: 1, invitationSent: 1 });

/** * FIX 2: Correcting the Pre-Save Hook.
 * We removed 'next' to avoid the "next is not a function" TypeError in async-style hooks.
 */
sessionSchema.pre('save', function() {
    if (this.scheduledTime && !this.expireAt) {
        // Expiration = Start Time + Duration (in mins) + 30 mins buffer
        const durationMs = (this.duration || 60) * 60000;
        const bufferMs = 30 * 60000; 
        
        // Ensure we calculate from a fresh Date object
        const startTime = new Date(this.scheduledTime);
        this.expireAt = new Date(startTime.getTime() + durationMs + bufferMs);
    }
});

const InterviewSession = mongoose.model("InterviewSession", sessionSchema);
module.exports = InterviewSession;