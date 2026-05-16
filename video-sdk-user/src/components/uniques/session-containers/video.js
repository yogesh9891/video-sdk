import React, { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from "react";
import {
  View,
  PermissionsAndroid,
  StyleSheet,
  ToastAndroid,
  Text,
  TouchableOpacity,
  PanResponder,
  Dimensions,
  ImageBackground,
  Animated,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import {
  VideoView,
  useRoomContext,
  useLocalParticipant,
  useTracks,
  useParticipants,
} from '@livekit/react-native';
import { Track } from 'livekit-client';

import { LIVEKIT_CONFIG } from "../../../utils/constant";
import controller from "../../../utils/controller/_index";
import { useLiveKitQuality } from '../../../hooks/useLiveKitQuality';
import { LowInternetWarning } from './LowInternetWarning';
import { ConnectionQualityIndicator } from './ConnectionQualityIndicator';
import FastImage from "react-native-fast-image";
import { ChatIcon, EndIcon, MicIcon2, SpeakerIcon, CameraIcon2, CameraSwitchIcon } from "../../../utils/icons";
import { PERMISSIONS, request } from "react-native-permissions";
import LiveKitRoomWrapper from "../../LiveKitRoomWrapper";

// Audio session management for iOS
const useAudioSession = (callType, isSpeakerOn) => {
  useEffect(() => {
    if (Platform.OS === 'ios' && callType === 'audio') {
      console.log('📱 iOS Audio session configured for call');
      
      // Note: In production, you would use react-native-incall-manager here
      // Example:
      // InCallManager.start({ media: 'audio' });
      // InCallManager.setForceSpeakerphoneOn(isSpeakerOn);
      
      return () => {
        // InCallManager.stop();
      };
    }
  }, [callType, isSpeakerOn, Platform.OS]);
};

// Inner component
const CallScreenInner = forwardRef(({
  callType,
  onCallTypeChange,
  roomId,
  waitlistId,
  userDetails,
  actionHandlers,
  sessionDetails,
  onCleanup,
  serverUrl,
}, ref) => {
  // Use LiveKit hooks
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();
  const tracks = useTracks();
  const participants = useParticipants();

  // Find tracks from hooks with null safety
  const localVideoTrack = tracks.find(t => 
    t?.participant?.identity === localParticipant?.identity && 
    t?.source === Track.Source.Camera
  );
  const localAudioTrack = tracks.find(t => 
    t?.participant?.identity === localParticipant?.identity && 
    t?.source === Track.Source.Microphone
  );
  const remoteVideoTrack = tracks.find(t => 
    t?.participant?.identity !== localParticipant?.identity && 
    t?.source === Track.Source.Camera
  );
  const remoteAudioTrack = tracks.find(t => 
    t?.participant?.identity !== localParticipant?.identity && 
    t?.source === Track.Source.Microphone
  );
  const remoteParticipant = participants.find(p => p?.identity !== localParticipant?.identity);

  const [callState, setCallState] = useState({
    isConnected: room?.state === 'connected',
    remoteParticipant: remoteParticipant || null,
    isMuted: false,
    isCameraOff: callType === 'audio',
    isVideoHidden: callType === 'audio',
    isFrontCamera: true,
    isSpeakerOn: Platform.OS === 'android', // Default speaker on for Android, off for iOS
  });

  // Use audio session hook for iOS
  useAudioSession(callType, callState.isSpeakerOn);
  
  // Quality monitoring
  const qualityState = useLiveKitQuality(room);

  // Dragging video handlers for video calls
  const pan = useRef(new Animated.ValueXY()).current;
  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

  const panResponder = useRef(
    callType === 'video' ? PanResponder.create({
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        pan.setOffset({
          x: pan.x._value,
          y: pan.y._value
        });
      },
      onPanResponderMove: (_, gesture) => {
        const newX = pan.x._offset + gesture.dx;
        const newY = pan.y._offset + gesture.dy;

        const boundedX = Math.max(10, Math.min(newX, screenWidth - 110));
        const boundedY = Math.max(10, Math.min(newY, screenHeight - 190));

        pan.x.setValue(boundedX - pan.x._offset);
        pan.y.setValue(boundedY - pan.y._offset);
      },
      onPanResponderRelease: () => {
        pan.flattenOffset();
      }
    }) : null
  ).current;

  // Set initial position for video PIP
  useEffect(() => {
    if (callType === 'video') {
      pan.setValue({ x: screenWidth - 110, y: screenHeight - 280 });
    }
  }, [callType, screenWidth, screenHeight]);

  // Sync state with room
  useEffect(() => {
    if (room) {
      const isConnected = room.state === 'connected';
      setCallState(prev => ({
        ...prev,
        isConnected: isConnected,
      }));
      
      console.log(`📱 Room state: ${room.state} on ${Platform.OS}`);
    }
  }, [room?.state]);

  // Debug audio track status
  useEffect(() => {
    console.log(`🎤 Audio Debug - Platform: ${Platform.OS}`, {
      hasLocalAudio: !!localAudioTrack,
      localAudioId: localAudioTrack?.id,
      localAudioEnabled: localAudioTrack?.isEnabled,
      hasRemoteAudio: !!remoteAudioTrack,
      remoteAudioId: remoteAudioTrack?.id,
      participants: participants.length,
      tracks: tracks.length,
    });
  }, [localAudioTrack, remoteAudioTrack, participants.length, tracks.length]);

  const toggleMute = useCallback(async () => {
    try {
      if (localParticipant) {
        const newMutedState = !callState.isMuted;
        
        // IMPORTANT: setMicrophoneEnabled expects true for enabled, false for disabled
        await localParticipant.setMicrophoneEnabled(!newMutedState);
        
        setCallState(prev => ({ ...prev, isMuted: newMutedState }));
        
        const message = newMutedState ? 'Muted' : 'Unmuted';
        console.log(`🎤 ${message} on ${Platform.OS}`);
        
        if (Platform.OS === 'ios') {
          Alert.alert(message);
        } else {
          ToastAndroid.show(message, ToastAndroid.SHORT);
        }
        
        // Also update the audio track directly if available
        if (localAudioTrack && typeof localAudioTrack.setEnabled === 'function') {
          await localAudioTrack.setEnabled(!newMutedState);
        }
      } else {
        console.warn('⚠️ Cannot toggle mute: localParticipant is null');
      }
    } catch (error) {
      console.error('❌ Error toggling mute:', error);
    }
  }, [localParticipant, callState.isMuted, localAudioTrack]);

  const toggleCamera = useCallback(async () => {
    try {
      if (localParticipant && callType === 'video') {
        const currentCameraState = localParticipant.isCameraEnabled;
        const newCameraState = !currentCameraState;
        await localParticipant.setCameraEnabled(newCameraState);
        setCallState(prev => ({ ...prev, isCameraOff: !newCameraState }));
        
        const message = newCameraState ? 'Camera On' : 'Camera Off';
        if (Platform.OS === 'ios') {
          Alert.alert(message);
        } else {
          ToastAndroid.show(message, ToastAndroid.SHORT);
        }
      }
    } catch (error) {
      console.error('Error toggling camera:', error);
    }
  }, [localParticipant, callType]);

  const switchCamera = useCallback(async () => {
    try {
      if (localVideoTrack && callType === 'video') {
        await localVideoTrack.switchCamera();
        const newIsFrontCamera = !callState.isFrontCamera;
        setCallState(prev => {
          const message = `Switched to ${newIsFrontCamera ? 'front' : 'back'} camera`;
          if (Platform.OS === 'ios') {
            Alert.alert(message);
          } else {
            ToastAndroid.show(message, ToastAndroid.SHORT);
          }
          return ({ ...prev, isFrontCamera: newIsFrontCamera });
        });
      }
    } catch (error) {
      console.error('Error switching camera:', error);
    }
  }, [localVideoTrack, callState.isFrontCamera, callType]);

  const toggleSpeaker = useCallback(async () => {
    try {
      const newSpeakerState = !callState.isSpeakerOn;
      setCallState(prev => ({ ...prev, isSpeakerOn: newSpeakerState }));
      
      console.log(`🔊 Speaker: ${newSpeakerState ? 'ON' : 'OFF'} on ${Platform.OS}`);
      
      // Note: For production, use react-native-incall-manager
      // InCallManager.setForceSpeakerphoneOn(newSpeakerState);
      
      if (Platform.OS === 'ios') {
        Alert.alert(newSpeakerState ? 'Speaker On' : 'Speaker Off');
      } else {
        ToastAndroid.show(newSpeakerState ? 'Speaker On' : 'Speaker Off', ToastAndroid.SHORT);
      }
    } catch (error) {
      console.error('Error toggling speaker:', error);
    }
  }, [callState.isSpeakerOn]);

  useImperativeHandle(ref, () => ({
    cleanup: onCleanup,
    toggleMute,
    toggleSpeaker,
    toggleCamera,
    switchCamera,
    getCallState: () => callState,
    getAudioStatus: () => ({
      hasLocalAudio: !!localAudioTrack,
      hasRemoteAudio: !!remoteAudioTrack,
      isMuted: callState.isMuted,
      platform: Platform.OS
    })
  }));

  const isValidCallType = callType === 'video' || callType === 'audio';

  if (!isValidCallType) {
    return (
      <View style={styles.invalidCallContainer}>
        <Text style={styles.invalidCallText}>
          Call type not supported
        </Text>
      </View>
    );
  }

  return (
    <View style={[
      styles.container,
      callType === 'audio' ? styles.audioContainer : styles.videoContainer
    ]}>

      {/* Low Internet Warning */}
      <LowInternetWarning
        show={qualityState.showLowConnectivityWarning}
        connectionQuality={qualityState.connectionQuality}
        networkType={qualityState.networkType}
      />

      {/* Connection Quality Indicator */}
      {callType === 'video' && (
        <View style={styles.qualityIndicatorContainer}>
          <ConnectionQualityIndicator 
            quality={qualityState.connectionQuality} 
          />
        </View>
      )}

      {callType === 'video' && (
        <>
          <Animated.View
            style={[
              styles.localContainer,
              {
                transform: [
                  { translateX: pan.x },
                  { translateY: pan.y }
                ]
              }
            ]}
            {...(panResponder?.panHandlers || {})}
          >
            {callState.isConnected && localVideoTrack && !callState.isVideoHidden ? (
              <VideoView
                style={styles.videoView}
                track={localVideoTrack}
                mirror={true}
                zOrder={1}
              />
            ) : (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>
                  {!callState.isConnected
                    ? "Connecting..."
                    : "Video Hidden"}
                </Text>
              </View>
            )}
          </Animated.View>
          <View style={styles.remoteContainer}>
            {remoteVideoTrack ? (
              <VideoView
                style={styles.videoView}
                track={remoteVideoTrack}
                mirror={false}
              />
            ) : (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Waiting for other user...</Text>
              </View>
            )}
          </View>
        </>
      )}

      {callType === 'audio' && (
        <ImageBackground 
          source={{ uri: 'https://firebasestorage.googleapis.com/v0/b/occult-science-vedicmeet.appspot.com/o/apps%2Fassests%2FCustomerSupportChatImageBackground.jpg?alt=media' }} 
          style={styles.audioMainContainer}
        >
          <View style={styles.audioCallContainer}>
            <View style={{ gap: 10 }}>
              <FastImage
                source={{ uri: sessionDetails?.consultantDetails?.profileImage }}
                style={{ width: 150, height: 150, borderRadius: 100, borderWidth: 2, borderColor: '#000' }}
                resizeMode={FastImage.resizeMode.cover}
              />
              <Text style={{ fontSize: 16, fontWeight: '500', color: '#000', textAlign: 'center' }}>{userDetails?.name}</Text>
            </View>

            <Text style={[styles.callStatusText, { marginTop: 70 }]}>
              {!callState.isConnected
                ? "Connecting..."
                : callState.remoteParticipant
                  ? "Call Connected"
                  : "Waiting for other user..."}
            </Text>
            
            {/* Audio debug info */}
            {__DEV__ && (
              <View style={{ marginTop: 20, alignItems: 'center' }}>
                <Text style={{ color: '#666', fontSize: 12 }}>
                  Audio Status: {localAudioTrack ? '✓ Local' : '✗ No Local'} | {remoteAudioTrack ? '✓ Remote' : '✗ No Remote'}
                </Text>
                <Text style={{ color: '#666', fontSize: 10, marginTop: 5 }}>
                  Platform: {Platform.OS} | Muted: {callState.isMuted ? 'Yes' : 'No'}
                </Text>
              </View>
            )}
          </View>
        </ImageBackground>
      )}

      {/* Controls */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity onPress={() => { actionHandlers('switch', 'chat') }} style={styles.controlButton}>
          <ChatIcon w={24} color="#000" />
        </TouchableOpacity>

        {callType === 'audio' && (
          <TouchableOpacity onPress={toggleMute} style={styles.controlButton}>
            <MicIcon2 w={24} c={!callState.isMuted ? "red" : '#000'} />
          </TouchableOpacity>
        )}

        {callType === 'audio' && (
          <TouchableOpacity onPress={toggleSpeaker} style={styles.controlButton}>
            <SpeakerIcon w={24} height={24} c={callState.isSpeakerOn ? "red" : "#000"} />
          </TouchableOpacity>
        )}

        {callType === 'video' && (
          <TouchableOpacity onPress={toggleCamera} style={styles.controlButton}>
            <CameraIcon2 w={24} h={18} c={callState.isCameraOff ? "red" : "#000"} />
          </TouchableOpacity>
        )}

        {callType === 'video' && (
          <TouchableOpacity onPress={switchCamera} style={styles.controlButton}>
            <CameraSwitchIcon w={24} c={callState.isFrontCamera ? "red" : "#000"} />
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={() => { actionHandlers('video', 'end') }} style={[styles.controlButton, { height: 52, width: 52, backgroundColor: '#ff4444' }]}>
          <EndIcon w={50} c="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
});

// Outer component
const CallScreen = forwardRef(({
  callType,
  onCallTypeChange,
  roomId,
  waitlistId,
  userDetails,
  actionHandlers,
  sessionDetails
}, ref) => {
  const [token, setToken] = useState(null);
  const [serverUrl, setServerUrl] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasInitialized, setHasInitialized] = useState(false);

  const isValidCallType = callType === 'video' || callType === 'audio';

  const requestPermissions = async (type) => {
    try {
      console.log(`🔐 Requesting ${type} permissions on ${Platform.OS}`);
      
      if (Platform.OS === 'ios') {
        const audioStatus = await request(PERMISSIONS.IOS.MICROPHONE);
        console.log('🎤 iOS Microphone permission:', audioStatus);
        
        if (type === 'video') {
          const cameraStatus = await request(PERMISSIONS.IOS.CAMERA);
          console.log('📷 iOS Camera permission:', cameraStatus);
          return audioStatus === 'granted' && cameraStatus === 'granted';
        }
        return audioStatus === 'granted';
      } else {
        const permissions = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
        if (type === 'video') {
          permissions.push(PermissionsAndroid.PERMISSIONS.CAMERA);
        }

        const granted = await PermissionsAndroid.requestMultiple(permissions);
        
        if (type === 'video') {
          return granted["android.permission.CAMERA"] === PermissionsAndroid.RESULTS.GRANTED &&
            granted["android.permission.RECORD_AUDIO"] === PermissionsAndroid.RESULTS.GRANTED;
        }
        return granted["android.permission.RECORD_AUDIO"] === PermissionsAndroid.RESULTS.GRANTED;
      }
    } catch (err) {
      console.warn('Permission error:', err);
      return false;
    }
  };

  const initLiveKit = useCallback(async () => {
    console.log(`📱 Initializing LiveKit on ${Platform.OS} for ${callType} call`);
    try {
      setIsLoading(true);
      setError(null);

      const hasPermissions = await requestPermissions(callType);
      if (!hasPermissions) {
        throw new Error(`${Platform.OS === 'ios' ? 'iOS' : 'Android'} permissions required for ${callType} call`);
      }

      console.log('🔑 Generating token for room:', roomId);
      
      const tokenResponse = await controller.sessions.generateToken({
        roomName: roomId,
        participantName: userDetails?.name || 'User',
        platform: Platform.OS,
      });

      console.log('🔑 Token response success:', tokenResponse.success);
      
      if (!tokenResponse.success || !tokenResponse.data) {
        throw new Error('Failed to get LiveKit token');
      }
      
      const tokenData = tokenResponse.data;
      let token = tokenData.token || tokenData.participant_token;
      
      if (typeof token === 'object' && token !== null) {
        token = token.token || token.participant_token || null;
      }
      
      if (!token || typeof token !== 'string' || token.length === 0) {
        throw new Error('Invalid token format received');
      }
      
      console.log('🔑 Token received');
      
      let finalServerUrl = tokenData.serverUrl || tokenData.url || LIVEKIT_CONFIG.serverUrl;
      
      // Normalize server URL
      if (finalServerUrl) {
        finalServerUrl = finalServerUrl.trim();
        if (finalServerUrl.endsWith('/')) {
          finalServerUrl = finalServerUrl.slice(0, -1);
        }
        if (!finalServerUrl.startsWith('ws://') && !finalServerUrl.startsWith('wss://')) {
          console.log('⚠️ Adding wss:// protocol');
          finalServerUrl = 'wss://' + finalServerUrl;
        }
      }
      
      console.log('🔗 Server URL:', finalServerUrl);
      
      if (!finalServerUrl || (!finalServerUrl.startsWith('ws://') && !finalServerUrl.startsWith('wss://'))) {
        throw new Error('Invalid server URL format');
      }
      
      setToken(token);
      setServerUrl(finalServerUrl);
      setHasInitialized(true);
      
      console.log(`✅ LiveKit initialized for ${Platform.OS}`);

    } catch (error) {
      console.error('LiveKit initialization error:', error);
      setError(error.message);
      
      if (Platform.OS === 'ios') {
        Alert.alert('Initialization Failed', error.message);
      } else {
        ToastAndroid.show('Failed to initialize call', ToastAndroid.LONG);
      }
    } finally {
      setIsLoading(false);
    }
  }, [callType, roomId, userDetails]);

  const cleanup = useCallback(async () => {
    console.log('🧹 Cleanup called for call screen');
  }, []);

  useEffect(() => {
    if (isValidCallType && !hasInitialized) {
      initLiveKit();
    }

    return () => {
      if (hasInitialized) {
        cleanup();
      }
    };
  }, [isValidCallType, waitlistId, initLiveKit, cleanup, hasInitialized]);

  useImperativeHandle(ref, () => ({
    cleanup,
    reconnect: () => {
      setHasInitialized(false);
      setError(null);
      initLiveKit();
    },
  }));

  if (!isValidCallType) {
    return (
      <View style={styles.invalidCallContainer}>
        <Text style={styles.invalidCallText}>
          Call type not supported
        </Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={[styles.container, callType === 'audio' && styles.audioContainer]}>
        <View style={styles.initializingContainer}>
          <ActivityIndicator size="large" color="#C13B3B" />
          <Text style={styles.initializingText}>
            Initializing {callType} call...
          </Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setError(null);
            setHasInitialized(false);
            initLiveKit();
          }}
        >
          <Text style={styles.retryText}>Retry Connection</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!token || !serverUrl) {
    return (
      <View style={styles.initializingContainer}>
        <ActivityIndicator size="large" color="#C13B3B" />
        <Text style={styles.initializingText}>
          Setting up connection...
        </Text>
      </View>
    );
  }

  // Render LiveKitRoomWrapper
  return (
    <LiveKitRoomWrapper
      serverUrl={serverUrl}
      token={token}
      role="participant"
      joinType={callType}
      audio={true}
      video={callType === 'video'}
      onConnected={(room) => {
        console.log(`✅ Connected to LiveKit room on ${Platform.OS}`);
      }}
      onDisconnected={(reason) => {
        console.log(`❌ Disconnected: ${reason}`);
        if (Platform.OS === 'ios') {
          Alert.alert('Call Disconnected', reason || 'Connection lost');
        }
      }}
      onError={(error) => {
        console.error(`❌ LiveKit error:`, error);
        setError(error?.message || 'Connection error');
      }}
    >
      <CallScreenInner
        ref={ref}
        callType={callType}
        onCallTypeChange={onCallTypeChange}
        roomId={roomId}
        waitlistId={waitlistId}
        userDetails={userDetails}
        actionHandlers={actionHandlers}
        sessionDetails={sessionDetails}
        onCleanup={cleanup}
        serverUrl={serverUrl}
      />
    </LiveKitRoomWrapper>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  videoContainer: {
    backgroundColor: '#000',
  },
  audioContainer: {
    backgroundColor: '#fff',
    flex: 1,
  },
  audioMainContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  audioCallContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  callStatusText: {
    fontSize: 18,
    color: '#C13B3B',
    marginBottom: 30,
    fontWeight: '500',
  },
  localContainer: {
    width: 100,
    height: 180,
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    position: 'absolute',
    zIndex: 2,
  },
  remoteContainer: {
    flex: 1,
    height: '100%',
    backgroundColor: '#222',
    position: 'relative',
  },
  videoView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#333',
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  controlButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  errorText: {
    color: '#ff4444',
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#C13B3B',
    padding: 12,
    borderRadius: 8,
    minWidth: 150,
    alignItems: 'center',
  },
  retryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  invalidCallContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  invalidCallText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  initializingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  initializingText: {
    fontSize: 16,
    color: '#C13B3B',
    fontWeight: '500',
    marginTop: 10,
    textAlign: 'center',
  },
  qualityIndicatorContainer: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 999,
  },
});

export default CallScreen;