import { View, Text, BackHandler, Alert, StyleSheet, Image, TouchableOpacity, Dimensions, Platform } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux';
import { updateIsCallRecieving } from '../../store/slices/app';
import { updateSessionsStatus } from '../../store/slices/user';
import { navigate, navigationRef, reset } from '../../screens/_index';
import { _appScreens } from '../../screens/_names';
import { Timer } from '../styled';
import { CloseIcon, RightArrowIcon } from '../../utils/icons';
import appEventEmitter, { _EVENT_EMITTER_EVENTS } from '../../utils/event-emitter';
import { CommonActions } from '@react-navigation/native';
import { PanGestureHandler, State, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    useAnimatedGestureHandler,
    runOnJS,
    withSpring,
    withTiming,
    Easing
} from 'react-native-reanimated';
import RNCallKeep from 'react-native-callkeep';
import { useLocalStorage } from '../../hooks/useStateStorage';
import RNRestart from 'react-native-restart';
import { resetFirebaseInitialization } from '../../utils/firebase';

export default function Notification({ socket }) {
    const dispatch = useDispatch();
    const [currentScreen, setCurrentScreen] = useState(null);
    const [hideNotification, setHideNotification] = useState(false);
    const [progressingEntry, setProgressingEntry] = useState(null);
    const { isCallOnGoing, currentCallData } = useSelector(state => state.app);
    const isAlearShown = useRef(false);
    const [lastSessionTakenAt, setLastSessionTakenAt] = useLocalStorage();
    // Animation values for draggable functionality
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const isDragging = useSharedValue(false);
    const lastY = useSharedValue(0);
    const yHistory = useSharedValue([0, 0, 0]); // Moving average for Y smoothing
    const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
    const notificationWidth = screenWidth - 40; // accounting for padding
    const notificationHeight = 120; // approximate height of notification

    // Gesture handler for dragging - optimized for Android
    const gestureHandler = useAnimatedGestureHandler({
        onStart: (_, context) => {
            context.startX = translateX.value;
            context.startY = translateY.value;
            lastY.value = translateY.value;
            yHistory.value = [translateY.value, translateY.value, translateY.value];
            isDragging.value = true;
        },
        onActive: (event, context) => {
            // Calculate new positions
            const newX = context.startX + event.translationX;
            const newY = context.startY + event.translationY;

            // Apply moving average smoothing to Y movement
            yHistory.value = [yHistory.value[1], yHistory.value[2], newY];
            const smoothedY = (yHistory.value[0] + yHistory.value[1] + yHistory.value[2]) / 3;

            // Only update if movement is significant enough
            const yDiff = Math.abs(smoothedY - lastY.value);
            if (yDiff > 0.5) {
                translateY.value = smoothedY;
                lastY.value = smoothedY;
            }

            // X movement is always smooth
            translateX.value = newX;
        },
        onEnd: (event) => {
            isDragging.value = false;

            // Constrain to screen bounds with optimized spring animation
            const maxX = screenWidth - notificationWidth - 20;
            const maxY = screenHeight - notificationHeight - 100; // Keep some space from bottom

            const targetX = Math.max(0, Math.min(translateX.value, maxX));
            const targetY = Math.max(44, Math.min(translateY.value, maxY)); // Keep minimum top padding

            // Use different animation configs for Android vs iOS
            const springConfig = Platform.OS === 'android'
                ? { damping: 25, stiffness: 300, mass: 0.6 }
                : { damping: 15, stiffness: 150 };

            translateX.value = withSpring(targetX, springConfig);
            translateY.value = withSpring(targetY, springConfig);
        },
    });

    // Animated style for the notification container - optimized for Android
    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [
                { translateX: translateX.value },
                { translateY: translateY.value },
            ],
        };
    }, []);

    const navigateToSession = async (waitlistId, roomId, mode, accessbilities = [], strictFromHome = false) => {
        if (strictFromHome) {
            reset('app', { screen: _appScreens.home });
            await new Promise(resolve => setTimeout(resolve, 700));
        }
        dispatch(updateIsCallRecieving({
            isCallRecieving: false,
            currentCallData: null,
            isCallOnGoing: {
                waitlistId: waitlistId,
                roomId: roomId,
                channel: mode,
                callStatus: 'progress',
                permissions: {
                    canShareFiles: true,
                    canUserPost: accessbilities?.includes('chat') ? true : false,
                    canShareAudio: accessbilities?.includes('audio') ? true : false,
                    canShareVideo: accessbilities?.includes('video') ? true : false,
                    canAccessGallery: true,
                    canAccessEndCall: true
                }
            }
        }));
        navigate('app', {
            screen: _appScreens.session,
            params: {
                waitlistId: waitlistId,
                roomId: roomId,
                channel: mode,
                callStatus: 'progress',
                permissions: {
                    canShareFiles: true,
                    canUserPost: accessbilities?.includes('chat') ? true : false,
                    canShareAudio: accessbilities?.includes('audio') ? true : false,
                    canShareVideo: accessbilities?.includes('video') ? true : false,
                    canAccessGallery: true,
                    canAccessEndCall: true
                }
            }
        })
    }

    useEffect(() => {
        if (socket) {
            socket.emit('user_waitlist_status', ({ entry, progressingEntry }) => {
                setProgressingEntry(progressingEntry);
            });

            socket.on('notification', (_data) => {
                console.log('Notification received:', _data);
            });

            socket.on('call_missed', (_data) => {
                dispatch(updateIsCallRecieving({
                    isCallRecieving: false,
                    currentCallData: null,
                    isCallOnGoing: null
                }));
                dispatch(updateSessionsStatus({
                    "canGoOffline": false,
                    "isChatLive": false,
                    "isGoLive": false,
                    "isVideoLive": false,
                    "isVoiceLive": false
                }));
                if (!isAlearShown.current) {
                    Alert.alert('Call missed', 'User missed the call.');
                    isAlearShown.current = true;
                }
            });

            socket.on('app_action', ({ action, data }) => {
                if (action === 'call_missed') {
                    dispatch(updateSessionsStatus({
                        "canGoOffline": false,
                        "isChatLive": false,
                        "isGoLive": false,
                        "isVideoLive": false,
                        "isVoiceLive": false
                    }));
                }
            });

            socket.on('join_call_room', ({ waitlistId, roomId, channel, accessbilities }) => {
                RNCallKeep.endAllCalls();
                navigateToSession(waitlistId, roomId, channel, accessbilities, true);
            });

            socket.on('leave_call_room', ({ waitlistId, roomId }) => {
                try {
                    appEventEmitter.emit(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, {
                        type: 'stop',
                        value: true
                    });

                    if (navigationRef.isReady()) {
                        setLastSessionTakenAt('last_session_taken_at', {
                            at: Date.now(),
                            navigate: {
                                screen: _appScreens.session,
                                params: {
                                    roomId: roomId,
                                    waitlistId: waitlistId,
                                    channel: 'chat',
                                    callStatus: 'completed',
                                    permissions: {
                                        canShareFiles: true,
                                        canUserPost: true,
                                        canShareAudio: false,
                                        canShareVideo: false,
                                        canAccessGallery: true,
                                        canAccessEndCall: false
                                    }
                                }
                            }
                        });
                        resetFirebaseInitialization();
                        RNRestart.restart();
                        // reset('app', { screen: _appScreens.home });
                    };
                    dispatch(updateIsCallRecieving({
                        isCallRecieving: false,
                        currentCallData: null,
                        isCallOnGoing: null
                    }));
                } catch (error) {
                    RNRestart.restart();
                } finally {
                    RNRestart.restart();
                }
            });

            socket.on('call_canceled', (_data) => {
                dispatch(updateIsCallRecieving({
                    isCallRecieving: false,
                    currentCallData: null,
                    isCallOnGoing: null
                }));
                console.log("call_canceled", _data)
                if (!isAlearShown.current) {
                    Alert.alert('Call canceled', `${_data.cancelledBy === 'consultant' ? "You" : 'User'} canceled the call.`);
                    isAlearShown.current = true;
                }
            });
        }
        return () => {
            if (socket) {
                socket.off('user_waitlist_status');
                socket.off('notification');
                socket.off('call_missed');
                socket.off('join_call_room');
                socket.off('app_action');
                socket.off('leave_call_room');
                socket.off('call_canceled');
            }
        };
    }, [socket, currentScreen]);

    useEffect(() => {
        // Check initial route when component mounts
        if (navigationRef.isReady()) {
            const currentRoute = navigationRef.getCurrentRoute();
            setCurrentScreen(currentRoute?.name)

            // Check if we're on authentication screens
            const isOnAuthScreen = currentRoute && (
                currentRoute.name === 'splash' ||
                currentRoute.name === 'login' ||
                currentRoute.name === 'SignUp_1' ||
                currentRoute.name === 'SignUp_2' ||
                currentRoute.name === 'SignUp_3' ||
                currentRoute.name === 'SignUp_4'
            );

            // Check if we're on session screen
            const isOnSessionScreen = currentRoute && currentRoute.name === _appScreens.session;

            // Check if we're inside the app navigator
            const isInAppNavigator = currentRoute?.name &&
                currentRoute.name !== 'splash' &&
                currentRoute.name !== 'login' &&
                !currentRoute.name.startsWith('SignUp_');

            if (isOnAuthScreen || isOnSessionScreen) {
                setHideNotification(true);
                // Clear any existing progressingEntry when on auth screens
                if (isOnAuthScreen) {
                    setProgressingEntry(null);
                }
            } else {
                setHideNotification(!isInAppNavigator);
            }
        }

        // Add listener for future navigation changes
        const unsubscribe = navigationRef.addListener('state', () => {
            if (navigationRef.isReady()) {
                const route = navigationRef.getCurrentRoute();
                setCurrentScreen(route?.name)

                // Check if we're on authentication screens
                const isOnAuthScreen = route && (
                    route.name === 'splash' ||
                    route.name === 'login' ||
                    route.name === 'SignUp_1' ||
                    route.name === 'SignUp_2' ||
                    route.name === 'SignUp_3' ||
                    route.name === 'SignUp_4'
                );

                // Check if we're on session screen
                const isOnSessionScreen = route && route.name === _appScreens.session;

                // Check if we're inside the app navigator
                const isInAppNavigator = route?.name &&
                    route.name !== 'splash' &&
                    route.name !== 'login' &&
                    !route.name.startsWith('SignUp_');

                if (isOnAuthScreen || isOnSessionScreen) {
                    setHideNotification(true);
                    // Clear any existing progressingEntry when on auth screens
                    if (isOnAuthScreen) {
                        setProgressingEntry(null);
                    }
                } else {
                    setHideNotification(!isInAppNavigator);
                }
            }
        });

        return () => {
            // Clean up listener on unmount
            if (unsubscribe) unsubscribe();
        };
    }, []);

    return <>
        {progressingEntry && !hideNotification && (
            <Animated.View style={[
                styles.progressingEntryContainer,
                animatedStyle
            ]}>
                <GestureHandlerRootView style={styles.gestureHandlerContainer}>
                    <PanGestureHandler
                        onGestureEvent={gestureHandler}
                        activeOffsetX={[-5, 5]}
                        activeOffsetY={[-15, 15]}
                        shouldCancelWhenOutside={false}
                    >
                        <Animated.View style={styles.callCard}>
                            <View style={styles.dragIndicator} />
                            <View style={styles.callHeader}>
                                <View style={styles.callInfo}>
                                    <Text style={styles.callerName}>
                                        {progressingEntry.waitlist?.request_form?.firstName || "User"} is on call
                                    </Text>
                                    <View style={styles.callDetails}>
                                        <View style={styles.callBadge}>
                                            <Text style={styles.callBadgeText}>
                                                {progressingEntry.waitlist?.session_info?.mode?.toUpperCase() || "CALL"}
                                            </Text>
                                        </View>
                                        <Text style={styles.callPrice}>
                                            ₹{progressingEntry.waitlist?.session_info?.price || 0}/min
                                        </Text>
                                        <Timer
                                            onTimerComplete={() => setProgressingEntry(null)}
                                            seconds={progressingEntry.remainingTime}
                                        />
                                    </View>
                                </View>
                            </View>
                            <View style={styles.callActions}>
                                <TouchableOpacity onPress={() => {
                                    const _lastLog = progressingEntry.waitlist.logs[progressingEntry.waitlist.logs.length - 1]?.callStatus;
                                    let _lastMode = progressingEntry.waitlist.session_info.mode;
                                    if (typeof _lastLog === 'string') {
                                        if (_lastLog.includes('chat')) {
                                            _lastMode = 'chat';
                                        } else if (_lastLog.includes('audio')) {
                                            _lastMode = 'audio';
                                        } else if (_lastLog.includes('video')) {
                                            _lastMode = 'video';
                                        }
                                    }
                                    navigateToSession(
                                        progressingEntry.waitlist._id,
                                        progressingEntry.waitlist.threadId,
                                        _lastMode,
                                        (progressingEntry.waitlist?.accessbilities || ['chat']),
                                        false
                                    );
                                }}
                                // style={[styles.acceptButton]}
                                >
                                    <RightArrowIcon c="#000" w={50} />
                                </TouchableOpacity>
                            </View>
                        </Animated.View>
                    </PanGestureHandler>
                </GestureHandlerRootView>
            </Animated.View>
        )}
    </>
}


const styles = StyleSheet.create({
    progressingEntryContainer: {
        position: 'absolute',
        top: 44,
        left: 20,
        right: 20,
        zIndex: 1000,
        backgroundColor: 'transparent',
        // Enable hardware acceleration for Android
        ...(Platform.OS === 'android' && {
            elevation: 0,
            renderToHardwareTextureAndroid: true,
        }),
    },
    gestureHandlerContainer: {
        // This container only covers the notification area
        // and doesn't block other parts of the screen
        pointerEvents: 'box-none',
        // Optimize for Android gesture handling
        ...(Platform.OS === 'android' && {
            elevation: 0,
        }),
    },
    callCard: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
        // iOS shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        // Android shadow - optimized for performance
        elevation: Platform.OS === 'android' ? 6 : 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        // Enable hardware acceleration for Android
        ...(Platform.OS === 'android' && {
            renderToHardwareTextureAndroid: true,
        }),
    },
    dragIndicator: {
        // height: 4,
        // backgroundColor: '#ccc',
        // borderRadius: 2,
        // marginBottom: 12,
        // alignSelf: 'center',
        // width: 40,
    },
    callHeader: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    callerImage: {
        width: 48,
        height: 48,
        borderRadius: 30,
        marginRight: 12,
    },
    callInfo: {
        flex: 1,
    },
    callerName: {
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 6,
        color: '#000'
    },
    callDetails: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    callBadge: {
        backgroundColor: '#e6f7ff',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        marginRight: 8,
    },
    callBadgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#0066cc',
    },
    callPrice: {
        fontSize: 13,
        color: '#666',
        marginRight: 8,
    },
    callTime: {
        fontSize: 13,
        color: '#666',
    },
    callActions: {
        // flex: 1,
        flexDirection: 'row',
        gap: 2,
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    callButton: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
        marginHorizontal: 5,
    },
    declineButton: {
        backgroundColor: '#f0f0f0',
    },
    acceptButton: {
        width: 50,
        height: 50,
        borderRadius: 50,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#4CAF50',
    },
    buttonText: {
        fontWeight: 'bold',
        color: '#fff',
    },
});