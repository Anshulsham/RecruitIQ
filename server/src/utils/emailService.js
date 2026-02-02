const nodemailer = require('nodemailer');

// 1. Configure the Transporter (Using Gmail or similar)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS // Use an 'App Password', not your login password
    }
});

const sendEmail = async (to, subject, htmlContent) => {
    try {
        const mailOptions = {
            from: `"InterviewSaaS" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            html: htmlContent
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`📧 Email sent to ${to}: ${info.messageId}`);
        return info;
    } catch (error) {
        console.error("❌ Email Service Error:", error);
        throw new Error("Failed to send email");
    }
};

module.exports = { sendEmail };