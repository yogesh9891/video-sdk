/**
 * useCallStateManager Hook
 * 
 * React hook for managing call state based on app state and call screen visibility.
 * Handles LiveKit room behavior, track management, and resource optimization.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { ConnectionState, ConnectionQuality } from '@livekit/react-native';
import appStateMonitor from '../services/AppStateMonitor';
import backgroundCallHandler from '../services/BackgroundCallHandler';
import callReconnectionManager from '../services/CallReconnectionManager';
import callResourceOptimizer from '../utils/CallResourceOptimizer';
import { APP_STATE, CALL_STATE, CALL_STATE_EVENTS } from '../utils/callStateConstants';

/**
 * Hook for managing call state based on app state
 * @param {Object} options - Configuration options
 * @param {Object} options.room - LiveKit room instance
 * @param {Object} options.localVideoTrack - Local video track
 * @param {Object} options.localAudioTrack - Local audio track
 * @param {boolean} options.callScreenActive - Whether call screen is currently active
 * @param {string} options.callType - Type of call ('video' or 'audio')
 * @returns {Object} Call state and management functions
 */
export const useCallStateManager = ({
  room,
  localVideoTrack,
  localAudioTrack,
  callScreenActive = true,
  callType = 'video',
  roomName = null,
  participantName = null,
  serverUrl = null,
}) => {
  // State
  const [callState, setCallState] = useState({
    appState: appStateMonitor.getCurrentState(),
    callScreenActive: callScreenActive,
    isConnected: false,
    connectionState: ConnectionState?.Disconnected,
    connectionQuality: null, // Will be set when connection quality is known
    shouldPublishVideo: callType === 'video' && callScreenActive,
    shouldPublishAudio: true, // Always publish audio (even in background)
    isVideoPaused: false,
    isAudioPaused: false,
  });

  const previousAppStateRef = useRef(appStateMonitor.getCurrentState());
  const previousCallScreenActiveRef = useRef(callScreenActive);
  const reconnectionTimeoutRef = useRef(null);

  /**
   * Update call screen active state
   */
  useEffect(() => {
    appStateMonitor.setCallScreenActive(callScreenActive);
    previousCallScreenActiveRef.current = callScreenActive;
  }, [callScreenActive]);

  /**
   * Subscribe to app state changes
   */
  useEffect(() => {
    const handleStateChange = (eventName, data) => {
      if (eventName === CALL_STATE_EVENTS.APP_STATE_CHANGED) {
        handleAppStateChange(data);
      } else if (eventName === CALL_STATE_EVENTS.CALL_SCREEN_VISIBILITY_CHANGED) {
        handleCallScreenVisibilityChange(data);
      }
    };

    const unsubscribe = appStateMonitor.subscribe(handleStateChange);

    return () => {
      unsubscribe();
    };
  }, []);

  /**
   * Handle app state changes
   */
  const handleAppStateChange = useCallback((data) => {
    const { currentState, previousState, isActive, isBackground } = data;
    
    setCallState(prev => {
      const newState = {
        ...prev,
        appState: currentState,
      };

      // Handle transition to background
      if (isBackground && previousState === APP_STATE.ACTIVE) {
        // Pause video when going to background, keep audio
        // IMPORTANT: Don't disconnect the room, just pause video (like Google Meet)
        newState.shouldPublishVideo = false;
        newState.isVideoPaused = true;
        
        // Pause video track if available (but keep room connected)
        if (localVideoTrack) {
          const track = localVideoTrack.track || localVideoTrack;
          if (track && typeof track.setEnabled === 'function') {
            // Unpublish video track to save resources, but keep connection alive
            track.setEnabled(false).catch(err => {
              console.warn('Failed to disable video track:', err);
            });
          }
        }
        
        // CRITICAL: Ensure audio stays active in background (like Google Meet)
        if (localAudioTrack) {
          const audioTrack = localAudioTrack.track || localAudioTrack;
          if (audioTrack && typeof audioTrack.setEnabled === 'function') {
            // Make sure audio is enabled and stays enabled
            audioTrack.setEnabled(true).catch(err => {
              console.warn('Failed to ensure audio is enabled:', err);
            });
          }
          
          // Also ensure the track publication is active
          if (room?.localParticipant) {
            const audioPublication = room.localParticipant.audioTrackPublications.values().next().value;
            if (audioPublication && !audioPublication.isSubscribed) {
              console.log('[useCallStateManager] Ensuring audio track is published for background operation');
            }
          }
        }
        
        console.log('[useCallStateManager] ✅ App going to background - video paused, AUDIO ACTIVE (Google Meet behavior), connection maintained');
      }
      
      // Handle transition to foreground
      if (isActive && previousState === APP_STATE.BACKGROUND) {
        console.log('[useCallStateManager] App returning to foreground - checking connection');
        
        // First, check if room is still connected
        if (room) {
          const isRoomConnected = room.state === 'connected' || 
                                 room.state === ConnectionState?.Connected;
          
          if (isRoomConnected) {
            console.log('[useCallStateManager] ✅ Room still connected (like Google Meet), resuming video');
            // Room is still connected, just resume video if call screen is active
            if (callScreenActive && callType === 'video') {
              newState.shouldPublishVideo = true;
              newState.isVideoPaused = false;
              
              // Enable video track if available
              if (localVideoTrack) {
                const track = localVideoTrack.track || localVideoTrack;
                if (track && typeof track.setEnabled === 'function') {
                  // Small delay to ensure smooth transition
                  setTimeout(() => {
                    track.setEnabled(true).catch(err => {
                      console.warn('Failed to enable video track:', err);
                    });
                  }, 100);
                }
              }
            }
            
            // Ensure audio is still active
            if (localAudioTrack) {
              const audioTrack = localAudioTrack.track || localAudioTrack;
              if (audioTrack && typeof audioTrack.setEnabled === 'function') {
                audioTrack.setEnabled(true).catch(err => {
                  console.warn('Failed to ensure audio is enabled:', err);
                });
              }
            }
          } else {
            console.log('[useCallStateManager] ⚠️ Room disconnected, will be handled by reconnection manager');
            // Room is disconnected - reconnection manager will handle it
            // Don't change video state here, let reconnection happen first
          }
        }
      }

      previousAppStateRef.current = currentState;
      return newState;
    });
  }, [localVideoTrack, localAudioTrack, callScreenActive, callType, room]);

  /**
   * Handle call screen visibility changes
   */
  const handleCallScreenVisibilityChange = useCallback((data) => {
    const { active } = data;
    
    setCallState(prev => {
      const newState = {
        ...prev,
        callScreenActive: active,
      };

      // If call screen becomes active and app is in foreground, enable video
      if (active && prev.appState === APP_STATE.ACTIVE && callType === 'video') {
        newState.shouldPublishVideo = true;
        newState.isVideoPaused = false;
        
        if (localVideoTrack) {
          const track = localVideoTrack.track || localVideoTrack;
          if (track && typeof track.setEnabled === 'function') {
            track.setEnabled(true).catch(err => {
              console.warn('Failed to enable video track:', err);
            });
          }
        }
      }
      
      // If call screen becomes inactive, pause video
      if (!active && callType === 'video') {
        newState.shouldPublishVideo = false;
        newState.isVideoPaused = true;
        
        if (localVideoTrack) {
          const track = localVideoTrack.track || localVideoTrack;
          if (track && typeof track.setEnabled === 'function') {
            track.setEnabled(false).catch(err => {
              console.warn('Failed to disable video track:', err);
            });
          }
        }
      }

      return newState;
    });
  }, [localVideoTrack, callType]);

  /**
   * Monitor room connection state
   */
  useEffect(() => {
    if (!room) return;

    const updateConnectionState = () => {
      // Room state can be a string ('connected', 'disconnected', etc.) or enum
      const isConnected = room.state === 'connected' || 
                         room.state === ConnectionState?.Connected ||
                         room.state === ConnectionState?.Connected?.toString();
      
      setCallState(prev => {
        // Don't update to disconnected if app is in background (like Google Meet - connection stays alive)
        if (!isConnected && appStateMonitor.isBackground()) {
          console.log('[useCallStateManager] Room appears disconnected but app is in background - keeping connection state (Google Meet behavior)');
          // Keep previous connected state to prevent UI from showing disconnected
          return {
            ...prev,
            // Keep isConnected as true if it was connected before
            isConnected: prev.isConnected || false,
            connectionState: prev.connectionState || room.state,
          };
        }
        
        return {
          ...prev,
          isConnected: isConnected,
          connectionState: room.state,
        };
      });
    };

    // Initial state
    updateConnectionState();

    // Listen to connection state changes
    const handleConnectionStateChanged = (state) => {
      // State can be a string or enum
      const isConnected = state === 'connected' || 
                         state === ConnectionState?.Connected ||
                         state === ConnectionState?.Connected?.toString();
      
      setCallState(prev => {
        // Don't update to disconnected if app is in background (like Google Meet - connection stays alive)
        if (!isConnected && appStateMonitor.isBackground()) {
          console.log('[useCallStateManager] Connection state changed to disconnected but app is in background - keeping connection state (Google Meet behavior)');
          // Keep previous connected state to prevent UI from showing disconnected
          return {
            ...prev,
            // Keep isConnected as true if it was connected before
            isConnected: prev.isConnected || false,
            connectionState: prev.connectionState || state,
          };
        }
        
        return {
          ...prev,
          isConnected: isConnected,
          connectionState: state,
        };
      });
    };

    // Set up event listeners
    if (room.on) {
      room.on('ConnectionStateChanged', handleConnectionStateChanged);
    }

    return () => {
      if (room.off) {
        room.off('ConnectionStateChanged', handleConnectionStateChanged);
      }
    };
  }, [room]);

  /**
   * Monitor connection quality
   */
  useEffect(() => {
    if (!room) return;

    const handleConnectionQualityChanged = (quality, participant) => {
      if (participant?.identity === room.localParticipant?.identity) {
        // Update resource optimizer
        callResourceOptimizer.updateConnectionQuality(quality);
        
        setCallState(prev => ({
          ...prev,
          connectionQuality: quality,
        }));
      }
    };

    if (room.on) {
      room.on('ConnectionQualityChanged', handleConnectionQualityChanged);
    }

    return () => {
      if (room.off) {
        room.off('ConnectionQualityChanged', handleConnectionQualityChanged);
      }
    };
  }, [room]);

  /**
   * Update resource optimizer when app state or call screen visibility changes
   */
  useEffect(() => {
    callResourceOptimizer.updateAppState(callState.appState);
    callResourceOptimizer.updateCallScreenActive(callScreenActive);
    callResourceOptimizer.updateConnectionQuality(callState.connectionQuality);
  }, [callState.appState, callScreenActive, callState.connectionQuality]);

  /**
   * Initialize background call handler when call starts
   * This ensures audio works in background like Google Meet
   */
  useEffect(() => {
    if (room && callState.isConnected) {
      // Initialize background handler immediately when connected
      backgroundCallHandler.initialize(callType).catch(err => {
        console.warn('Failed to initialize background call handler:', err);
      });
      
      // Also ensure audio track is published and enabled for background operation
      if (room.localParticipant && localAudioTrack) {
        const audioTrack = localAudioTrack.track || localAudioTrack;
        if (audioTrack && typeof audioTrack.setEnabled === 'function') {
          // Ensure audio is enabled for background operation
          audioTrack.setEnabled(true).then(() => {
            console.log('[useCallStateManager] ✅ Audio track enabled for background operation (Google Meet behavior)');
          }).catch(err => {
            console.warn('Failed to enable audio for background:', err);
          });
        }
      }
    }

    return () => {
      // Cleanup background call handler when call ends
      if (room) {
        backgroundCallHandler.cleanup().catch(err => {
          console.warn('Failed to cleanup background call handler:', err);
        });
      }
      
      if (reconnectionTimeoutRef.current) {
        clearTimeout(reconnectionTimeoutRef.current);
      }
    };
  }, [room, callState.isConnected, callType, localAudioTrack]);

  /**
   * Initialize reconnection manager when call starts
   * Only initialize after successful connection to avoid interfering with initial connection
   */
  useEffect(() => {
    // Only initialize if we have all required info and room is connected
    // Add a small delay to ensure connection is stable before enabling reconnection
    if (room && roomName && participantName && callState.isConnected) {
      const initTimeout = setTimeout(() => {
        // Double-check connection is still active before initializing
        const isStillConnected = room.state === 'connected' || 
                                room.state === ConnectionState?.Connected;
        
        if (isStillConnected) {
          callReconnectionManager.initialize({
            room,
            roomName,
            participantName,
            serverUrl,
            onReconnect: (reconnectedRoom) => {
              console.log('[useCallStateManager] Reconnection successful');
              setCallState(prev => ({
                ...prev,
                isConnected: true,
                connectionState: reconnectedRoom?.state || 'connected',
              }));
            },
            onReconnectError: (error) => {
              console.error('[useCallStateManager] Reconnection failed:', error);
              setCallState(prev => ({
                ...prev,
                error: error.message || 'Reconnection failed',
              }));
            },
          });
        }
      }, 2000); // Wait 2 seconds after connection to ensure stability

      return () => {
        clearTimeout(initTimeout);
        // Cleanup reconnection manager when call ends
        if (room) {
          callReconnectionManager.cleanup();
        }
      };
    }

    return () => {
      // Cleanup reconnection manager when call ends
      if (room) {
        callReconnectionManager.cleanup();
      }
    };
  }, [room, roomName, participantName, serverUrl, callState.isConnected]);

  /**
   * Manually pause video
   */
  const pauseVideo = useCallback(() => {
    if (localVideoTrack) {
      const track = localVideoTrack.track || localVideoTrack;
      if (track && typeof track.setEnabled === 'function') {
        track.setEnabled(false).catch(err => {
          console.warn('Failed to pause video:', err);
        });
      }
    }
    
    setCallState(prev => ({
      ...prev,
      shouldPublishVideo: false,
      isVideoPaused: true,
    }));
  }, [localVideoTrack]);

  /**
   * Manually resume video
   */
  const resumeVideo = useCallback(() => {
    if (localVideoTrack && callScreenActive && appStateMonitor.isActive()) {
      const track = localVideoTrack.track || localVideoTrack;
      if (track && typeof track.setEnabled === 'function') {
        track.setEnabled(true).catch(err => {
          console.warn('Failed to resume video:', err);
        });
      }
    }
    
    setCallState(prev => ({
      ...prev,
      shouldPublishVideo: callScreenActive && appStateMonitor.isActive(),
      isVideoPaused: false,
    }));
  }, [localVideoTrack, callScreenActive]);

  /**
   * Get current state info
   */
  const getStateInfo = useCallback(() => {
    return {
      ...callState,
      stateInfo: appStateMonitor.getStateInfo(),
      optimizations: callResourceOptimizer.getOptimizations(),
    };
  }, [callState]);

  /**
   * Get resource optimization recommendations
   */
  const getOptimizations = useCallback(() => {
    return callResourceOptimizer.getOptimizations();
  }, []);

  return {
    // State
    callState,
    
    // Computed values
    isAppActive: callState.appState === APP_STATE.ACTIVE,
    isAppBackground: callState.appState === APP_STATE.BACKGROUND,
    shouldShowVideo: callState.shouldPublishVideo && !callState.isVideoPaused,
    
    // Actions
    pauseVideo,
    resumeVideo,
    getStateInfo,
    getOptimizations,
  };
};

export default useCallStateManager;
