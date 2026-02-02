import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User, ArrowRight, Loader2 } from 'lucide-react';

const AuthPage = ({ setAuthToken }) => { // <--- Receive setAuthToken as prop
    const [isLogin, setIsLogin] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    
    const [formData, setFormData] = useState({ 
        firstName: '', 
        lastName: '', 
        emailId: '', 
        password: '' 
    });
    
    const navigate = useNavigate();

    // Check if user is already logged in, redirect them away from Login
    useEffect(() => {
        const loggedIn = localStorage.getItem('isLoggedIn') === 'true';
        if (loggedIn) {
            navigate('/recruiter', { replace: true });
        }
    }, [navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        
        const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
        
        try {
            const res = await axios.post(`http://localhost:5000${endpoint}`, formData, { 
                withCredentials: true 
            });
            
            if (res.data.success) {
                // 1. Set LocalStorage for persistence
                localStorage.setItem('isLoggedIn', 'true');

                // 2. IMPORTANT: Update the App state instantly to swap the Navbar button
                if (setAuthToken) {
                    setAuthToken(true);
                }

                // 3. Navigate to Dashboard
                navigate('/recruiter');
            }
        } catch (err) {
            const msg = err.response?.data?.message || "Authentication Failed";
            alert(msg);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex min-h-[90vh] items-center justify-center bg-gray-950 px-4 py-12">
            <div className="w-full max-w-md bg-gray-900 p-8 rounded-3xl border border-gray-800 shadow-2xl">
                <div className="text-center mb-8">
                    <h2 className="text-3xl font-extrabold text-white tracking-tight">
                        {isLogin ? 'Recruiter Login' : 'Join InterviewSync'}
                    </h2>
                    <p className="text-gray-400 mt-2 text-sm">
                        {isLogin ? 'Manage your scheduled interviews' : 'Start scheduling technical interviews today'}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {!isLogin && (
                        <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                            <div className="relative">
                                <User className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                                <input 
                                    type="text" 
                                    placeholder="First Name" 
                                    className="w-full bg-gray-800 pl-10 pr-4 py-3 rounded-xl border border-gray-700 text-white focus:ring-2 focus:ring-blue-600 outline-none transition" 
                                    onChange={(e) => setFormData({...formData, firstName: e.target.value})} 
                                    required 
                                />
                            </div>
                            <input 
                                type="text" 
                                placeholder="Last Name" 
                                className="w-full bg-gray-800 px-4 py-3 rounded-xl border border-gray-700 text-white focus:ring-2 focus:ring-blue-600 outline-none transition" 
                                onChange={(e) => setFormData({...formData, lastName: e.target.value})} 
                                required 
                            />
                        </div>
                    )}

                    <div className="relative">
                        <Mail className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                        <input 
                            type="email" 
                            placeholder="Email Address" 
                            className="w-full bg-gray-800 pl-10 pr-4 py-3 rounded-xl border border-gray-700 text-white focus:ring-2 focus:ring-blue-600 outline-none transition" 
                            onChange={(e) => setFormData({...formData, emailId: e.target.value})}
                            value={formData.emailId}
                            required 
                        />
                    </div>

                    <div className="relative">
                        <Lock className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                        <input 
                            type="password" 
                            placeholder="Password" 
                            className="w-full bg-gray-800 pl-10 pr-4 py-3 rounded-xl border border-gray-700 text-white focus:ring-2 focus:ring-blue-600 outline-none transition" 
                            onChange={(e) => setFormData({...formData, password: e.target.value})} 
                            required 
                        />
                    </div>
                    
                    <button 
                        type="submit" 
                        disabled={isLoading}
                        className="w-full bg-blue-600 py-3 rounded-xl font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2 group shadow-lg shadow-blue-900/20"
                    >
                        {isLoading ? <Loader2 className="animate-spin" /> : (isLogin ? 'Sign In' : 'Create Account')}
                        {!isLoading && <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />}
                    </button>
                </form>

                <p className="mt-8 text-center text-gray-400 text-sm">
                    {isLogin ? "New to InterviewSync?" : "Already have an account?"} 
                    <button 
                        onClick={() => setIsLogin(!isLogin)} 
                        className="text-blue-500 ml-2 font-bold hover:underline transition-all"
                    >
                        {isLogin ? 'Register as Recruiter' : 'Sign In'}
                    </button>
                </p>
            </div>
        </div>
    );
};

export default AuthPage;