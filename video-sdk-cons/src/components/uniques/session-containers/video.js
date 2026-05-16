import React, { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from "react";
import {
  View,
  PermissionsAndroid,
  StyleSheet,
  ToastAndroid,
  Text,
  TouchableOpacity,
  ImageBackground,
  PanResponder,
  Animated,
  Dimensions,
  Platform,
} from "react-native";
import {
  VideoView,
  ConnectionState,
  ConnectionQuality,
  useRoomContext,
  useLocalParticipant,
  useTracks,
  useParticipants,
} from '@livekit/react-native';
import { Track } from 'livekit-client';

import { LIVEKIT_CONFIG } from "../../../utils/constants";
import controller from "../../../utils/controller/_index";
import { AddIcon2, CameraIcon2, CameraSwitchIcon, ChatIcon, EndIcon, MicIcon2, SpeakerIcon } from "../../../utils/icons";
import ToolsTabs from "../ToolsTabs";
import { PERMISSIONS, request } from "react-native-permissions";
import { showToast } from "../../../utils/functions/commons";
import { ImageWithFallback, SimpleRoundedButton } from "../../commons";
import { useLiveKitQuality } from '../../../hooks/useLiveKitQuality';
import { useAdaptiveVideoQuality } from '../../../hooks/useAdaptiveVideoQuality';
import { adjustAudioQuality } from '../../../utils/livekitAudioManager';
import { LowInternetWarning } from './LowInternetWarning';
import { ConnectionQualityIndicator } from './ConnectionQualityIndicator';
import LiveKitRoomWrapper from "../../LiveKitRoomWrapper";
import { ActivityIndicator } from "react-native";

// Inner component that uses LiveKit hooks (must be inside LiveKitRoom context)
const CallScreenInner = forwardRef(({
  callType = 'video',
  onCallTypeChange,
  roomId,
  selectTool,
  userDetails,
  actionHandlers,
  onCleanup
}, ref) => {
  // Use LiveKit hooks instead of manual Room instance
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();
  const tracks = useTracks();
  const participants = useParticipants();

  // Find tracks from hooks
  const localVideoTrack = tracks.find(t => 
    t.participant.identity === localParticipant?.identity && 
    t.source === Track.Source.Camera
  );
  const localAudioTrack = tracks.find(t => 
    t.participant.identity === localParticipant?.identity && 
    t.source === Track.Source.Microphone
  );
  const remoteVideoTrack = tracks.find(t => 
    t.participant.identity !== localParticipant?.identity && 
    t.source === Track.Source.Camera
  );
  const remoteAudioTrack = tracks.find(t => 
    t.participant.identity !== localParticipant?.identity && 
    t.source === Track.Source.Microphone
  );
  const remoteParticipant = participants.find(p => p.identity !== localParticipant?.identity);

  const [callState, setCallState] = useState({
    isConnected: room?.state === 'connected',
    remoteParticipant: remoteParticipant || null,
    isMuted: !localParticipant?.isMicrophoneEnabled,
    isCameraOff: !localParticipant?.isCameraEnabled || callType === 'audio',
    isVideoHidden: !localParticipant?.isCameraEnabled || callType === 'audio',
    isFrontCamera: true,
    error: null,
    isSpeakerOn: false
  });
  const [isToolBoxOpen, setIsToolBoxOpen] = useState(false);

  // Quality monitoring
  const qualityState = useLiveKitQuality(room);
  
  // Adaptive video quality
  useAdaptiveVideoQuality(
    localVideoTrack,
    qualityState.connectionQuality,
    qualityState.networkType,
    qualityState.isPoorConnection
  );
  const pan = useRef(new Animated.ValueXY()).current;
  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

  // Initialize PanResponder
  const panResponder = useRef(
    PanResponder.create({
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

        // Calculate bounded values with 10px margin
        const boundedX = Math.max(10, Math.min(newX, screenWidth - 110)); // 10px from left, 110px from right (100px width + 10px margin)
        const boundedY = Math.max(10, Math.min(newY, screenHeight - 190)); // 10px from top, 190px from bottom (180px height + 10px margin)

        pan.x.setValue(boundedX - pan.x._offset);
        pan.y.setValue(boundedY - pan.y._offset);
      },
      onPanResponderRelease: () => {
        pan.flattenOffset();
      }
    })
  ).current;

  // Set initial position
  useEffect(() => {
    pan.setValue({ x: screenWidth - 110, y: screenHeight - 280 });
  }, []);

  // Sync state with room and participant changes
  useEffect(() => {
    if (room) {
      setCallState(prev => ({
        ...prev,
        isConnected: room.state === 'connected',
      }));
    }
  }, [room?.state]);

  useEffect(() => {
    if (localParticipant) {
      setCallState(prev => ({
        ...prev,
        isMuted: !localParticipant.isMicrophoneEnabled,
        isCameraOff: !localParticipant.isCameraEnabled || callType === 'audio',
        isVideoHidden: !localParticipant.isCameraEnabled || callType === 'audio',
      }));
    }
  }, [localParticipant?.isMicrophoneEnabled, localParticipant?.isCameraEnabled, callType]);

  useEffect(() => {
    if (remoteParticipant) {
      setCallState(prev => ({
        ...prev,
        remoteParticipant: remoteParticipant,
      }));
    }
  }, [remoteParticipant]);

  const toggleMute = useCallback(async () => {
    try {
      if (localParticipant) {
        const newMutedState = !callState.isMuted;
        await localParticipant.setMicrophoneEnabled(newMutedState);
        setCallState(prev => ({ ...prev, isMuted: newMutedState }));
        showToast(newMutedState ? 'Muted' : 'Unmuted');
      }
    } catch (error) {
      showToast('Failed to toggle mute');
    }
  }, [localParticipant, callState.isMuted]);

  const toggleCamera = useCallback(async () => {
    try {
      if (localParticipant) {
        const currentCameraState = localParticipant.isCameraEnabled;
        const newCameraState = !currentCameraState;
        await localParticipant.setCameraEnabled(newCameraState);
        setCallState(prev => ({ ...prev, isCameraOff: !newCameraState }));
        showToast(newCameraState ? 'Camera On' : 'Camera Off');
      }
    } catch (error) {
      console.error('Error toggling camera:', error);
      showToast('Failed to toggle camera');
    }
  }, [localParticipant]);

  const toggleVideoVisibility = useCallback(() => {
    setCallState(prev => ({ ...prev, isVideoHidden: !prev.isVideoHidden }));
    showToast(callState.isVideoHidden ? 'Video Shown' : 'Video Hidden');
  }, []);

  const switchCamera = useCallback(async () => {
    try {
      if (localVideoTrack) {
        await localVideoTrack.switchCamera();
        setCallState(prev => {
          const newIsFrontCamera = !prev.isFrontCamera;
          showToast(`Switched to ${newIsFrontCamera ? 'front' : 'back'} camera`);
          return { ...prev, isFrontCamera: newIsFrontCamera };
        });
      }
    } catch (error) {
      showToast('Failed to switch camera');
    }
  }, [localVideoTrack]);

  const toggleSpeaker = useCallback(async () => {
    try {
      // LiveKit handles audio routing automatically
      // For manual control, you may need react-native-incall-manager or similar
      setCallState(prev => ({ ...prev, isSpeakerOn: !prev.isSpeakerOn }));
      showToast(callState.isSpeakerOn ? 'Speaker Off' : 'Speaker On');
    } catch (error) {
      showToast('Failed to toggle speaker');
    }
  }, [callState.isSpeakerOn]);

  // Call type switching is now handled in useEffect hook above

  const toolSelectionHandler = useCallback(_tool => {
    selectTool(_tool)
    setIsToolBoxOpen(false)
  }, [selectTool]);

  // Adjust audio quality based on connection
  useEffect(() => {
    if (localAudioTrack && qualityState.connectionQuality !== undefined) {
      adjustAudioQuality(localAudioTrack, qualityState.connectionQuality);
    }
  }, [localAudioTrack, qualityState.connectionQuality]);

  useImperativeHandle(ref, () => ({
    cleanup: onCleanup,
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

      {callType === 'video' && <>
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
          {...panResponder.panHandlers}
        >
          {callState.isConnected && localVideoTrack && !callState.isVideoHidden ? (
            <VideoView
              style={styles.myVideoView}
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
      </>}


      {callType === 'audio' && <ImageBackground source={{ uri: 'https://firebasestorage.googleapis.com/v0/b/occult-science-vedicmeet.appspot.com/o/apps%2Fassests%2FCustomerSupportChatImageBackground.jpg?alt=media' }} style={styles.audioMainContainer}>
        <View style={styles.audioCallContainer}>
          <View style={{ gap: 10 }}>
            <ImageWithFallback
              uri={userDetails?.profileImage}
              imgStyle={{ width: 100, height: 100, borderRadius: 50, borderWidth: 2, borderColor: '#000', backgroundColor: '#fff' }}
            />
            <Text style={{ fontSize: 16, fontWeight: '500', color: '#000', textAlign: 'center' }}>{userDetails?.name}</Text>
            <SimpleRoundedButton onPress={() => toolSelectionHandler('Details')} />
          </View>

          <Text style={[styles.callStatusText, { marginTop: 70 }]}>
            {!callState.isConnected
              ? "Connecting..."
              : callState.remoteParticipant
                ? "Call Connected"
                : "Waiting for other user..."}
          </Text>
        </View>
      </ImageBackground>}

      {/* <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={[styles.controlButton, callState.isMuted && styles.controlButtonActive]}
          onPress={toggleMute}
        >
          <Text style={styles.controlButtonText}>
            {callState.isMuted ? 'Mic on' : 'Mic off'}
          </Text>
        </TouchableOpacity>

        {callType === 'video' && (
          <>
            <TouchableOpacity
              style={[styles.controlButton, callState.isCameraOff && styles.controlButtonActive]}
              onPress={toggleCamera}
            >
              <Text style={styles.controlButtonText}>
                {callState.isCameraOff ? 'OFF' : 'ON'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.controlButton, callState.isVideoHidden && styles.controlButtonActive]}
              onPress={toggleVideoVisibility}
            >
              <Text style={[styles.controlButtonText, { fontSize: 10, textAlign: 'center' }]}>
                {callState.isVideoHidden ? 'visibility off' : 'visibility'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.controlButton}
              onPress={switchCamera}
            >
              <Text style={styles.controlButtonText}>
                {callState.isFrontCamera ? 'Back' : 'Front'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View> */}

      {/* controllers */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity onPress={() => setIsToolBoxOpen(!isToolBoxOpen)} style={styles.controlButton}>
          <AddIcon2 w={24} height={24} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => { actionHandlers('switch', 'chat') }} style={styles.controlButton}>
          <ChatIcon w={24} color="#000" />
        </TouchableOpacity>

        {callType === 'audio' && <TouchableOpacity onPress={toggleSpeaker} style={styles.controlButton}>
          <SpeakerIcon w={24} height={24} c={callState.isSpeakerOn ? "red" : "#000"} />
        </TouchableOpacity>}

        {callType === 'audio' && <TouchableOpacity onPress={toggleMute} style={styles.controlButton}>
          <MicIcon2 w={24} c={!callState.isMuted ? "red" : '#000'} />
        </TouchableOpacity>}

        {callType === 'video' && <TouchableOpacity onPress={toggleCamera} style={styles.controlButton}>
          <CameraIcon2 w={24} h={18} c={callState.isCameraOff ? "red" : "#000"} />
        </TouchableOpacity>}

        {callType === 'video' && <TouchableOpacity onPress={switchCamera} style={styles.controlButton}>
          <CameraSwitchIcon w={24} c={callState.isFrontCamera ? "red" : "#000"} />
        </TouchableOpacity>}

        <TouchableOpacity onPress={() => { actionHandlers('video', 'end') }} style={[styles.controlButton, { height: 52, width: 52 }]}>
          <EndIcon w={50} color="#fff" />
        </TouchableOpacity>
      </View>

      {isToolBoxOpen && <ToolsTabs
        onToolPress={_tool => toolSelectionHandler(_tool)}
      />}
    </View>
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
  audioProfilesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 20,
  },
  audioProfile: {
    alignItems: 'center',
  },
  audioAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#C13B3B',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  audioAvatarText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
  },
  audioName: {
    fontSize: 16,
    color: '#000',
    fontWeight: '500',
  },
  brandText: {
    backgroundColor: '#C13B3B',
    color: '#fff',
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 8,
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
  myVideoView: {
    flex: 1
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
  },
  nameLabel: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 5,
    borderRadius: 5,
    color: 'white',
    zIndex: 1,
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
  controlButtonActive: {
    backgroundColor: '#ff4444',
  },
  endCallButton: {
    backgroundColor: '#DC2626',
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#ff4444',
    fontSize: 16,
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#ff4444',
    padding: 10,
    borderRadius: 5,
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
  },
  initializingText: {
    fontSize: 16,
    color: '#C13B3B',
    fontWeight: '500',
  },
  qualityIndicatorContainer: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 999,
  },
});

// Outer component that handles token generation and wraps with LiveKitRoomWrapper
const CallScreen = forwardRef(({
  callType = 'video',
  onCallTypeChange,
  roomId,
  selectTool,
  userDetails,
  actionHandlers
}, ref) => {
  const [token, setToken] = useState(null);
  const [serverUrl, setServerUrl] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasInitialized, setHasInitialized] = useState(false);

  const isValidCallType = callType === 'video' || callType === 'audio';

  const requestPermissions = async (type) => {
    try {
      if (Platform.OS === 'ios') {
        const audioStatus = await request(PERMISSIONS.IOS.MICROPHONE);
        if (type === 'video') {
          const cameraStatus = await request(PERMISSIONS.IOS.CAMERA);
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
      console.warn(err);
      return false;
    }
  };

  const initLiveKit = useCallback(async () => {
    console.log('initializing LiveKit **************');
    try {
      setIsLoading(true);
      setError(null);

      const hasPermissions = await requestPermissions(callType);
      if (!hasPermissions) {
        throw new Error('Permissions required');
      }

      // Get token from backend
      const tokenResponse = await controller.sessions.generateToken({
        roomName: roomId,
        participantName: userDetails?.name || 'Consultant',
      });
      console.log('tokenResponse : ', JSON.stringify(tokenResponse, null, 2));
      
      if (!tokenResponse.success || !tokenResponse.data) {
        throw new Error('Failed to get LiveKit token - invalid response');
      }
      
      // Handle token - could be in token field or participant_token
      const tokenData = tokenResponse.data;
      let token = tokenData.token || tokenData.participant_token;
      
      // If token is an object, try to extract the actual token string
      if (typeof token === 'object' && token !== null) {
        token = token.token || token.participant_token || null;
      }
      
      if (!token || typeof token !== 'string' || token.length === 0) {
        console.error('Invalid token format:', tokenData);
        throw new Error('Invalid token format received from server');
      }
      
      console.log('token (first 50 chars):', token.substring(0, 50) + '...');
      
      // Set token and URL - prefer serverUrl from backend response
      let finalServerUrl = tokenData.serverUrl || tokenData.url || LIVEKIT_CONFIG.serverUrl;
      console.log('🔗 Server URL from token response:', tokenData.serverUrl);
      console.log('🔗 Server URL from tokenData.url:', tokenData.url);
      
      // Normalize server URL - remove trailing slashes and ensure proper format
      if (finalServerUrl) {
        finalServerUrl = finalServerUrl.trim();
        // Remove trailing slash if present
        if (finalServerUrl.endsWith('/')) {
          finalServerUrl = finalServerUrl.slice(0, -1);
        }
        // Ensure it starts with ws:// or wss://
        if (!finalServerUrl.startsWith('ws://') && !finalServerUrl.startsWith('wss://')) {
          console.warn('⚠️ Server URL missing protocol, adding ws://');
          finalServerUrl = 'ws://' + finalServerUrl;
        }
      }
      
      console.log('🔗 Final server URL being used:', finalServerUrl);
      
      if (!finalServerUrl || (!finalServerUrl.startsWith('ws://') && !finalServerUrl.startsWith('wss://'))) {
        console.error('❌ Invalid server URL format:', finalServerUrl);
        throw new Error(`Invalid server URL format: ${finalServerUrl}. Must start with ws:// or wss://`);
      }
      
      setToken(token);
      setServerUrl(finalServerUrl);
      setHasInitialized(true);

    } catch (error) {
      console.error('LiveKit initialization error:', error);
      setError(error.message);
      showToast('Failed to initialize call');
    } finally {
      setIsLoading(false);
    }
  }, [callType, roomId, userDetails]);

  const cleanup = useCallback(async () => {
    // Cleanup is handled by LiveKitRoomWrapper
    console.log('Cleanup called');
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
  }, [isValidCallType, initLiveKit, cleanup, hasInitialized]);

  useImperativeHandle(ref, () => ({
    cleanup,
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
            Initializing call...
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
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!token || !serverUrl) {
    return (
      <View style={styles.initializingContainer}>
        <Text style={styles.initializingText}>
          Waiting for connection...
        </Text>
      </View>
    );
  }

  // Render LiveKitRoomWrapper with inner component
  return (
    <LiveKitRoomWrapper
      serverUrl={serverUrl}
      token={token}
      role="participant"
      joinType={callType}
      audio={true}
      video={callType === 'video'}
      onConnected={(room) => {
        console.log('✅ Connected to LiveKit room:', room?.name);
      }}
      onDisconnected={(reason) => {
        console.log('❌ Disconnected from LiveKit room:', reason);
      }}
      onError={(error) => {
        console.error('❌ LiveKit error:', error);
        setError(error?.message || 'Connection error');
      }}
    >
      <CallScreenInner
        ref={ref}
        callType={callType}
        onCallTypeChange={onCallTypeChange}
        roomId={roomId}
        selectTool={selectTool}
        userDetails={userDetails}
        actionHandlers={actionHandlers}
        onCleanup={cleanup}
      />
    </LiveKitRoomWrapper>
  );
});

export default CallScreen;
