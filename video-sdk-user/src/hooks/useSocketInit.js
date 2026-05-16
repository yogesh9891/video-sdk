import { useEffect, useRef, useState } from 'react';
import { getSocket, initiateSocketConnection } from '../utils/socket-connections';
import { STORAGE_KEYS } from '../utils/constant';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';

export default function useSocketInit(uri) {
    const socketRef = useRef(null);
    const [isConnected, setIsConnected] = useState(false);
    const { user } = useSelector(state => state.user);
    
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
    }, [uri, user?._id]);

    // Add a function to manually trigger socket connection
    const ensureConnection = async () => {
        if (!isConnected && user?._id) {
            console.log('Ensuring socket connection...');
            const token = await AsyncStorage.getItem(STORAGE_KEYS.userToken);
            if (token) {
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
            }
        }
    };

    return {
        socket: socketRef.current,
        isConnected,
        getSocket: () => getSocket(uri),
        ensureConnection
    };
}