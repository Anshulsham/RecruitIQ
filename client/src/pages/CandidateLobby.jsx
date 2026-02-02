import React, { useEffect, useState } from 'react';
import socket from '../socket';
import VideoWindow from '../components/VideoWindow';
import SharedEditor from '../components/SharedEditor';
import { useWebRTC } from '../hooks/useWebRTC';

const CandidateLobby = () => {
    // Initial status is connecting
    const [status, setStatus] = useState('connecting');
    const [recruiterId, setRecruiterId] = useState(null);

    // Destructure everything including localStream from our hook
    const { 
        localStream,
        remoteStream, 
        isSharingScreen, 
        startScreenShare, 
        stopScreenShare 
    } = useWebRTC(status === 'approved', 'candidate', recruiterId);

    useEffect(() => {
        socket.connect();

        // When socket connects to server, move to waiting status
        socket.on('connect', () => {
            console.log("Connected to signaling server:", socket.id);
            setStatus('waiting');
        });

        socket.on('entry_approved', (data) => {
            console.log("Access Granted! Recruiter ID:", data.recruiterId);
            setRecruiterId(data.recruiterId);
            setStatus('approved');
        });

        return () => {
            socket.off('connect');
            socket.off('entry_approved');
            socket.disconnect();
        };
    }, []);

    return (
        <div className="h-screen w-full bg-slate-950 text-white flex flex-col p-4 overflow-hidden">
            
            {/* VIEW: Connecting or Waiting Lobby */}
            {(status === 'connecting' || status === 'waiting') && (
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center p-10 bg-slate-900 rounded-3xl border border-slate-800 shadow-2xl max-w-md w-full animate-in fade-in duration-500">
                        <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mx-auto mb-6"></div>
                        <h1 className="text-xl font-bold mb-2">
                            {status === 'connecting' ? 'Establishing Link...' : 'Waiting for Recruiter...'}
                        </h1>
                        <p className="text-slate-500 text-sm">Please stay on this page to start the session.</p>
                    </div>
                </div>
            )}

            {/* VIEW: Approved / Active Interview Session */}
            {status === 'approved' && (
                <div className="flex flex-col h-full gap-4 animate-in zoom-in duration-700">
                    <header className="flex justify-between items-center bg-slate-900/50 p-4 rounded-xl border border-slate-800 shrink-0 shadow-lg">
                        <div className="flex items-center gap-4">
                            <h1 className="text-lg font-bold tracking-tight">Interview Live</h1>
                            {isSharingScreen && (
                                <span className="text-[10px] bg-blue-500/10 text-blue-400 px-3 py-1 rounded-full border border-blue-500/20 animate-pulse uppercase font-bold">
                                    🔴 Presenting Screen
                                </span>
                            )}
                        </div>
                        <div className="flex gap-3">
                            <button 
                                onClick={isSharingScreen ? stopScreenShare : startScreenShare}
                                className={`px-5 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all shadow-lg ${
                                    isSharingScreen ? 'bg-red-600 shadow-red-900/20' : 'bg-blue-600 shadow-blue-900/20'
                                }`}
                            >
                                {isSharingScreen ? 'Stop Sharing' : 'Share Screen'}
                            </button>
                            <button 
                                onClick={() => window.location.reload()} 
                                className="bg-slate-800 px-5 py-2 rounded-lg text-[10px] font-bold uppercase border border-slate-700 hover:bg-slate-700 transition-all"
                            >
                                Leave
                            </button>
                        </div>
                    </header>

                    {/* DASHBOARD LAYOUT */}
                    <div className="flex-1 grid grid-cols-12 gap-4 min-h-0">
                        {/* Sidebar: Video Feeds */}
                        <div className="col-span-3 flex flex-col gap-4 overflow-y-auto min-h-0 pr-1 custom-scrollbar">
                            <div className="space-y-4">
                                {/* Important: Passing localStream to the 'You' box */}
                                <VideoWindow 
                                    title="You (Candidate)" 
                                    stream={localStream} 
                                    isLocal={true} 
                                    remoteUserId={recruiterId}
                                />
                                <VideoWindow 
                                    title="Recruiter" 
                                    stream={remoteStream} 
                                    isLocal={false} 
                                    remoteUserId={recruiterId}
                                />
                            </div>
                        </div>

                        {/* Main Area: Shared Document */}
                        <div className="col-span-9 h-full min-h-0">
                            <SharedEditor isLive={true} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CandidateLobby;