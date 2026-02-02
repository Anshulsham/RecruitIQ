// server/src/sockets/socketMain.js
const InterviewSession = require('../models/InterviewSession');
const { generateAISummary } = require('../utils/aiService');
const generateInterviewPDF = require('../utils/pdfGenerator');

const socketMain = (io) => {
    io.on("connection", async (socket) => {
        const { userId, userRole, sessionId } = socket;
        if (!sessionId) return socket.disconnect();

        const lobbyRoom = `lobby:${sessionId}`;
        const activeRoom = `active:${sessionId}`;

        socket.emit('room_joined', { role: userRole });

        if (userRole === 'recruiter') {
            socket.join(activeRoom);
            const waitingSockets = await io.in(lobbyRoom).fetchSockets();
            if (waitingSockets.length > 0) {
                socket.emit("candidate_entered_lobby", {
                    socketId: waitingSockets[0].id,
                    userId: waitingSockets[0].userId
                });
            }
        } else {
            socket.join(lobbyRoom);
            io.to(activeRoom).emit("candidate_entered_lobby", { socketId: socket.id, userId });
        }

        socket.on("approve_candidate", async (data) => {
            if (userRole !== 'recruiter') return;
            const candidateSocket = io.sockets.sockets.get(data.candidateSocketId);
            
            if (candidateSocket) {
                candidateSocket.leave(lobbyRoom);
                candidateSocket.join(activeRoom);
                
                io.to(data.candidateSocketId).emit("entry_approved", { recruiterId: socket.id });
                
                // PASS the candidateId so the recruiter can lock it for WebRTC stability
                socket.emit("hide_admit_button", { candidateId: data.candidateSocketId });

                const session = await InterviewSession.findByIdAndUpdate(
                    sessionId, 
                    { status: 'live', isCandidateJoined: true },
                    { new: true }
                );

                const timeoutMs = (session.duration || 60) * 60000;
                setTimeout(async () => {
                    const currentSession = await InterviewSession.findById(sessionId);
                    if (currentSession && currentSession.status !== 'completed') {
                        io.to(activeRoom).emit("session_timeout", { message: "Interview time limit reached." });
                        candidateSocket.disconnect();
                        await InterviewSession.findByIdAndUpdate(sessionId, { status: 'expired' });
                    }
                }, timeoutMs);
            }
        });

        // --- SCREEN SHARE RELAYS (CRITICAL FOR RECRUITER TO SEE SCREEN) ---
        socket.on("screen_offer", (data) => io.to(data.to).emit("screen_offer", { offer: data.offer, from: socket.id }));
        socket.on("screen_answer", (data) => io.to(data.to).emit("screen_answer", { answer: data.answer, from: socket.id }));
        socket.on("screen_ice_candidate", (data) => io.to(data.to).emit("screen_ice_candidate", { candidate: data.candidate, from: socket.id }));
        socket.on("screen_stop", (data) => io.to(data.to).emit("screen_stop", { from: socket.id }));

        // --- CAMERA & AUDIO RELAYS ---
        socket.on("webrtc_offer", (data) => io.to(data.to).emit("webrtc_offer", { offer: data.offer, from: socket.id }));
        socket.on("webrtc_answer", (data) => io.to(data.to).emit("webrtc_answer", { answer: data.answer, from: socket.id }));
        socket.on("webrtc_ice_candidate", (data) => io.to(data.to).emit("webrtc_ice_candidate", { candidate: data.candidate, from: socket.id }));
        socket.on("request_connection", (data) => io.to(data.to).emit("request_connection", { from: socket.id }));

        // --- OTHER UTILITIES ---
        socket.on("code_change", (data) => socket.to(activeRoom).emit("code_change", data));
        socket.on("save_document_content", async (content) => {
            await InterviewSession.findByIdAndUpdate(sessionId, { documentContent: content });
        });
        socket.on("save_private_notes", async (notes) => {
            if (userRole === 'recruiter') await InterviewSession.findByIdAndUpdate(sessionId, { recruiterNotes: notes });
        });
        socket.on("generate_ai_summary", async () => {
            if (userRole !== 'recruiter') return;
            try {
                let session = await InterviewSession.findById(sessionId);
                const summaryText = await generateAISummary(session);
                session.aiAnalysis = summaryText;
                const relativePath = await generateInterviewPDF(session);
                const downloadUrl = `${process.env.BACKEND_URL || 'http://localhost:5000'}${relativePath}`;
                socket.emit("report_ready", { url: downloadUrl });
            } catch (err) {
                socket.emit("ai_summary_error", { message: "Report generation failed." });
            }
        });
    });
};

module.exports = socketMain;