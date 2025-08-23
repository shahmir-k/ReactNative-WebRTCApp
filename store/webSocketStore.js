import { create } from 'zustand';

export const useWebSocketStore = create((set, get) => ({
    socket: null,
    isConnected: false,
    userId: '',
    setUserId: (userId) => set({ userId }),
    availableUsers: [],
    setAvailableUsers: (users) => set({ availableUsers: users }),
    permissionsGranted: false,
    setPermissionsGranted: (granted) => set({ permissionsGranted: granted }),

    connect: (url, handler, name, setError = undefined, setLoading = undefined) => {
        
        try {
            const socket = new WebSocket(url);

            socket.onopen = () => {
                console.log('🔗 Connected to signaling server for login');
                set({ socket, isConnected: true });

                const joinMessage = {
                    type: 'join',
                    sender: name,
                };

                get().send(joinMessage);
            };

            socket.onmessage = handler;

            socket.onclose = () => {
                console.log('🔌 WebSocket closed');
                set({ socket: null, isConnected: false });
            };

            socket.onerror = (error) => {
                console.error('❌ WebSocket error:', error);
                if (setError) {
                    setError('Failed to connect to server. Please try again.');
                }
                if (setLoading) {
                    setLoading(false);
                }
            };
        } catch (err) {
            console.error('❌ Error during login:', err);
            if (setError) {
                setError('Error during login. Please try again.');
            }
        }
    },

    disconnect: () => {
        const socket = get().socket;
        if (socket) {
            socket.close();
        }
        set({ socket: null, isConnected: false });
    },

    send: (message) => {
        const socket = get().socket;
        if (socket && socket.readyState === WebSocket.OPEN) {
            console.log('📨 Sent:', message);
            socket.send(JSON.stringify(message));
        } else {
            console.warn('❗ WebSocket not connected');
        }
    },

    setOnMessage: (handler) => {
        const socket = get().socket;
        if (socket) {
            socket.onmessage = handler;
        }
    }
}));
