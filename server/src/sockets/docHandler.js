const Y = require('yjs');

// We create a map to store documents in memory while the session is active
const activeDocs = new Map();

const handleDocSync = (socket, io) => {
    const { sessionId } = socket;

    socket.on("doc_update", (update) => {
        // Broadcast the update to the other person in the room
        socket.to(`active:${sessionId}`).emit("doc_update", update);
        
        // In a real-world scenario, we would apply this update to 
        // a Y.Doc instance on the server to keep a "Master Copy"
    });

    // When the recruiter saves notes (Private)
    socket.on("save_private_notes", async (notes) => {
        if (socket.userRole !== 'recruiter') return;
        
        // We will implement the auto-save to MongoDB here
        // To keep the "Extreme Zero" flow, we'll wait for the Note Controller
    });
};

module.exports = { handleDocSync };