const cron = require('node-cron');
const jwt = require('jsonwebtoken');
const InterviewSession = require('../models/InterviewSession');
const { sendEmail } = require('../services/emailService');

/**
 * WORKER: Automated Invitation Dispatcher
 * Frequency: Every 1 minute
 * Logic: Scans for 'scheduled' sessions starting in the next 15 minutes
 */
cron.schedule('* * * * *', async () => {
    try {
        const now = new Date();
        const fifteenMinsFromNow = new Date(now.getTime() + 15 * 60 * 1000);

        // 1. Find sessions that need invites sent
        const pendingSessions = await InterviewSession.find({
            scheduledTime: { $lte: fifteenMinsFromNow, $gt: now },
            invitationSent: false,
            status: 'scheduled'
        });

        if (pendingSessions.length > 0) {
            console.log(`🤖 Worker: Found ${pendingSessions.length} pending invitations.`);
        }

        for (let session of pendingSessions) {
            // 2. Generate the Short-lived Invite Token (Phase A)
            // Payload matches the verification logic in interviewAuthController
            const inviteToken = jwt.sign(
                { 
                    sessionId: session._id, 
                    email: session.candidateEmail, 
                    role: 'candidate',
                    purpose: 'interview_invite' 
                },
                process.env.JWT_SECRET,
                { expiresIn: '30m' } // Valid for 30 mins (gives candidate time to join)
            );

            // 3. Persist the token to DB for verification later
            session.inviteToken = inviteToken;
            session.invitationSent = true;
            await session.save();

            // 4. Construct the Magic Link
            const joinLink = `http://localhost:5000/api/auth/verify-invite?token=${inviteToken}`;
            
            const candidateHtml = `
                <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; padding: 20px; border-radius: 10px;">
                    <h2 style="color: #4F46E5;">Technical Interview Invitation</h2>
                    <p>Hello <strong>${session.candidateName}</strong>,</p>
                    <p>Your technical interview is scheduled to start shortly.</p>
                    <div style="margin: 30px 0;">
                        <a href="${joinLink}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                            Join Interview Room
                        </a>
                    </div>
                    <p style="color: #64748b; font-size: 14px;">
                        <strong>Security Note:</strong> You will be required to sign in with your Google account (${session.candidateEmail}) to verify your identity.
                    </p>
                    <p style="color: #94a3b8; font-size: 12px;">If the button doesn't work, use this link: <br/> ${joinLink}</p>
                </div>
            `;

            // 5. Dispatch (Uncomment sendEmail once configured)
            await sendEmail(session.candidateEmail, "Join Your Technical Interview", candidateHtml);
            
            console.log(`✅ Invite dispatched for Session: ${session._id} to ${session.candidateEmail}`);
        }
    } catch (error) {
        console.error("❌ Worker Error:", error);
    }
});