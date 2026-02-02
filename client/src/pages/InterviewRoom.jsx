// client/src/pages/InterviewRoom.jsx
import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import socket from '../socket'; 
import { useWebRTC } from '../hooks/useWebRTC';
import VideoWindow from '../components/VideoWindow';
import SharedEditor from '../components/SharedEditor';
import PrivateNotes from '../components/PrivateNotes';
import { Loader2, Users, Lock, MonitorUp, MonitorOff, FileDown } from 'lucide-react';

const InterviewRoom = () => {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [status, setStatus] = useState('connecting'); 
    const [userRole, setUserRole] = useState(null);
    const [waitingCandidates, setWaitingCandidates] = useState([]);
    const [recruiterSocketId, setRecruiterSocketId] = useState(null);
    const [activeCandidateId, setActiveCandidateId] = useState(null);
    const [isProcessingReport, setIsProcessingReport] = useState(false);

    const isRecruiterPath = location.pathname.toLowerCase().includes('/recruiter');

    const remoteId = useMemo(() => {
        if (userRole === 'recruiter') {
            return activeCandidateId || (waitingCandidates.length > 0 ? waitingCandidates[0].socketId : null);
        }
        return recruiterSocketId;
    }, [userRole, waitingCandidates, recruiterSocketId, activeCandidateId]);

    const { 
        localStream, remoteStream, remoteScreenStream, 
        isSharingScreen, startScreenShare, stopScreenShare 
    } = useWebRTC(status === 'live', userRole, remoteId);

    useEffect(() => {
        if (!sessionId) return;
        const detectedRole = isRecruiterPath ? 'recruiter' : 'candidate';
        if (socket.connected) socket.disconnect();
        socket.auth = { sessionId, intendedRole: detectedRole };
        socket.connect();

        socket.on('room_joined', (data) => {
            setUserRole(data.role);
            setStatus(data.role === 'recruiter' ? 'live' : 'waiting');
        });

        socket.on('candidate_entered_lobby', (data) => {
            setWaitingCandidates([{ socketId: data.socketId, userId: data.userId }]);
        });

        socket.on('hide_admit_button', (data) => {
            if (data?.candidateId) setActiveCandidateId(data.candidateId);
            setWaitingCandidates([]);
        });

        socket.on('entry_approved', (data) => {
            setRecruiterSocketId(data.recruiterId);
            setStatus('live');
        });

        socket.on('session_timeout', (data) => {
            alert(data.message);
            navigate(isRecruiterPath ? '/recruiter/dashboard' : '/');
        });

        socket.on('report_ready', (data) => {
            setIsProcessingReport(false);
            const link = document.createElement('a');
            link.href = data.url;
            link.setAttribute('download', `Report_${sessionId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        });

        return () => {
            const events = ['room_joined', 'candidate_entered_lobby', 'hide_admit_button', 'session_timeout', 'entry_approved', 'report_ready', 'ai_summary_error', 'screen_offer', 'screen_answer'];
            events.forEach(ev => socket.off(ev));
            socket.disconnect();
        };
    }, [sessionId, isRecruiterPath, navigate]);

    const approveCandidate = (socketId) => {
        setActiveCandidateId(socketId);
        socket.emit('approve_candidate', { candidateSocketId: socketId });
    };

    if (status === 'connecting') return <div className="h-screen bg-slate-950 flex items-center justify-center"><Loader2 className="animate-spin text-blue-500" /></div>;

    return (
        <div className="h-screen w-full bg-slate-950 text-white flex flex-col p-4 overflow-hidden relative">
            <header className="flex justify-between items-center bg-slate-900/50 p-4 rounded-2xl border border-slate-800 mb-4 backdrop-blur-md">
                <div className="flex items-center gap-4">
                    <h1 className="text-lg font-bold">InterviewRoom</h1>
                    {userRole === 'recruiter' && waitingCandidates.length > 0 && (
                        <div className="flex items-center gap-3 bg-amber-500/10 text-amber-500 px-4 py-1.5 rounded-full border border-amber-500/20 animate-pulse">
                            <Users size={16} />
                            <span className="text-[10px] font-black uppercase tracking-widest">Candidate Waiting</span>
                            <button onClick={() => approveCandidate(waitingCandidates[0].socketId)} className="bg-amber-500 text-black px-3 py-1 rounded-md text-[10px] font-black transition-all">ADMIT</button>
                        </div>
                    )}
                </div>

                <div className="flex gap-3">
                    {userRole === 'candidate' && (
                        <button 
                            onClick={isSharingScreen ? stopScreenShare : startScreenShare} 
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${isSharingScreen ? 'bg-red-500' : 'bg-slate-800 hover:bg-slate-700'}`}
                        >
                            {isSharingScreen ? <MonitorOff size={14} /> : <MonitorUp size={14} />} 
                            {isSharingScreen ? 'Stop Sharing' : 'Share Screen'}
                        </button>
                    )}
                    <button className="bg-red-600/10 text-red-500 border border-red-500/20 px-5 py-2 rounded-xl text-xs font-bold hover:bg-red-600 hover:text-white transition-all" onClick={() => navigate(isRecruiterPath ? '/recruiter/dashboard' : '/')}>
                        {isRecruiterPath ? 'End Session' : 'Leave'}
                    </button>
                </div>
            </header>

            <div className="flex-1 grid grid-cols-12 gap-4 min-h-0">
                <div className="col-span-3 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
                    <VideoWindow title="You" stream={localStream} isLocal={true} remoteUserId={remoteId} />
                    <VideoWindow title="Remote" stream={remoteStream} isLocal={false} />
                    
                    {/* Screen Share Logic */}
                    {remoteScreenStream ? (
                        <VideoWindow title="Candidate Screen" stream={remoteScreenStream} isLocal={false} />
                    ) : (
                        userRole === 'recruiter' && status === 'live' && (
                            <div className="bg-slate-900/50 border border-dashed border-slate-700 rounded-2xl p-6 text-center">
                                <p className="text-[10px] text-slate-500 uppercase">Screen share inactive</p>
                            </div>
                        )
                    )}
                </div>
                <div className="col-span-6 h-full bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
                    <SharedEditor isLive={status === 'live'} />
                </div>
                <div className="col-span-3 h-full">
                    {userRole === 'recruiter' ? <PrivateNotes /> : (
                        <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 h-full flex flex-col items-center justify-center text-center">
                            <p className="text-slate-400 text-sm italic">The session is live.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default InterviewRoom;