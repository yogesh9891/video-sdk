import { useState, useEffect, useRef, useCallback } from 'react';
import { Room, RoomEvent, ConnectionQuality, ConnectionState } from '@livekit/react-native';
import NetInfo from '@react-native-community/netinfo';

/**
 * Hook for monitoring LiveKit connection quality and network conditions
 */
export const useLiveKitQuality = (room) => {
  const [qualityState, setQualityState] = useState({
    connectionQuality: ConnectionQuality?.Unknown,
    connectionState: ConnectionState?.Disconnected,
    isPoorConnection: false,
    networkType: 'unknown',
    isLowBandwidth: false,
    showLowConnectivityWarning: false,
    audioLag: 0,
    videoLag: 0,
    packetLoss: 0,
  });

  const qualityCheckInterval = useRef(null);
  const lastAudioTimestamp = useRef(0);
  const lastVideoTimestamp = useRef(0);

  // Monitor network type
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setQualityState(prev => ({
        ...prev,
        networkType: state.type,
        isLowBandwidth: state.type === 'cellular' || 
                       (state.type === 'wifi' && state.details?.strength < 2),
      }));
    });

    return () => unsubscribe();
  }, []);

  // Monitor connection quality
  useEffect(() => {
    if (!room) return;

    const handleConnectionQualityChanged = (quality, participant) => {
      // Only monitor local participant quality
      if (participant?.identity === room.localParticipant?.identity) {
        const isPoor = quality === ConnectionQuality.Poor || 
                      quality === ConnectionQuality.VeryPoor;
        
        setQualityState(prev => ({
          ...prev,
          connectionQuality: quality,
          isPoorConnection: isPoor,
          showLowConnectivityWarning: isPoor && prev.connectionState === ConnectionState.Connected,
        }));
      }
    };

    const handleConnectionStateChanged = (state) => {
      setQualityState(prev => ({
        ...prev,
        connectionState: state,
        showLowConnectivityWarning: 
          (state === ConnectionState.Reconnecting || 
           state === ConnectionState.Disconnected) && 
          prev.connectionQuality !== ConnectionQuality.Excellent,
      }));
    };

    // Set up event listeners - use string event names if RoomEvent is not available
    const connectionQualityEvent = RoomEvent?.ConnectionQualityChanged || 'ConnectionQualityChanged';
    const connectionStateEvent = RoomEvent?.ConnectionStateChanged || 'ConnectionStateChanged';
    
    try {
      if (room && typeof room.on === 'function') {
        room.on(connectionQualityEvent, handleConnectionQualityChanged);
        room.on(connectionStateEvent, handleConnectionStateChanged);
      }
    } catch (e) {
      console.warn('Failed to set up room event listeners:', e);
    }

    // Periodic quality check
    qualityCheckInterval.current = setInterval(() => {
      checkMediaLag();
    }, 2000); // Check every 2 seconds

    return () => {
      try {
        if (room && typeof room.off === 'function') {
          room.off(connectionQualityEvent, handleConnectionQualityChanged);
          room.off(connectionStateEvent, handleConnectionStateChanged);
        }
      } catch (e) {
        console.warn('Failed to remove room event listeners:', e);
      }
      if (qualityCheckInterval.current) {
        clearInterval(qualityCheckInterval.current);
      }
    };
  }, [room]);

  // Check for audio/video lag
  const checkMediaLag = useCallback(() => {
    if (!room?.localParticipant) return;

    // Check audio track stats
    const audioTracks = room.localParticipant.audioTrackPublications;
    audioTracks.forEach((publication) => {
      if (publication.track) {
        // Note: LiveKit tracks don't have direct getStats() method in React Native
        // This is a placeholder - you may need to use room stats API if available
        const currentTime = Date.now();
        // For now, we'll use connection quality as a proxy for lag
      }
    });

    // Check video track stats
    const videoTracks = room.localParticipant.videoTrackPublications;
    videoTracks.forEach((publication) => {
      if (publication.track) {
        // Similar placeholder for video stats
        const currentTime = Date.now();
      }
    });
  }, [room]);

  return qualityState;
};

