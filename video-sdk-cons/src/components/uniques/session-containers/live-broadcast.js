import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Room, RoomEvent, VideoView } from '@livekit/react-native';
import { View, Text, TouchableOpacity, StyleSheet, ToastAndroid, PermissionsAndroid } from 'react-native';
import { LIVEKIT_CONFIG } from '../../../utils/constants';
import controller from '../../../utils/controller/_index';
import { CameraIcon2, CrossIcon2, MicIcon2, SwitchCameraIcon, VMSmallIcon } from '../../../utils/icons';
import { showToast } from '../../../utils/functions/commons';

export function LiveBroadcastCMP({ requestEndBroadCast, broadCastID, mutedMoreThan3Minutes, onWaitlistUserPress }) {
    const [callState, setCallState] = useState({
        isConnected: false,
        isMuted: false,
        isCameraOff: false,
        isVideoHidden: false,
        isFrontCamera: true,
        error: null,
        remoteParticipant: null,
    });

    const room = useRef(null);
    const [localVideoTrack, setLocalVideoTrack] = useState(null);
    const [localAudioTrack, setLocalAudioTrack] = useState(null);
    const [remoteVideoTrack, setRemoteVideoTrack] = useState(null);
    const muteTimerRef = useRef(null);
    const THREE_MINUTES = 1 * 60 * 1000; // 3 minutes in milliseconds

    const requestPermissions = async () => {
        try {
            const permissions = [
                PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                PermissionsAndroid.PERMISSIONS.CAMERA
            ];

            const granted = await PermissionsAndroid.requestMultiple(permissions);
            return granted["android.permission.CAMERA"] === PermissionsAndroid.RESULTS.GRANTED &&
                granted["android.permission.RECORD_AUDIO"] === PermissionsAndroid.RESULTS.GRANTED;
        } catch (err) {
            console.warn(err);
            return false;
        }
    };

    const initLiveKit = useCallback(async () => {
        try {
            const hasPermissions = await requestPermissions();
            if (!hasPermissions) {
                throw new Error('Permissions required');
            }

            // Get token from backend
            const tokenResponse = await controller.sessions.generateToken({
                roomName: broadCastID,
                participantName: 'Broadcaster',
            });

            if (!tokenResponse.success || !tokenResponse.data?.token) {
                throw new Error('Failed to get LiveKit token');
            }
            
            const token = tokenResponse.data.token;
            
            // Create room instance
            room.current = new Room({
                adaptiveStream: true,
                dynacast: true,
            });
            
            // Set up event listeners
            room.current.on(RoomEvent.Connected, () => {
                setCallState(prev => ({ ...prev, isConnected: true }));
            });
            
            room.current.on(RoomEvent.Disconnected, () => {
                setCallState(prev => ({ ...prev, isConnected: false, remoteParticipant: null }));
            });
            
            room.current.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
                if (track.kind === 'video') {
                    setRemoteVideoTrack(track);
                    setCallState(prev => ({ ...prev, remoteParticipant: participant }));
                }
            });
            
            room.current.on(RoomEvent.TrackUnsubscribed, (track) => {
                if (track.kind === 'video') {
                    setRemoteVideoTrack(null);
                }
            });
            
            room.current.on(RoomEvent.Error, (error) => {
                setCallState(prev => ({ ...prev, error: `Error: ${error}` }));
            });
            
            // Connect to room
            await room.current.connect(LIVEKIT_CONFIG.serverUrl, token);
            
            // Enable camera and microphone
            const videoTrack = await room.current.localParticipant.enableCamera();
            if (videoTrack) {
                setLocalVideoTrack(videoTrack);
            }
            const audioTrack = await room.current.localParticipant.enableMicrophone();
            if (audioTrack) {
                setLocalAudioTrack(audioTrack);
            }

        } catch (error) {
            setCallState(prev => ({ ...prev, error: error.message }));
            showToast('Failed to initialize broadcast');
        }
    }, [broadCastID]);

    const handleMuteTimer = useCallback((isMuted, isCameraOff) => {
        if (muteTimerRef.current) {
            clearTimeout(muteTimerRef.current);
            muteTimerRef.current = null;
        }

        if (isMuted || isCameraOff) {
            muteTimerRef.current = setTimeout(() => {
                mutedMoreThan3Minutes?.();
            }, THREE_MINUTES);
        }
    }, [mutedMoreThan3Minutes]);

    const toggleMute = useCallback(async () => {
        try {
            if (localAudioTrack) {
                await localAudioTrack.setEnabled(callState.isMuted);
            const newMutedState = !callState.isMuted;
            setCallState(prev => ({ ...prev, isMuted: newMutedState }));
            handleMuteTimer(newMutedState, callState.isCameraOff);
            showToast(newMutedState ? 'Muted' : 'Unmuted');
            }
        } catch (error) {
            showToast('Failed to toggle mute');
        }
    }, [localAudioTrack, callState.isMuted, callState.isCameraOff, handleMuteTimer]);

    const toggleCamera = useCallback(async () => {
        try {
            if (localVideoTrack) {
                await localVideoTrack.setEnabled(callState.isCameraOff);
        const newCameraOffState = !callState.isCameraOff;
        setCallState(prev => ({ ...prev, isCameraOff: newCameraOffState }));
        handleMuteTimer(callState.isMuted, newCameraOffState);
        showToast(newCameraOffState ? 'Camera Off' : 'Camera On');
            }
        } catch (error) {
            showToast('Failed to toggle camera');
        }
    }, [localVideoTrack, callState.isCameraOff, callState.isMuted, handleMuteTimer]);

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

    useEffect(() => {
        initLiveKit();
        return () => {
            if (muteTimerRef.current) {
                clearTimeout(muteTimerRef.current);
            }
            if (room.current) {
                // Stop all tracks
                if (localVideoTrack) {
                    localVideoTrack.stop();
                    localVideoTrack.detach();
                }
                if (localAudioTrack) {
                    localAudioTrack.stop();
                    localAudioTrack.detach();
                }
                if (remoteVideoTrack) {
                    remoteVideoTrack.detach();
                }
                // Disconnect from room
                room.current.disconnect();
                room.current = null;
            }
        };
    }, []);

    return <View style={styles.container}>
        {callState.error ? (
            <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{callState.error}</Text>
                <TouchableOpacity
                    style={styles.retryButton}
                    onPress={() => {
                        setCallState(prev => ({ ...prev, error: null }));
                        initLiveKit();
                    }}
                >
                    <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
            </View>
        ) : (
            <>
                <View style={styles.videoContainer}>
                    <View style={[
                        styles.localContainer,
                        !callState.remoteUid && styles.fullScreenContainer,
                        callState.remoteUid && styles.halfScreenContainer
                    ]}>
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
                    </View>

                    {remoteVideoTrack && (
                        <View style={styles.halfScreenContainer}>
                            <Text style={styles.nameLabel}>Co-Host</Text>
                            <VideoView
                                style={styles.videoView}
                                track={remoteVideoTrack}
                                mirror={false}
                            />
                        </View>
                    )}
                </View>
            </>
        )}

        <View style={styles.controlsContainer}>
            <TouchableOpacity
                style={[styles.controlButton]}
                onPress={requestEndBroadCast}
            >
                <CrossIcon2 w={50} h={50} c='#fff' />
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.controlButton, callState.isMuted && styles.controlButtonActive]}
                onPress={toggleMute}
            >
                <MicIcon2 w={30} h={30} c='#fff' />
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.controlButton, callState.isCameraOff && styles.controlButtonActive]}
                onPress={toggleCamera}
            >
                <CameraIcon2 w={30} h={30} c='#fff' />
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.controlButton}
                onPress={switchCamera}
            >
                <SwitchCameraIcon w={30} h={30} c='#fff' />
            </TouchableOpacity>
            <TouchableOpacity
                style={styles.controlButton}
                onPress={onWaitlistUserPress}
            >
                <VMSmallIcon w={50} h={50} c='#fff' />
            </TouchableOpacity>
        </View>
    </View>
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000'
    },
    videoContainer: {
        flex: 1,
        backgroundColor: '#222',
        height: '100%'
    },
    localContainer: {
        flex: 1,
        backgroundColor: '#222',
        position: 'relative',
        height: '100%',
        overflow: 'hidden'
    },
    remoteContainer: {
        flex: 0.5,
        backgroundColor: '#222',
        position: 'relative',
        height: '100%',
        overflow: 'hidden'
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
    videoView: {
        flex: 1,
        height: '100%',
        width: '100%'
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
    controlsContainer: {
        position: 'absolute',
        top: 28,
        right: 20,
        flexDirection: 'column',
        gap: 20,
        justifyContent: 'center',
    },
    controlButton: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    controlButtonActive: {
        backgroundColor: '#ff4444',
    },
    controlButtonText: {
        color: '#fff',
        fontSize: 14,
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
    fullScreenContainer: {
        flex: 1,
    },
    halfScreenContainer: {
        flex: 0.5,
    },
});