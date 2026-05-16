import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import controller from '../utils/controller/_index';
import { LIVEKIT_CONFIG } from '../utils/constant';

export const useLiveKit = () => {
  const { user } = useSelector(state => state.user);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const [liveKitUrl, setLiveKitUrl] = useState(null);
  const [token, setToken] = useState(null);
  const [participantData, setParticipantData] = useState(null);
  const [userId, setUserId] = useState(null); 

  const connectToStream = useCallback(async (roomName, participantName, options = {}) => {
    if (!roomName) {
      throw new Error('Room name is required');
    }

    console.log('📡 Connecting to stream:', roomName);
    setIsConnecting(true);
    setConnectionError(null);

    try {
      // Generate LiveKit token for 1-to-1 call
      const tokenResponse = await controller.sessions.generateToken({
        roomName: roomName,
        participantName: participantName || user?.name || 'User',
        canPublish: options.canPublish !== false, // Default to true for 1-to-1
      });

      console.log('🔄 Token response:', JSON.stringify(tokenResponse, null, 2));
      
      if (!tokenResponse.success || !tokenResponse.data?.token) {
        console.error('🔄 Token generation failed:', tokenResponse);
        throw new Error(tokenResponse.message || 'Failed to generate access token');
      }

      const tokenData = tokenResponse.data;
      let token = tokenData.token || tokenData.participant_token;
      
      // If token is an object, try to extract the actual token string
      if (typeof token === 'object' && token !== null) {
        token = token.token || token.participant_token || null;
      }

      if (!token || typeof token !== 'string' || token.length === 0) {
        throw new Error('Invalid token format received from server');
      }

      console.log('🔄 Setting token and URL...');
      setToken(token);
      setLiveKitUrl(tokenData.serverUrl || LIVEKIT_CONFIG.serverUrl);
      
      const participantData = {
        identity: tokenData.identity || participantName || user?.name,
        name: participantName || user?.name || 'User',
        role: 'participant',
        joinType: options.joinType || 'video',
        permissions: {
          canPublish: options.canPublish !== false,
          canSubscribe: true,
        },
      };

      setParticipantData(participantData);
      setUserId(participantData.identity);

      const result = {
        token: token,
        url: tokenData.serverUrl || LIVEKIT_CONFIG.serverUrl,
        participantData: participantData,
        userId: participantData.identity
      };

      console.log('🔄 Connection result:', result);
      return result;

    } catch (error) {
      console.error('🔄 Connection error in connectToStream:', error);
      setConnectionError(error instanceof Error ? error.message : 'Failed to connect to stream');
      throw error;
    } finally {
      setIsConnecting(false);
    }
  }, [user]);

  const connectAsViewer = useCallback(async (roomName) => {
    return await connectToStream(roomName, user?.name || 'User', {
      canPublish: false,
      joinType: 'viewer'
    });
  }, [connectToStream, user]);

  const connectAsParticipant = useCallback(async (roomName, participantName) => {
    return await connectToStream(roomName, participantName, {
      canPublish: true,
      joinType: 'video'
    });
  }, [connectToStream]);

  const disconnect = useCallback(async () => {
    try {
      setToken(null);
      setLiveKitUrl(null);
      setParticipantData(null);
      setConnectionError(null);
      setUserId(null);
    } catch (error) {
      console.error('Error disconnecting:', error);
    }
  }, []);

  const resetConnection = useCallback(() => {
    setToken(null);
    setLiveKitUrl(null);
    setParticipantData(null);
    setConnectionError(null);
    setIsConnecting(false);
    setUserId(null);
  }, []);

  return {
    // State
    isConnecting,
    connectionError,
    liveKitUrl,
    token,
    participantData,
    userId,
    // Connection methods
    connectToStream,
    connectAsViewer,
    connectAsParticipant,
    disconnect,
    resetConnection,
    setParticipantData,
    setToken,
    setLiveKitUrl,
    setUserId,
    // Utility methods
    isConnected: !!token && !!liveKitUrl,
    hasError: !!connectionError,
  };
};

export default useLiveKit;

