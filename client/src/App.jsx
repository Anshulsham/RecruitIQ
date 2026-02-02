import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Code2, Video, Zap, FileText, ArrowRight, CheckCircle } from 'lucide-react';

// Pages
import CandidateLobby from './pages/CandidateLobby.jsx';
import RecruiterDashboard from './pages/RecruiterDashboard.jsx';
import JoinInterview from './pages/JoinInterview.jsx';
import InterviewRoom from './pages/InterviewRoom.jsx';
import AuthPage from "./pages/AuthPage.jsx";

// --- SMART NAVIGATION COMPONENT ---
// This component handles the visibility of the Navbar based on the current route
const Navigation = ({ isLoggedIn, handleLogout }) => {
  const location = useLocation();

  // FEATURE: Hide Navbar if we are in an interview room (Recruiter or Candidate)
  // This matches paths like /interview/:id and /recruiter/interview/:id
  const isInterviewRoom = location.pathname.includes('/interview/');

  if (isInterviewRoom) return null;

  return (
    <nav className="p-4 bg-black/50 backdrop-blur-md border-b border-gray-800 flex justify-between items-center sticky top-0 z-50 px-10">
      <Link to="/" className="flex items-center gap-2">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white">IS</div>
        <h1 className="text-xl font-bold bg-linear-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
          InterviewSync
        </h1>
      </Link>

      <div className="flex gap-6 items-center">
        {!isLoggedIn ? (
          <Link to="/login">
            <button className="bg-blue-600 px-5 py-2 rounded-full text-sm font-semibold hover:bg-blue-500 transition-colors">
              Sign In
            </button>
          </Link>
        ) : (
          <button 
            onClick={handleLogout} 
            className="bg-gray-800 px-5 py-2 rounded-full text-sm font-semibold hover:bg-red-600 transition-colors"
          >
            Sign Out
          </button>
        )}
      </div>
    </nav>
  );
};

// --- DOCUMENTATION LANDING PAGE ---
const LandingPage = () => {
  const navigate = useNavigate();
  const handleStartAction = () => navigate('/login');

  return (
    <div className="bg-gray-900 text-gray-200">
      <header className="relative py-24 px-6 text-center border-b border-gray-800">
        <h1 className="text-6xl font-black text-white mb-6">
          Interview<span className="text-blue-500">Sync</span> Guide
        </h1>
        <p className="text-xl text-gray-400 max-w-3xl mx-auto mb-10">
          A secure, real-time technical interview platform featuring collaborative coding, 
          WebRTC video, and AI-powered performance analysis.
        </p>
        <button 
          onClick={handleStartAction}
          className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-4 rounded-2xl font-black transition-all flex items-center gap-2 mx-auto group"
        >
          Start as Recruiter <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
        </button>
      </header>

      <section className="max-w-6xl mx-auto py-20 px-6 grid md:grid-cols-3 gap-8">
        <div className="bg-black/30 p-8 rounded-3xl border border-gray-800">
          <Code2 className="text-blue-500 mb-4" size={32} />
          <h3 className="text-xl font-bold text-white mb-3">Collaborative Doc</h3>
          <p className="text-gray-400 text-sm">Real-time shared editor for pair-programming and problem solving.</p>
        </div>
        <div className="bg-black/30 p-8 rounded-3xl border border-gray-800">
          <ShieldCheck className="text-blue-500 mb-4" size={32} />
          <h3 className="text-xl font-bold text-white mb-3">Secure Access</h3>
          <p className="text-gray-400 text-sm">Unique JWT-based invitation tokens matched against verified identities.</p>
        </div>
        <div className="bg-black/30 p-8 rounded-3xl border border-gray-800">
          <Video className="text-blue-500 mb-4" size={32} />
          <h3 className="text-xl font-bold text-white mb-3">WebRTC Media</h3>
          <p className="text-gray-400 text-sm">Integrated video calling and high-resolution screen sharing.</p>
        </div>
      </section>
    </div>
  );
};

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(localStorage.getItem('isLoggedIn') === 'true');

  const handleLogout = () => {
    localStorage.removeItem('isLoggedIn');
    setIsLoggedIn(false);
    window.location.href = '/'; 
  };

  return (
    <Router>
      <div className="min-h-screen bg-gray-900 text-white font-sans">
        
        {/* NEW: Smart Navigation wrapper */}
        <Navigation isLoggedIn={isLoggedIn} handleLogout={handleLogout} />

        <main className="mx-auto">
          <Routes>
            <Route path="/" element={isLoggedIn ? <Navigate to="/recruiter" replace /> : <LandingPage />} />
            
            <Route path="/login" element={<AuthPage setAuthToken={setIsLoggedIn} />} />
            
            <Route path="/interview/join" element={<JoinInterview />} />
            <Route path="/interview/:sessionId" element={<InterviewRoom />} />
            <Route path="/recruiter/interview/:sessionId" element={<InterviewRoom />} />
            
            <Route path="/recruiter" element={isLoggedIn ? <RecruiterDashboard /> : <Navigate to="/login" replace />} />
            
            <Route path="/candidate" element={<CandidateLobby />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;