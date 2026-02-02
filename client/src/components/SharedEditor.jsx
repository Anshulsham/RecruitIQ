// client/src/components/SharedEditor.js
import React, { useState, useEffect } from 'react';
import socket from '../socket';

const SharedEditor = ({ isLive }) => {
    const [content, setContent] = useState("");

    useEffect(() => {
        if (!isLive) return;

        socket.on("code_change", (newContent) => {
            setContent(newContent);
        });

        return () => socket.off("code_change");
    }, [isLive]);

    const handleChange = (e) => {
        const value = e.target.value;
        setContent(value);
        socket.emit("code_change", value);

        // --- NEW: AUTO-SAVE TO DB ---
        // We emit a separate event to tell the server to save this to the Database
        socket.emit("save_document_content", value);
    };

    return (
        <div className="flex flex-col h-full bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl">
            <div className="bg-slate-800/80 px-4 py-3 border-b border-slate-700 flex justify-between items-center backdrop-blur-md shrink-0">
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Collaborative Workspace</span>
                </div>
                <div className="text-[9px] font-mono text-slate-500 uppercase tracking-tight">Real-time Sync Active</div>
            </div>
            
            <textarea
                value={content}
                onChange={handleChange}
                placeholder="Type interview notes or code here..."
                className="flex-1 p-6 bg-transparent text-slate-300 font-mono text-sm outline-none resize-none leading-relaxed placeholder:text-slate-800 selection:bg-blue-500/30"
                spellCheck="false"
            />
        </div>
    );
};

export default SharedEditor;