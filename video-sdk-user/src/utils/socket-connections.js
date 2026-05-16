import { io } from 'socket.io-client';

// Object to store multiple socket connections
const sockets = {};
// Global flag to prevent multiple connections to the same URI
const connectingSockets = new Set();
// Callback storage for disconnect events
const disconnectCallbacks = {};

export const initiateSocketConnection = ({ uri, currentUser, onConnect, onDisconnect }) => {
    try {
        // Check if already connecting to this URI
        if (connectingSockets.has(uri)) {
            //     console.log(`Already connecting to ${uri}, returning existing socket`);
            return sockets[uri] || null;
        }

        // Check if socket already exists and is connected
        if (sockets[uri] && sockets[uri].connected) {
            console.log(`Socket already connected to ${uri}`);
            if (onConnect) {
                onConnect(true);
            }
            return sockets[uri];
        }

        // Mark as connecting
        connectingSockets.add(uri);

        const newSocket = io(uri, {
            transports: ['websocket'],
            forceNew: true,
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 10000,
            timeout: 30000,
            autoConnect: true,
            pingTimeout: 60000,
            pingInterval: 25000
        });

        if (newSocket) {
            sockets[uri] = newSocket;
            newSocket.auth = currentUser;
            newSocket.connect();

            // Store disconnect callback
            if (onDisconnect) {
                disconnectCallbacks[uri] = onDisconnect;
            }

            newSocket.on('connect', () => {
                console.log(`Socket connected to ${uri}`);
                connectingSockets.delete(uri);
                if (onConnect) {
                    onConnect(true);
                }
            });

            newSocket.on('disconnect', (reason) => {
                console.log(`Socket disconnected from ${uri}:`, reason);
                connectingSockets.delete(uri);
                if (disconnectCallbacks[uri]) {
                    disconnectCallbacks[uri](reason);
                }
                if (onConnect) {
                    onConnect(false);
                }

                // Attempt to reconnect if not manually disconnected
                if (reason !== 'io client disconnect') {
                    setTimeout(() => {
                        if (sockets[uri] && !sockets[uri].connected) {
                            console.log(`Attempting to reconnect socket for ${uri}...`);
                            sockets[uri].connect();
                        }
                    }, 1000);
                }
            });

            newSocket.on('connect_error', (error) => {
                console.log(`Socket connection error for ${uri}:`, error);
                connectingSockets.delete(uri);
                if (onConnect) {
                    onConnect(false);
                }
            });

            // Handle reconnection
            newSocket.on('reconnect', (attemptNumber) => {
                console.log(`Socket reconnected for ${uri} after ${attemptNumber} attempts`);
                if (onConnect) {
                    onConnect(true);
                }
            });

            newSocket.on('reconnect_attempt', (attemptNumber) => {
                console.log(`Reconnection attempt ${attemptNumber} for ${uri}`);
            });

            newSocket.on('reconnect_error', (error) => {
                console.error(`Reconnection error for ${uri}:`, error);
            });

            newSocket.on('reconnect_failed', () => {
                console.error(`Reconnection failed for ${uri} after all attempts`);
            });
        }
        return newSocket;
    } catch (error) {
        console.log('Socket connection error:', JSON.stringify(error, null, 2));
        connectingSockets.delete(uri);
        return null;
    }
};

export const disconnectSocket = (uri) => {
    if (uri) {
        if (sockets[uri]) {
            console.log(`Disconnecting socket from ${uri}`);
            sockets[uri].disconnect();
            delete sockets[uri];
            delete disconnectCallbacks[uri];
            connectingSockets.delete(uri);
        }
    } else {
        Object.keys(sockets).forEach(socketUri => {
            console.log(`Disconnecting socket from ${socketUri}`);
            sockets[socketUri].disconnect();
            delete sockets[socketUri];
            delete disconnectCallbacks[socketUri];
            connectingSockets.delete(socketUri);
        });
    }
};

export const getSocket = (uri) => {
    return uri ? sockets[uri] : null;
};

export const disconnectAllSockets = () => {
    Object.keys(sockets).forEach(uri => {
        disconnectSocket(uri);
    });
};

// Helper function to check if socket is connected
export const isSocketConnected = (uri) => {
    const socket = getSocket(uri);
    return socket ? socket.connected : false;
};
