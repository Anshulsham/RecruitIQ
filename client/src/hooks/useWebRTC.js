// client/src/hooks/useWebRTC.js
import { useEffect, useRef, useState } from 'react';
import socket from '../socket';

export const useWebRTC = (isLive, userRole, remoteUserId) => {
    const peerConnection = useRef(null);
    const screenPeerConnection = useRef(null);
    const [localStream, setLocalStream] = useState(null);
    const [remoteStream, setRemoteStream] = useState(null);
    const [remoteScreenStream, setRemoteScreenStream] = useState(null);
    const [screenStream, setScreenStream] = useState(null);
    const [isSharingScreen, setIsSharingScreen] = useState(false);

    const servers = {
        iceServers: [{ urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] }]
    };

    // --- SCREEN SHARE LOGIC ---
    const startScreenShare = async () => {
        try {
            // 1. Call this FIRST to satisfy browser security
            const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
            setScreenStream(stream);
            setIsSharingScreen(true);

            // 2. Setup Screen Connection
            screenPeerConnection.current = new RTCPeerConnection(servers);
            stream.getTracks().forEach(track => screenPeerConnection.current.addTrack(track, stream));

            screenPeerConnection.current.onicecandidate = (e) => {
                if (e.candidate) socket.emit('screen_ice_candidate', { candidate: e.candidate, to: remoteUserId });
            };

            // 3. Signaling
            const offer = await screenPeerConnection.current.createOffer();
            await screenPeerConnection.current.setLocalDescription(offer);
            socket.emit('screen_offer', { offer, to: remoteUserId });

            stream.getVideoTracks()[0].onended = () => stopScreenShare();
        } catch (err) {
            console.error("Screen share failed:", err);
            setIsSharingScreen(false);
        }
    };

    const stopScreenShare = () => {
        if (screenStream) {
            screenStream.getTracks().forEach(t => t.stop());
            setScreenStream(null);
            setIsSharingScreen(false);
            if (screenPeerConnection.current) {
                screenPeerConnection.current.close();
                screenPeerConnection.current = null;
            }
            socket.emit('screen_stop', { to: remoteUserId });
        }
    };

    useEffect(() => {
        if (!isLive || !remoteUserId) return;

        const initPC = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ 
                    video: { width: 640, height: 480 }, 
                    audio: true 
                });
                setLocalStream(stream);

                peerConnection.current = new RTCPeerConnection(servers);
                stream.getTracks().forEach(t => peerConnection.current.addTrack(t, stream));

                peerConnection.current.onconnectionstatechange = () => {
                    console.log(`🔌 Connection State: ${peerConnection.current.connectionState}`);
                };

                peerConnection.current.ontrack = (e) => {
                    if (e.streams[0]) setRemoteStream(e.streams[0]);
                };

                peerConnection.current.onicecandidate = (e) => {
                    if (e.candidate) {
                        socket.emit('webrtc_ice_candidate', { candidate: e.candidate, to: remoteUserId });
                    }
                };

                // --- Handshake Logic ---
                socket.on('request_connection', async ({ from }) => {
                    if (userRole === 'recruiter') {
                        const offer = await peerConnection.current.createOffer();
                        await peerConnection.current.setLocalDescription(offer);
                        socket.emit('webrtc_offer', { offer, to: from });
                    }
                });

                socket.on('webrtc_offer', async ({ offer, from }) => {
                    await peerConnection.current.setRemoteDescription(new RTCSessionDescription(offer));
                    const answer = await peerConnection.current.createAnswer();
                    await peerConnection.current.setLocalDescription(answer);
                    socket.emit('webrtc_answer', { answer, to: from });
                });

                socket.on('webrtc_answer', async ({ answer }) => {
                    await peerConnection.current.setRemoteDescription(new RTCSessionDescription(answer));
                });

                socket.on('webrtc_ice_candidate', async ({ candidate }) => {
                    try { await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate)); } catch (e) {}
                });

                if (userRole === 'candidate') {
                    socket.emit('request_connection', { to: remoteUserId });
                }

                // --- Screen Share Handlers ---
                socket.on('screen_offer', async ({ offer, from }) => {
                    screenPeerConnection.current = new RTCPeerConnection(servers);
                    screenPeerConnection.current.ontrack = (e) => setRemoteScreenStream(e.streams[0]);
                    screenPeerConnection.current.onicecandidate = (e) => {
                        if (e.candidate) socket.emit('screen_ice_candidate', { candidate: e.candidate, to: from });
                    };
                    await screenPeerConnection.current.setRemoteDescription(new RTCSessionDescription(offer));
                    const answer = await screenPeerConnection.current.createAnswer();
                    await screenPeerConnection.current.setLocalDescription(answer);
                    socket.emit('screen_answer', { answer, to: from });
                });

                socket.on('screen_answer', async ({ answer }) => {
                    if (screenPeerConnection.current) {
                        await screenPeerConnection.current.setRemoteDescription(new RTCSessionDescription(answer));
                    }
                });

                socket.on('screen_ice_candidate', async ({ candidate }) => {
                    if (screenPeerConnection.current) {
                        try { await screenPeerConnection.current.addIceCandidate(new RTCIceCandidate(candidate)); } catch (e) {}
                    }
                });

                socket.on('screen_stop', () => setRemoteScreenStream(null));

            } catch (err) { console.error("Media Error:", err); }
        };

        initPC();

        return () => {
            ['webrtc_offer', 'webrtc_answer', 'webrtc_ice_candidate', 'screen_offer', 'screen_stop', 'request_connection'].forEach(ev => socket.off(ev));
            if (localStream) localStream.getTracks().forEach(t => t.stop());
            peerConnection.current?.close();
        };
    }, [isLive, remoteUserId, userRole]);

    return { localStream, remoteStream, remoteScreenStream, isSharingScreen, startScreenShare, stopScreenShare };
};