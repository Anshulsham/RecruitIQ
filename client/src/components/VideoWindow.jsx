// client/src/components/VideoWindow.jsx
import React, { useEffect, useRef, useState } from 'react';
import socket from '../socket';

const VideoWindow = ({ title, isLocal, stream, remoteUserId }) => {
    const videoRef = useRef(null);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(false);

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    // Handle incoming media state changes (mute/video off) from the other person
    useEffect(() => {
        if (!isLocal) {
            const handleMediaState = (data) => {
                if (data.type === 'audio') setIsMuted(data.value);
                if (data.type === 'video') setIsVideoOff(data.value);
            };
            socket.on('toggle_media_state', handleMediaState);
            return () => socket.off('toggle_media_state');
        }
    }, [isLocal]);

    const toggleAudio = () => {
        if (isLocal && stream) {
            const audioTrack = stream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                const newState = !audioTrack.enabled;
                setIsMuted(newState);
                socket.emit('toggle_media_state', { type: 'audio', value: newState, to: remoteUserId });
            }
        }
    };

    const toggleVideo = () => {
        if (isLocal && stream) {
            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                const newState = !videoTrack.enabled;
                setIsVideoOff(newState);
                socket.emit('toggle_media_state', { type: 'video', value: newState, to: remoteUserId });
            }
        }
    };

    return (
        <div className="relative bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl aspect-video w-full group flex items-center justify-center">
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted={isLocal} // Local video must be muted to prevent feedback echo
                className={`w-full h-full object-cover ${isLocal ? 'scale-x-[-1]' : ''} ${isVideoOff ? 'invisible' : 'visible'}`}
            />

            {/* Placeholder when video is off */}
            {isVideoOff && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-800">
                    <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center text-xl font-bold text-slate-400 border border-slate-600 uppercase">
                        {title?.[0] || '?'}
                    </div>
                    <p className="mt-4 text-[10px] text-slate-500 uppercase tracking-widest font-bold">Camera Off</p>
                </div>
            )}

            {/* Mute Indicator for remote user */}
            {!isLocal && isMuted && (
                <div className="absolute top-4 right-4 bg-red-600/90 p-2 rounded-full border border-red-400">
                    <span className="text-xs">🔇</span>
                </div>
            )}

            <div className="absolute bottom-4 left-4 right-4 flex justify-between items-center">
                <div className="bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                    <span className="text-white text-[10px] font-bold uppercase tracking-widest">{title}</span>
                </div>

                {/* Controls (Only for local user) */}
                {isLocal && (
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
                        <button onClick={toggleAudio} className={`p-2 rounded-full border ${isMuted ? 'bg-red-500 border-red-400' : 'bg-slate-800/80 border-slate-600 hover:bg-slate-700'}`}>
                            {isMuted ? '🔇' : '🎤'}
                        </button>
                        <button onClick={toggleVideo} className={`p-2 rounded-full border ${isVideoOff ? 'bg-red-500 border-red-400' : 'bg-slate-800/80 border-slate-600 hover:bg-slate-700'}`}>
                            {isVideoOff ? '🚫' : '📹'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VideoWindow;