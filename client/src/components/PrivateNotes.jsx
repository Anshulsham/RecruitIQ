// client/src/components/PrivateNotes.js
import React, { useState } from 'react';
import socket from '../socket';

const PrivateNotes = () => {
    const [notes, setNotes] = useState("");

    const handleChange = (e) => {
        const value = e.target.value;
        setNotes(value);
        // --- NEW: SAVE PRIVATE NOTES TO DB ---
        socket.emit("save_private_notes", value);
    };

    return (
        <div className="flex flex-col h-full bg-slate-900/80 border border-amber-500/20 rounded-2xl overflow-hidden shadow-xl">
            <div className="bg-amber-500/10 px-4 py-2 border-b border-amber-500/20 flex justify-between items-center">
                <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                    Private Recruiter Notes
                </span>
                <span className="text-[9px] text-amber-600 italic">Visible only to you</span>
            </div>
            <textarea
                value={notes}
                onChange={handleChange}
                placeholder="Write private feedback, rating, or observations here..."
                className="flex-1 p-4 bg-transparent text-slate-300 font-sans text-sm outline-none resize-none leading-relaxed placeholder:text-slate-700 selection:bg-amber-500/20"
                spellCheck="false"
            />
        </div>
    );
};

export default PrivateNotes;