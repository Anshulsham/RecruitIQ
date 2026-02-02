const axios = require('axios');
const InterviewSession = require('../models/InterviewSession');

const generateAISummary = async (session) => {
    try {
        // Debugging logs to verify data exists before calling AI
        console.log("📝 AI Engine processing Session:", session._id);
        console.log("📝 Code Length:", session.documentContent?.length || 0);
        console.log("📝 Notes Length:", session.recruiterNotes?.length || 0);

        const prompt = `
            You are an expert technical interviewer. Analyze the following interview data strictly:
            
            CANDIDATE: ${session.candidateName || 'Unknown'}
            
            ### CODE WRITTEN BY CANDIDATE:
            """
            ${session.documentContent || 'THE CANDIDATE DID NOT WRITE ANY CODE.'}
            """
            
            ### RECRUITER'S INTERNAL NOTES:
            """
            ${session.recruiterNotes || 'NO NOTES PROVIDED.'}
            """
            
            INSTRUCTIONS:
            1. Evaluate the code quality, logic, and syntax.
            2. Summarize the recruiter's observations.
            3. Provide a 'Hire', 'No Hire', or 'Strong Hire' recommendation.
            4. If the code section is empty, explicitly state that no technical work was performed.
            
            FORMAT: Use clear headings and bullet points.
        `;

        const model = "gemini-2.5-flash"; 
        const url = `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;

        const response = await axios.post(url, {
            contents: [{ parts: [{ text: prompt }] }]
        }, { headers: { 'Content-Type': 'application/json' } });

        const aiSummary = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!aiSummary) throw new Error("AI Engine returned an empty response.");

        // Save AI analysis back to the session for the PDF Generator
        await InterviewSession.findByIdAndUpdate(session._id, { aiAnalysis: aiSummary });

        console.log(`🤖 AI Summary (Flash) generated successfully.`);
        return aiSummary;

    } catch (err) {
        const errorMsg = err.response?.data?.error?.message || err.message;
        console.error("AI Generation Failed:", errorMsg);
        throw new Error("AI analysis failed: " + errorMsg);
    }
};

module.exports = { generateAISummary };