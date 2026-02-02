const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const generateInterviewPDF = async (session) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50 });
            const fileName = `Report_${session._id}.pdf`;
            const filePath = path.join(__dirname, `../../public/reports/${fileName}`);

            // Ensure directory exists
            if (!fs.existsSync(path.join(__dirname, '../../public/reports'))) {
                fs.mkdirSync(path.join(__dirname, '../../public/reports'), { recursive: true });
            }

            const stream = fs.createWriteStream(filePath);
            doc.pipe(stream);

            // --- PDF Layout Design ---
            doc.fontSize(20).text('Interview Evaluation Report', { align: 'center' });
            doc.moveDown();
            doc.fontSize(12).text(`Candidate: ${session.candidateName}`);
            doc.text(`College: ${session.collegeName || 'N/A'}`);
            doc.text(`Scholar No: ${session.scholarNo || 'N/A'}`);
            doc.text(`Date: ${new Date(session.scheduledTime).toLocaleDateString()}`);
            doc.moveDown();

            doc.fontSize(14).text('AI Summary & Recommendation', { underline: true });
            doc.fontSize(11).text(session.aiAnalysis || 'AI analysis pending...');
            doc.moveDown();

            doc.fontSize(14).text('Recruiter Notes', { underline: true });
            doc.fontSize(11).text(session.recruiterNotes || 'No notes provided.');
            doc.moveDown();

            doc.fontSize(14).text('Technical Code Snippet', { underline: true });
            doc.fontSize(10).font('Courier').text(session.documentContent || '// No code recorded');

            doc.end();

            stream.on('finish', () => {
                resolve(`/reports/${fileName}`); // Return the relative path
            });
        } catch (err) {
            reject(err);
        }
    });
};

module.exports = generateInterviewPDF;