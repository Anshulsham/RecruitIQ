const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');
const path = require('path');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

router.post('/summarize', async (req, res) => {
    try {
        const { candidateName, code, privateNotes, sessionId } = req.body;

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `
            Analyze this technical interview for candidate: ${candidateName}.
            
            TECHNICAL CODE/DOCS:
            ${code || "No code provided"}
            
            RECRUITER PRIVATE NOTES:
            ${privateNotes || "No notes provided"}
            
            Provide a professional summary including:
            1. Executive Summary
            2. Technical Proficiency Rating (1-10)
            3. Key Strengths and Weaknesses
            4. Final Recommendation.
        `;
        
        // Generate Content
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const aiAnalysis = response.text();

        // --- PDF Generation Logic ---
        const doc = new PDFDocument({ margin: 50 });
        const fileName = `Summary_${candidateName}_${Date.now()}.pdf`;
        
        // Ensure path points correctly to your public/reports folder
        const filePath = path.join(__dirname, '../public/reports', fileName);

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

        const fileStream = fs.createWriteStream(filePath);
        doc.pipe(fileStream); 
        doc.pipe(res);        

        doc.fillColor('#1e293b').fontSize(24).text('Interview Evaluation Report', { align: 'center' });
        doc.moveDown().fontSize(10).fillColor('#64748b').text(`Candidate: ${candidateName}`);
        doc.text(`Generated on: ${new Date().toLocaleString()}`);
        doc.moveDown().path('M 50 145 L 550 145').stroke('#cbd5e1');

        doc.moveDown(2).fillColor('#4f46e5').fontSize(16).text('AI Analysis & Summary');
        doc.moveDown(0.5).fillColor('#334155').fontSize(11).text(aiAnalysis, { lineGap: 4 });

        doc.addPage().fillColor('#4f46e5').fontSize(16).text('Technical Content Snapshot');
        doc.moveDown().fillColor('#0f172a').font('Courier').fontSize(9).text(code || "No code shared.", {
            background: '#f1f5f9',
            indent: 10
        });

        doc.end();

    } catch (error) {
        console.error("❌ AI/PDF Route Error:", error);
        
        // Detailed Error Handling for Gemini 404
        if (error.status === 404) {
            return res.status(404).json({ 
                error: "AI Model not found. Try updating your SDK or using 'gemini-pro'.",
                details: error.message 
            });
        }

        if (!res.headersSent) {
            res.status(500).json({ error: "Processing Failed" });
        }
    }
});

module.exports = router;