import { View, Text, TouchableOpacity, Modal, StyleSheet, PermissionsAndroid, ToastAndroid } from 'react-native'
import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useSelector } from 'react-redux'
import { createAgoraRtcEngine, ChannelProfileType, ClientRoleType, RtcSurfaceView } from 'react-native-agora'
import { AGORA_CREDS } from '../../../utils/constant'

export function LiveBroadcastCMP({ broadcastId }) {
    const [callState, setCallState] = useState({
        isJoined: false,
        engineReady: false,
        isMuted: false,
        isCameraOff: false,
        isVideoHidden: false,
        isFrontCamera: true,
        error: null,
        isCoHost: false,
        remoteUsers: [],
        remoteUid: null
    });

    const agora = useRef({ engine: null }).current;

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

    const joinAsAudience = useCallback(async () => {
        try {
            const hasPermissions = await requestPermissions();
            if (!hasPermissions) {
                throw new Error('Permissions required');
            }

            agora.engine = createAgoraRtcEngine();
            await agora.engine.initialize({
                appId: AGORA_CREDS.app_id,
                channelProfile: ChannelProfileType.ChannelProfileLiveBroadcasting,
            });

            // Match host's video configuration
            await agora.engine.enableVideo();
            await agora.engine.setVideoEncoderConfiguration({
                dimensions: { width: 640, height: 360 },
                frameRate: 15,
                orientationMode: 0,
            });

            agora.engine.registerEventHandler({
                onJoinChannelSuccess: () => {
                    console.log('Joined channel as audience');
                    setCallState(prev => ({ ...prev, isJoined: true, engineReady: true }));
                },
                onError: (err) => {
                    console.log('Error:', err);
                    setCallState(prev => ({ ...prev, error: `Error: ${err}` }));
                },
                onUserJoined: (connection, uid) => {
                    // console.log('User joined with UID:', uid);
                    setCallState(prev => ({
                        ...prev,
                        remoteUsers: [...prev.remoteUsers, uid],
                        remoteUid: uid
                    }));
                },
                onUserOffline: (connection, uid) => {
                    // console.log('User left:', uid);
                    setCallState(prev => ({
                        ...prev,
                        remoteUsers: prev.remoteUsers.filter(id => id !== uid),
                        remoteUid: prev.remoteUsers[0] || null
                    }));
                },
                onRemoteVideoStateChanged: (connection, uid, state, reason) => {
                    // console.log('Remote video state:', { uid, state, reason });
                },
            });

            // Join channel with uid as 0 to let Agora assign one
            await agora.engine.joinChannel("", broadcastId, 0, {
                clientRoleType: ClientRoleType.ClientRoleAudience,
            });

        } catch (error) {
            console.error('Join error:', error);
            setCallState(prev => ({ ...prev, error: error.message }));
            ToastAndroid.show('Failed to join as audience', ToastAndroid.SHORT);
        }
    }, []);

    const toggleCoHost = useCallback(async () => {
        try {
            const newRole = callState.isCoHost
                ? ClientRoleType.ClientRoleAudience
                : ClientRoleType.ClientRoleBroadcaster;

            await agora.engine?.setClientRole(newRole);

            if (!callState.isCoHost) {
                await agora.engine.enableVideo();
                await agora.engine.enableLocalVideo(true);
                await agora.engine.startPreview();
            }

            setCallState(prev => ({ ...prev, isCoHost: !prev.isCoHost }));
            ToastAndroid.show(
                `Switched to ${callState.isCoHost ? 'audience' : 'co-host'}`,
                ToastAndroid.SHORT
            );
        } catch (error) {
            ToastAndroid.show('Failed to switch role', ToastAndroid.SHORT);
        }
    }, [callState.isCoHost]);

    useEffect(() => {
        joinAsAudience();
        return () => {
            if (agora.engine) {
                agora.engine.stopPreview();
                agora.engine.leaveChannel();
                agora.engine.release();
            }
        };
    }, [broadcastId]);

    const renderVideos = () => {
        if (!callState.isJoined) {
            return (
                <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>Joining...</Text>
                </View>
            );
        }

        if (callState.isCoHost) {
            return (
                <View style={styles.gridContainer}>
                    <View style={styles.videoWrapper}>
                        <RtcSurfaceView
                            style={styles.videoView}
                            canvas={{
                                uid: 0,
                                renderMode: 1,
                                mirrorMode: 1,
                            }}
                            zOrderMediaOverlay={true}
                        />
                    </View>

                    {callState.remoteUsers.map(uid => (
                        <View key={uid} style={styles.videoWrapper}>
                            <RtcSurfaceView
                                style={styles.videoView}
                                canvas={{
                                    uid: uid,
                                    renderMode: 1,
                                    mirrorMode: 1,
                                }}
                                zOrderMediaOverlay={true}
                            />
                        </View>
                    ))}
                </View>
            );
        } else {
            return callState.remoteUid ? (
                <RtcSurfaceView
                    style={styles.videoView}
                    canvas={{
                        uid: callState.remoteUid,
                        renderMode: 1,
                        mirrorMode: 1,
                    }}
                    zOrderMediaOverlay={true}
                />
            ) : (
                <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>Waiting for host...</Text>
                </View>
            );
        }
    };

    return <View style={styles.container}>
        {callState.error ? (
            <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{callState.error}</Text>
                <TouchableOpacity
                    style={styles.retryButton}
                    onPress={joinAsAudience}
                >
                    <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
            </View>
        ) : (
            <>
                <View style={styles.videoContainer}>
                    {renderVideos()}
                </View>

                {/* <View style={styles.controlsContainer}>
                    <TouchableOpacity
                        style={[styles.controlButton, callState.isCoHost && styles.controlButtonActive]}
                        onPress={toggleCoHost}
                    >
                        <Text style={styles.controlButtonText}>
                            {callState.isCoHost ? 'Switch to Audience' : 'Become Co-host'}
                        </Text>
                    </TouchableOpacity>

                    {callState.isCoHost && (
                        <>
                        </>
                    )}
                </View> */}
            </>
        )}
    </View>
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    videoContainer: {
        flex: 1,
        backgroundColor: '#222',
    },
    videoView: {
        flex: 1,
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
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 20,
        backgroundColor: '#222',
    },
    controlButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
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
    debugText: {
        color: '#666',
        fontSize: 12,
        marginTop: 10,
    },
    gridContainer: {
        flex: 1,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
    },
    videoWrapper: {
        width: '50%',
        height: '50%',
        padding: 1,
    },
});