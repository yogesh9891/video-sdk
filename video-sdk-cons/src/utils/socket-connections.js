import { io } from 'socket.io-client';

// Object to store multiple socket connections
const sockets = {};

// Callback storage for disconnect events
const disconnectCallbacks = {};

export const initiateSocketConnection = ({ uri, currentUser, onConnect, onDisconnect }) => {
    try {
        // Connect directly to the namespace using the uri
        const newSocket = io(uri, {
            transports: ['websocket'],
            forceNew: true,
            reconnection: true,
            reconnectionAttempts: 10,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            timeout: 20000,
            autoConnect: true
        });

        if (newSocket) {
            sockets[uri] = newSocket;
            newSocket.auth = currentUser;
            newSocket.connect();
            
            // Store disconnect callback
            if (onDisconnect) {
                disconnectCallbacks[uri] = onDisconnect;
            }
            
            // Add error event handler for debugging
            newSocket.on('connect_error', (error) => {
                // console.error('Connection error:', JSON.stringify(error, null, 2));
            });

            newSocket.on('connect', () => {
                if (onConnect) {
                    onConnect(true);
                }
            });

            // Add disconnect event handler
            newSocket.on('disconnect', (reason) => {
                console.log(`Socket disconnected for ${uri}:`, reason);
                if (disconnectCallbacks[uri]) {
                    disconnectCallbacks[uri](reason);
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
        console.error('Socket initialization error:', error);
        return null;
    }
};

export const disconnectSocket = (uri) => {
    if (uri) {
        // Disconnect specific URI
        console.log(`Disconnecting socket for URI ${uri}...`);
        if (sockets[uri]) {
            sockets[uri].disconnect();
            delete sockets[uri];
            delete disconnectCallbacks[uri];
        }
    } else {
        // Disconnect all sockets if no URI specified
        console.log('Disconnecting all sockets...');
        Object.keys(sockets).forEach(socketUri => {
            sockets[socketUri].disconnect();
            delete sockets[socketUri];
            delete disconnectCallbacks[socketUri];
        });
    }
};

export const getSocket = (uri) => {
    return uri ? sockets[uri] : null;
};

// Helper function to check if socket is connected
export const isSocketConnected = (uri) => {
    const socket = getSocket(uri);
    return socket ? socket.connected : false;
};
