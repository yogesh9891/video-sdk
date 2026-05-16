import { useEffect, useRef, useState } from 'react';
import { getSocket, initiateSocketConnection } from '../utils/socket-connections';
import { APP_SOCKET_URI, STORAGE_KEYS } from '../utils/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';

export default function useSocketInit(uri) {
    const socketRef = useRef(null);
    const { user } = useSelector(state => state.user);
    const [isConnected, setIsConnected] = useState(false);
    const [isReconnecting, setIsReconnecting] = useState(false);

    const reconnectSocket = async () => {
        if (isReconnecting) {
            console.log('Reconnection already in progress...');
            return;
        }

        setIsReconnecting(true);
        console.log('Attempting to reconnect socket...');

        try {
            // Disconnect existing socket if any
            const existingSocket = getSocket(uri);
            if (existingSocket) {
                existingSocket.disconnect();
            }

            // Wait a bit before reconnecting
            await new Promise(resolve => setTimeout(resolve, 1000));

            const token = await AsyncStorage.getItem(STORAGE_KEYS.userToken);
            if (!token) {
                console.log('No token available for reconnection');
                setIsReconnecting(false);
                return;
            }

            const _socket = initiateSocketConnection({
                uri: uri,
                currentUser: { token },
                onConnect: (connected) => {
                    setIsConnected(connected);
                    setIsReconnecting(false);
                    if (connected) {
                        console.log('Socket reconnected successfully');
                    }
                }
            });

            if (_socket) {
                socketRef.current = _socket;
                global.socket = _socket;
                return _socket;
            } else {
                setIsReconnecting(false);
                console.log('Failed to create new socket connection');
                return null;
            }
        } catch (error) {
            console.error('Error reconnecting socket:', error);
            setIsReconnecting(false);
        }
    };

    useEffect(() => {
        const initializeSocket = async () => {
            try {
                // Check if socket already exists
                const existingSocket = getSocket(uri);
                if (existingSocket && existingSocket.connected) {
                    socketRef.current = existingSocket;
                    setIsConnected(true);
                    return;
                }

                const token = await AsyncStorage.getItem(STORAGE_KEYS.userToken);
                if (!token) {
                    // Keep retrying every 3 seconds until token is available
                    setTimeout(() => {
                        initializeSocket();
                    }, 3000);
                    return;
                }
                const _socket = initiateSocketConnection({
                    uri: uri,
                    currentUser: { token },
                    onConnect: (connected) => {
                        setIsConnected(connected);
                    }
                });

                if (_socket) {
                    socketRef.current = _socket;
                    global.socket = _socket;
                }
            } catch (error) {
                console.error('Error initializing socket:', error);
            }
        };

        initializeSocket();

        return () => {
            // We don't disconnect here to allow reuse across components
            // Socket will be managed by the socket-connections utility
        };
    }, [uri, user]);

    return {
        socket: socketRef.current,
        isConnected,
        isReconnecting,
        reconnectSocket,
        getSocket: () => getSocket(uri)
    };
}