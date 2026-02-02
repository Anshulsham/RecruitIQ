import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

const JoinInterview = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    
    const [status, setStatus] = useState('loading'); // 'loading', 'success', 'error'
    const [errorMsg, setErrorMsg] = useState('');
    
    // Get the token from the URL: /interview/join?token=xxxx
    const token = searchParams.get('token');

    useEffect(() => {
        const verifyInvitation = async () => {
            if (!token) {
                setStatus('error');
                setErrorMsg('No invitation token found. Please use the link sent to your email.');
                return;
            }

            try {
                // Point this to your backend auth endpoint
                const response = await axios.post(
                    'http://localhost:5000/api/interview-auth/verify-and-join', 
                    { inviteToken: token },
                    { withCredentials: true } // Crucial: Allows backend to set HttpOnly cookies
                );

                if (response.data.success) {
                    setStatus('success');
                    // Wait 1.5 seconds so the user sees the success message, then redirect
                    setTimeout(() => {
                        navigate(`/interview/${response.data.sessionId}`);
                    }, 1500);
                }
            } catch (err) {
                console.error("Verification Error:", err);
                setStatus('error');
                setErrorMsg(
                    err.response?.data?.message || 
                    "Authentication failed. Please ensure you are logged in with the correct email address."
                );
            }
        };

        verifyInvitation();
    }, [token, navigate]);

    return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-gray-800 border border-gray-700 rounded-2xl p-8 shadow-2xl text-center">
                
                {status === 'loading' && (
                    <div className="flex flex-col items-center">
                        <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
                        <h2 className="text-xl font-semibold text-white">Verifying Identity</h2>
                        <p className="text-gray-400 mt-2">Connecting to secure session server...</p>
                    </div>
                )}

                {status === 'success' && (
                    <div className="flex flex-col items-center">
                        <CheckCircle2 className="w-12 h-12 text-green-500 mb-4" />
                        <h2 className="text-xl font-semibold text-white">Identity Verified</h2>
                        <p className="text-gray-400 mt-2">Joining the interview room now...</p>
                    </div>
                )}

                {status === 'error' && (
                    <div className="flex flex-col items-center">
                        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
                        <h2 className="text-xl font-semibold text-white">Access Denied</h2>
                        <p className="text-red-400 mt-2 text-sm">{errorMsg}</p>
                        
                        <div className="mt-6 flex flex-col gap-3 w-full">
                            <button 
                                onClick={() => window.location.reload()}
                                className="w-full py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
                            >
                                Retry Verification
                            </button>
                            <button 
                                onClick={() => navigate('/')}
                                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                            >
                                Back to Home
                            </button>
                        </div>
                    </div>
                )}

                <div className="mt-8 pt-6 border-t border-gray-700">
                    <p className="text-xs text-gray-500 uppercase tracking-widest font-medium">
                        Secure Session | InterviewSync
                    </p>
                </div>
            </div>
        </div>
    );
};

export default JoinInterview;