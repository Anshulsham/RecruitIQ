// client/src/socket.js
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
    withCredentials: true, 
    autoConnect: false,
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 5
});

export default socket;