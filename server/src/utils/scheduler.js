const cron = require('node-cron');
const InterviewSession = require('../models/InterviewSession');
const { sendEmail } = require('./emailService');

const startEmailScheduler = () => {
    // Runs every minute
    cron.schedule('* * * * *', async () => {
        try {
            const now = new Date();
            const tenMinutesLater = new Date(now.getTime() + 10 * 60000);
            const nineMinutesLater = new Date(now.getTime() + 9 * 60000);

            // Find interviews starting in ~10 minutes
            const upcomingInterviews = await InterviewSession.find({
                status: 'scheduled',
                scheduledTime: { $gte: nineMinutesLater, $lte: tenMinutesLater }
            });

            for (const session of upcomingInterviews) {
                const inviteLink = `${process.env.CLIENT_URL}/interview/join?token=${session.inviteToken}`;
                
                const candidateEmailHtml = `
                    <h1>Your Interview Invite</h1>
                    <p>Hello ${session.candidateName},</p>
                    <p>Your interview is starting in 10 minutes.</p>
                    <a href="${inviteLink}" style="padding: 10px 20px; background: blue; color: white; text-decoration: none;">Join Interview Room</a>
                    <p>Note: You will need to authenticate and wait for the recruiter to admit you.</p>
                `;

                await sendEmail(session.candidateEmail, "Urgent: Your Interview Link", candidateEmailHtml);
                
                // Update status to prevent double-sending if cron runs twice
                // We don't set it to 'live' yet; just mark that email is sent
                // Or simply rely on the time-window query.
            }
        } catch (err) {
            console.error("Cron Job Error:", err);
        }
    });
};

module.exports = startEmailScheduler;