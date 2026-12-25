import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socketInstance = null;

export function getSocket(token) {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      auth: { token: token || null },
      reconnectionAttempts: 5,
      reconnectionDelay: 1500,
    });
  } else if (token !== undefined) {
    socketInstance.auth = { token: token || null };
    if (socketInstance.connected) {
      socketInstance.disconnect().connect();
    } else {
      socketInstance.connect();
    }
  }
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
