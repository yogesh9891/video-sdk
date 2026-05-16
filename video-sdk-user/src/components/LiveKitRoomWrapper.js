import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Alert, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { LiveKitRoom, useRoomContext, createLocalVideoTrack, createLocalAudioTrack } from '@livekit/react-native';
import { COLORS } from '../utils/constant';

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
      disconnectReason: room?.disconnectReason,
      platform: Platform.OS
    });
  }, [room]);

  useEffect(() => {
    if (room && room.state === 'connected' && !isConnected) {
      console.log('✅ Room connected via context:', room.name);
      setIsConnected(true);
      onConnected?.(room);
    } else if (room && room.state !== 'connected' && isConnected) {
      // Only fire onDisconnected when we were previously connected (actual disconnect)
      console.log('❌ Room disconnected via context:', room?.disconnectReason);
      setIsConnected(false);
      onDisconnected?.(room?.disconnectReason ?? room?.state ?? 'unknown');
    }
  }, [room, room?.state, isConnected, onConnected, onDisconnected]);

  // Note: Do NOT call onDisconnected when room.state === 'disconnected' in a separate effect.
  // The room starts in 'disconnected' before connecting; that would fire a false disconnect.
  // The effect above already handles real disconnects (connected -> disconnected).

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
  // Default LiveKit room options - optimized for cross-platform operation
  const defaultOptions = {
    adaptiveStream: true,
    dynacast: true,
    // Keep connection alive in background
    disconnectOnLeave: false,
    
    // Enhanced publish defaults for cross-platform compatibility
    publishDefaults: {
      simulcast: true,
      videoCodec: 'vp8',
      audioPreset: {
        maxBitrate: 32000,
        // Cross-platform audio codec preferences
        preferredAudioCodecs: ['opus'],
        stereo: false,
        // Optimize for mobile networks
        dtx: true, // Discontinuous Transmission for better mobile performance
        red: true, // Redundant coding for packet loss
      },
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
      noiseSuppression: true,
      sampleRate: 48000,
      channelCount: 1,
      // Platform-specific audio optimizations
      ...(Platform.OS === 'ios' && {
        ios: {
          voiceProcessing: true, // iOS voice processing for better quality
        }
      }),
    },
    
    rtcConfig: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
      ],
      iceConnectionReceivingTimeout: 30000,
      iceBackupCandidatePairPingInterval: 25000,
      
      // WebRTC configuration for better cross-platform compatibility
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require',
      iceCandidatePoolSize: 0,
      
      // Audio optimizations for mobile networks
      audioJitterBufferMaxPackets: 50,
      audioJitterBufferFastAccelerate: true,
      enableDscp: true, // Enable QoS tagging
      
      // Platform-specific WebRTC optimizations
      ...(Platform.OS === 'ios' && {
        audioProcessing: {
          echoCancellation: true,
          noiseSuppression: true,
          gainControl: true,
          typingNoiseDetection: true,
          highPassFilter: true,
          transientSuppression: true
        }
      }),
    },
  };

  const roomOptions = { ...defaultOptions, ...options };
  const roomRef = useRef(null);
  const audioTrackRef = useRef(null);
  const videoTrackRef = useRef(null);

  /** 🔄 Publish Tracks if Role Allows - SIMPLIFIED VERSION */
  const publishTracks = async (room) => {
    try {
      if (role === 'viewer' || joinType === 'viewer') {
        console.log('👀 Viewer mode — skipping publishing.');
        return;
      }

      console.log(`📱 Platform: ${Platform.OS}, Publishing tracks...`);
      
      // CRITICAL: Always publish audio first for audio calls
      if (audio) {
        console.log('🎙️ Publishing audio track...');
        try {
          // Use SIMPLE audio constraints that work on both platforms
          const audioConstraints = {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            sampleRate: 16000, // Lower sample rate for better compatibility
            channelCount: 1,
          };

          const audioTrack = await createLocalAudioTrack(audioConstraints);
          
          if (!audioTrack) {
            throw new Error('Failed to create audio track');
          }
          
          // Store reference
          audioTrackRef.current = audioTrack;
          
          // Publish audio track
          await room.localParticipant.publishTrack(audioTrack);
          
          // Ensure track is enabled
          if (audioTrack && typeof audioTrack.setEnabled === 'function') {
            await audioTrack.setEnabled(true);
          }
          
          console.log(`✅ Audio track published for ${Platform.OS}. Track ID: ${audioTrack.id}`);
          
          // Test the track by checking if it can be captured
          if (Platform.OS === 'ios') {
            // On iOS, we need to explicitly ensure the track is active
            setTimeout(async () => {
              try {
                if (audioTrack && typeof audioTrack.setEnabled === 'function') {
                  await audioTrack.setEnabled(true);
                  console.log('🔊 iOS Audio track re-enabled after delay');
                }
              } catch (e) {
                console.error('Failed to re-enable iOS audio:', e);
              }
            }, 1000);
          }
          
        } catch (error) {
          console.error('❌ Error creating/publishing audio track:', error);
          
          // Try with NO constraints as fallback
          try {
            console.log('🔄 Trying audio track without constraints...');
            const fallbackAudioTrack = await createLocalAudioTrack();
            
            if (fallbackAudioTrack) {
              audioTrackRef.current = fallbackAudioTrack;
              await room.localParticipant.publishTrack(fallbackAudioTrack);
              console.log('✅ Fallback audio track published.');
            }
          } catch (fallbackError) {
            console.error('❌ Fallback audio track also failed:', fallbackError);
            // Even if audio fails, continue with video if needed
          }
        }
      }

      // Publish video only if video is enabled and call type is video
      if (video && joinType === 'video') {
        console.log('🎥 Publishing video track...');
        try {
          const videoTrack = await createLocalVideoTrack({
            resolution: {
              width: 640,
              height: 480  // Lower resolution for better performance
            },
            frameRate: 15  // Lower frame rate for audio-first calls
          });
          
          if (videoTrack) {
            videoTrackRef.current = videoTrack;
            await room.localParticipant.publishTrack(videoTrack);
            console.log('✅ Video track published.');
          }
        } catch (error) {
          console.error('❌ Error creating video track:', error);
          // Video failure is acceptable for audio calls
        }
      }
    } catch (err) {
      console.error('❌ Failed to publish local tracks:', err);
    }
  };

  /** 🛑 Unpublish Tracks when user becomes a viewer */
  const unpublishTracks = async (room) => {
    try {
      console.log('🔄 Unpublishing all local tracks (viewer mode)...');
      
      // Unpublish audio track
      if (audioTrackRef.current && room?.localParticipant) {
        try {
          await room.localParticipant.unpublishTrack(audioTrackRef.current);
          console.log('🛑 Audio track unpublished');
        } catch (e) {
          console.error('Error unpublishing audio:', e);
        }
      }
      
      // Unpublish video track
      if (videoTrackRef.current && room?.localParticipant) {
        try {
          await room.localParticipant.unpublishTrack(videoTrackRef.current);
          console.log('🛑 Video track unpublished');
        } catch (e) {
          console.error('Error unpublishing video:', e);
        }
      }
      
      // Clear references
      audioTrackRef.current = null;
      videoTrackRef.current = null;
      
    } catch (err) {
      console.error('❌ Failed to unpublish tracks:', err);
    }
  };

  /** 🎯 Handle Room Connected */
  const handleConnected = async (room) => {
    console.log(`✅ Connected to LiveKit room on ${Platform.OS} with role:`, role, 'joinType:', joinType);
    console.log('📊 Room Details:', {
      name: room.name,
      sid: room.sid,
      participants: room.participants.size,
      localParticipant: room.localParticipant?.identity,
      platform: Platform.OS
    });
    
    roomRef.current = room;
    await publishTracks(room);
    onConnected?.(room);
  };

  // Re-publish tracks when role/joinType changes
  useEffect(() => {
    if (!roomRef.current) return;
    const room = roomRef.current;

    if (role === 'viewer' || joinType === 'viewer') {
      unpublishTracks(room);
    } else {
      publishTracks(room);
    }
  }, [role, joinType]);

  const handleDisconnected = useCallback((reason) => {
    console.log('❌ Disconnected from LiveKit room:', reason);
    
    // Clear refs on disconnect
    audioTrackRef.current = null;
    videoTrackRef.current = null;
    roomRef.current = null;
    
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
      platform: Platform.OS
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
        `Unable to connect to LiveKit server.\n\nPlease check:\n• Your internet connection\n• Server: ${serverUrl}`,
        [{ text: 'OK' }]
      );
    } else if (Platform.OS === 'ios' && error?.message?.includes('audio')) {
      Alert.alert(
        'Audio Permission Required',
        'Please grant microphone permission in Settings to make audio calls.',
        [{ text: 'OK' }]
      );
    } else {
      Alert.alert(
        'Connection Error',
        `Unable to connect: ${error?.message || 'Unknown error'}`,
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

  console.log(`✅ LiveKitRoomWrapper - Rendering LiveKitRoom on ${Platform.OS}`);
  
  // Render the LiveKit room
  return (
    <LiveKitRoom
      serverUrl={serverUrl}
      token={token}
      connect={connect}
      options={roomOptions}
      audio={audio}
      video={video}
      onConnected={handleConnected}
      onDisconnected={handleDisconnected}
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
    backgroundColor: COLORS.black,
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
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.lightGray,
    textAlign: 'center',
    marginBottom: 16,
  },
});

export default LiveKitRoomWrapper;