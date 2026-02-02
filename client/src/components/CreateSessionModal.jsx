import React, { useState } from 'react';
import axios from 'axios';
import { X, Calendar, User, Mail, Link as LinkIcon, Loader2 } from 'lucide-react';

const CreateSessionModal = ({ isOpen, onClose, onSuccess, onError }) => { // <--- Added onError prop
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        candidateName: '',
        candidateEmail: '',
        scholarNo: '',
        collegeName: '',
        scheduledTime: '',
        resumeLink: '' 
    });

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await axios.post('http://localhost:5000/api/session/create', formData, { 
                withCredentials: true 
            });
            
            if (res.data.success) {
                onSuccess();
                onClose();
                // Reset form after success
                setFormData({
                    candidateName: '',
                    candidateEmail: '',
                    scholarNo: '',
                    collegeName: '',
                    scheduledTime: '',
                    resumeLink: ''
                });
            }
        } catch (err) {
            // FEATURE: Send the specific error (like Time Conflict) back to the Dashboard toast
            const errorMessage = err.response?.data?.message || "Error scheduling session";
            
            if (onError) {
                onError(errorMessage);
                onClose(); // Optional: Close modal so user can see the toast clearly
            } else {
                alert(errorMessage);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg bg-gray-900 border border-gray-800 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="p-6 border-b border-gray-800 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white">Schedule Interview</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Name</label>
                            <input type="text" className="w-full bg-gray-800 px-4 py-2.5 rounded-xl border border-gray-700 text-white outline-none focus:ring-1 focus:ring-blue-500 transition-all" 
                                placeholder="John Doe"
                                onChange={(e) => setFormData({...formData, candidateName: e.target.value})} required />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Scholar No</label>
                            <input type="text" className="w-full bg-gray-800 px-4 py-2.5 rounded-xl border border-gray-700 text-white outline-none focus:ring-1 focus:ring-blue-500 transition-all" 
                                placeholder="S12345"
                                onChange={(e) => setFormData({...formData, scholarNo: e.target.value})} required />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Candidate Email</label>
                        <input type="email" className="w-full bg-gray-800 px-4 py-2.5 rounded-xl border border-gray-700 text-white outline-none focus:ring-1 focus:ring-blue-500 transition-all" 
                            placeholder="candidate@example.com"
                            onChange={(e) => setFormData({...formData, candidateEmail: e.target.value})} required />
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Resume Link (Drive/Dropbox)</label>
                        <input type="url" placeholder="https://drive.google.com/..." className="w-full bg-gray-800 px-4 py-2.5 rounded-xl border border-gray-700 text-white outline-none focus:ring-1 focus:ring-blue-500 transition-all" 
                            onChange={(e) => setFormData({...formData, resumeLink: e.target.value})} />
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">College</label>
                        <input type="text" className="w-full bg-gray-800 px-4 py-2.5 rounded-xl border border-gray-700 text-white outline-none focus:ring-1 focus:ring-blue-500 transition-all" 
                            placeholder="University Name"
                            onChange={(e) => setFormData({...formData, collegeName: e.target.value})} required />
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Date & Time</label>
                        <input type="datetime-local" className="w-full bg-gray-800 px-4 py-2.5 rounded-xl border border-gray-700 text-white outline-none focus:ring-1 focus:ring-blue-500 transition-all" 
                            onChange={(e) => setFormData({...formData, scheduledTime: e.target.value})} required />
                    </div>

                    <div className="pt-4">
                        <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 py-3 rounded-xl font-bold transition-all flex justify-center items-center gap-2 shadow-lg shadow-blue-900/20 disabled:opacity-50">
                            {loading ? <Loader2 className="animate-spin" /> : "Schedule Session"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateSessionModal;