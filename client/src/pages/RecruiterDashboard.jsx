import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
    Plus, Calendar, User, Clock, CheckCircle, 
    Play, FileText, Loader2, AlertCircle, Trash2 
} from 'lucide-react';
import CreateSessionModal from '../components/CreateSessionModal.jsx';

const RecruiterDashboard = () => {
    const [sessions, setSessions] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null); 
    const navigate = useNavigate();

    const fetchSessions = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/session/list', { withCredentials: true });
            if (res.data.success) setSessions(res.data.sessions);
        } catch (err) {
            if (err.response?.status === 401) {
                localStorage.removeItem('isLoggedIn');
                navigate('/login');
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSessions();
    }, []);

    // FEATURE: Delete Session logic
    const handleDeleteSession = async (sessionId) => {
        if (!window.confirm("Are you sure you want to delete this session? This action cannot be undone.")) return;

        try {
            const res = await axios.delete(`http://localhost:5000/api/session/delete/${sessionId}`, { 
                withCredentials: true 
            });
            if (res.data.success) {
                // Optimistic UI update: Remove from state immediately
                setSessions(prev => prev.filter(s => s._id !== sessionId));
            }
        } catch (err) {
            handleModalError(err.response?.data?.message || "Failed to delete session");
        }
    };

    const handleModalError = (message) => {
        setError(message);
        setTimeout(() => setError(null), 5000);
    };

    return (
        <div className="min-h-screen bg-gray-950 text-white p-8">
            {/* Error Toast */}
            {error && (
                <div className="fixed top-20 right-8 z-60 animate-in slide-in-from-right duration-300">
                    <div className="bg-red-500/10 border border-red-500 text-red-500 px-6 py-4 rounded-2xl flex items-center gap-3 shadow-2xl backdrop-blur-md">
                        <AlertCircle size={20} />
                        <p className="font-bold text-sm">{error}</p>
                    </div>
                </div>
            )}

            <header className="flex justify-between items-center mb-10">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-white">Dashboard</h1>
                    <p className="text-gray-400 mt-1">Welcome back. You have {sessions.length} sessions scheduled.</p>
                </div>
                <div className="flex gap-4">
                    <button 
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 px-6 py-2.5 rounded-xl font-bold transition shadow-lg shadow-blue-900/20"
                    >
                        <Plus size={20} /> New Interview
                    </button>
                </div>
            </header>

            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="animate-spin text-blue-500" size={40} />
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {sessions.length === 0 ? (
                        <div className="col-span-full py-20 text-center bg-gray-900/30 border-2 border-dashed border-gray-800 rounded-3xl">
                            <Calendar className="mx-auto text-gray-700 mb-4" size={48} />
                            <p className="text-gray-500 font-medium">No sessions found.</p>
                        </div>
                    ) : (
                        sessions.map((session) => (
                            <div key={session._id} className="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-blue-500/50 transition-all group relative">
                                
                                <div className="flex justify-between items-start mb-4">
                                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${
                                        session.status === 'live' ? 'bg-green-500/10 text-green-500' : 
                                        session.status === 'completed' ? 'bg-blue-500/10 text-blue-400' : 'bg-gray-800 text-gray-400'
                                    }`}>
                                        {session.status}
                                    </span>

                                    {/* DELETE ICON BUTTON */}
                                    <button 
                                        onClick={() => handleDeleteSession(session._id)}
                                        className="text-gray-600 hover:text-red-500 transition-colors p-1 rounded-lg hover:bg-red-500/10"
                                        title="Delete Session"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>

                                <h3 className="text-lg font-bold truncate pr-6">{session.candidateName}</h3>
                                <p className="text-sm text-gray-500 mb-4">{session.candidateEmail}</p>
                                
                                <div className="space-y-2 border-t border-gray-800 pt-4 mb-4">
                                    <div className="flex items-center gap-2 text-xs text-gray-400">
                                        <Calendar size={14}/> {new Date(session.scheduledTime).toLocaleDateString()}
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-gray-400">
                                        <Clock size={14}/> {new Date(session.scheduledTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                    </div>
                                </div>

                                <button 
                                    onClick={() => navigate(`/recruiter/interview/${session._id}`)}
                                    className="w-full py-2.5 bg-blue-600/10 hover:bg-blue-600 text-blue-500 hover:text-white rounded-xl font-bold transition-all text-sm flex items-center justify-center gap-2"
                                >
                                    <Play size={16} /> {session.status === 'completed' ? 'View Summary' : 'Enter Room'}
                                </button>
                            </div>
                        ))
                    )}
                </div>
            )}

            <CreateSessionModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onSuccess={() => {
                    fetchSessions();
                    setError(null);
                }}
                onError={handleModalError} 
            />
        </div>
    );
};

export default RecruiterDashboard;