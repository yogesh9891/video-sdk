import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Alert, TouchableOpacity, StyleSheet } from 'react-native';
import { LiveKitRoom, useRoomContext, createLocalVideoTrack, createLocalAudioTrack } from '@livekit/react-native';
import { COLORS } from '../utils/constants';

// Inner component that has access to the room context
const RoomContent = ({ onConnected, onDisconnected, onError, children }) => {
  const room = useRoomContext();
  const [isConnected, setIsConnected] = useState(false);

  // Debug room context
  useEffect(() => {
    console.log('🔄 RoomContent - Room context:', {
      hasRoom: !!room,
      roomState: room?.state,
      roomName: room?.name,
      participants: room?.participants?.size,
      localParticipant: room?.localParticipant?.identity,
      disconnectReason: room?.disconnectReason
    });
  }, [room]);

  useEffect(() => {
    if (room && room.state === 'connected' && !isConnected) {
      console.log('✅ Room connected via context:', room.name);
      setIsConnected(true);
      onConnected?.(room);
    } else if (room && room.state !== 'connected' && isConnected) {
      console.log('❌ Room disconnected via context:', room?.disconnectReason);
      setIsConnected(false);
      onDisconnected?.(room?.disconnectReason || room?.state);
    }
  }, [room, isConnected, onConnected, onDisconnected]);

  // Handle room errors
  useEffect(() => {
    if (room && room.state === 'disconnected') {
      console.log('❌ Room disconnected with reason:', room.disconnectReason);
      onDisconnected?.(room.disconnectReason);
    }
  }, [room, onDisconnected]);

  return children;
};

const LiveKitRoomWrapper = ({
  serverUrl,
  token,
  role,
  joinType,
  onConnected,
  onDisconnected,
  onError,
  children,
  style,
  options = {},
  audio = true,
  video = true,
  connect = true,
}) => {
  // Default LiveKit room options
  const defaultOptions = {
    adaptiveStream: true,
    dynacast: true,
    publishDefaults: {
      simulcast: true,
      videoCodec: 'vp8',
    },
    videoCaptureDefaults: {
      resolution: {
        width: 1280,
        height: 720
      },
      frameRate: 30
    },
    audioCaptureDefaults: {
      autoGainControl: true,
      echoCancellation: true, 
      noiseSuppression: true
    },
    rtcConfig: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    },
  };

  const roomOptions = { ...defaultOptions, ...options };
  const roomRef = useRef(null);

  /** 🔄 Publish Tracks if Role Allows */
  const publishTracks = async (room) => {
    try {
      if (role === 'viewer' || joinType === 'viewer') {
        console.log('👀 Viewer mode — skipping publishing.');
        return;
      }

      if (video) {
        console.log('🎥 Publishing local video track...');
        try {
          const videoTrack = await createLocalVideoTrack({
            resolution: {
              width: 1280,
              height: 720
            }
          });
          await room.localParticipant.publishTrack(videoTrack);
          console.log('✅ Video track published.');
        } catch (error) {
          console.error('❌ Error creating video track:', error);
          // Fallback to basic video track
          try {
            const videoTrack = await createLocalVideoTrack();
            await room.localParticipant.publishTrack(videoTrack);
            console.log('✅ Video track published with fallback method.');
          } catch (fallbackError) {
            console.error('❌ Fallback video track creation also failed:', fallbackError);
          }
        }
      }

      if (audio) {
        console.log('🎙️ Publishing local audio track...');
        const audioTrack = await createLocalAudioTrack();
        await room.localParticipant.publishTrack(audioTrack);
        console.log('✅ Audio track published.');
      }
    } catch (err) {
      console.error('❌ Failed to publish local tracks:', err);
    }
  };

  /** 🛑 Unpublish Tracks when user becomes a viewer */
  const unpublishTracks = async (room) => {
    try {
      console.log('🔄 Unpublishing all local tracks (viewer mode)...');
      const tracks = room.localParticipant.tracks.values();
      for (const pub of tracks) {
        console.log(`🛑 Unpublishing ${pub.kind} track`);
        await room.localParticipant.unpublishTrack(pub.track);
      }
    } catch (err) {
      console.error('❌ Failed to unpublish tracks:', err);
    }
  };

  /** 🎯 Handle Room Connected */
  const handleConnected = async (room) => {
    console.log('✅ Connected to LiveKit room with role:', role, 'joinType:', joinType);
    roomRef.current = room;
    await publishTracks(room);
    onConnected?.(room);
  };

  useEffect(() => {
    if (!roomRef.current) return;
    const room = roomRef.current;

    if (role === 'viewer' || joinType === 'viewer') {
      unpublishTracks(room);
    } else {
      publishTracks(room);
    }
  }, [serverUrl, token, role, joinType, audio, video, connect]);

  const handleDisconnected = useCallback((reason) => {
    console.log('❌ Disconnected from LiveKit room:', reason);
    onDisconnected?.(reason);

    if (reason === 'network') {
      Alert.alert(
        'Connection Lost',
        'Your connection to the video room was lost. Please check your internet connection.',
        [{ text: 'OK' }]
      );
    }
  }, [onDisconnected]);

  const handleError = useCallback((error) => {
    console.error('❌ LiveKit error:', error);
    console.error('❌ Error details:', {
      message: error?.message,
      code: error?.code,
      name: error?.name,
      stack: error?.stack,
      serverUrl,
    });
    
    if (error?.message?.includes('room not found')) {
      Alert.alert(
        'Room Not Found',
        'The video room could not be found. Please try again.',
        [{ text: 'OK' }]
      );
    } else if (error?.message?.includes('token')) {
      Alert.alert(
        'Authentication Error',
        'Your access token is invalid. Please try again.',
        [{ text: 'OK' }]
      );
    } else if (error?.message?.includes('network') || error?.message?.includes('Failed to connect') || error?.code === 1006) {
      Alert.alert(
        'Connection Error',
        `Unable to connect to LiveKit server at ${serverUrl}.\n\nPlease check:\n• The server is running\n• Your device can reach ${serverUrl}\n• Your internet connection is active`,
        [{ text: 'OK' }]
      );
    } else {
      Alert.alert(
        'Connection Error',
        `Unable to connect: ${error?.message || 'Unknown error'}\n\nServer: ${serverUrl}`,
        [{ text: 'OK' }]
      );
    }
    
    onError?.(error);
  }, [onError, serverUrl]);

  // Validate connection parameters
  if (!token || !serverUrl) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Missing Connection Info</Text>
          <Text style={styles.errorText}>
            Token or server URL is missing.
          </Text>
        </View>
      </View>
    );
  }

  // Validate the server URL
  if (!serverUrl.startsWith('ws://') && !serverUrl.startsWith('wss://')) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Invalid Server URL</Text>
          <Text style={styles.errorText}>
            Server URL must start with ws:// or wss://
          </Text>
        </View>
      </View>
    );
  }

  // Validate the token
  if (!token || typeof token !== 'string' || token.length < 10) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Invalid Token</Text>
          <Text style={styles.errorText}>
            The provided token is invalid.
          </Text>
        </View>
      </View>
    );
  }

  console.log('✅ LiveKitRoomWrapper - Rendering LiveKitRoom');
  console.log('🔗 Connection details:', {
    serverUrl,
    tokenLength: token?.length,
    connect,
    audio,
    video,
  });
  
  // Render the LiveKit room
  return (
    <LiveKitRoom
      serverUrl={serverUrl}
      token={token}
      connect={connect}
      options={roomOptions}
      audio={audio}
      video={video}
      onError={handleError}
    >
      <RoomContent
        onConnected={handleConnected}
        onDisconnected={handleDisconnected}
        onError={handleError}
      >
        {children}
      </RoomContent>
    </LiveKitRoom>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.black || '#000',
  },
  errorContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white || '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.lightGray || '#999',
    textAlign: 'center',
    marginBottom: 16,
  },
});

export default LiveKitRoomWrapper;

