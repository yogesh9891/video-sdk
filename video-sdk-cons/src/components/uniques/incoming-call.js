import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Image, BackHandler, Pressable, NativeModules, Platform } from 'react-native'
import { useSelector, useDispatch } from 'react-redux';
import React, { useEffect, useRef, useState } from 'react'
import Sound from 'react-native-sound';
import { io } from 'socket.io-client';
import Animated, {
    useAnimatedStyle,
    useAnimatedGestureHandler,
    withSpring,
    withRepeat,
    withSequence,
    runOnJS,
    useSharedValue,
    withTiming,
    Easing
} from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { updateIsCallRecieving } from '../../store/slices/app';
import { AcceptCallIcon, CallPickIcon, RejectCallIcon } from '../../utils/icons';
import useTTS from '../../hooks/useTTS';
import { calculateHeight, calculateWidth } from '../../constants/Dimensions';
import FONTS from '../../constants/Fonts';
import { APP_SOCKET_URI, STORAGE_KEYS } from '../../utils/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNCallKeep from 'react-native-callkeep';
import { navigate } from '../../screens/_index';
import { _appScreens } from '../../screens/_names';

const SCREEN_HEIGHT = Dimensions.get('window').height;
const ANSWER_THRESHOLD = -150;
const DECLINE_THRESHOLD = 150;

const endCallForiOSVOIP = () => {
    try {
        if (Platform.OS === 'ios') {
            RNCallKeep.endAllCalls();
        }
    } catch (error) {
        console.log("error in ending call", error)
    }
}

export default function IncomingCall({ socket, reconnectSocket }) {
    const _state = useSelector(state => state.app);
    const [_timer, setTimer] = useState(60);
    const { user } = useSelector(state => state.user);
    const [speak, stopSpeak, isSpeaking] = useTTS();

    const dispatch = useDispatch();
    const [callPickedState, setcallPickedState] = useState('ringing'); // 'ringing', 'picked_by_me', 'picked_by_other'

    const translateY = useSharedValue(0);
    const breatheAnim = useSharedValue(1);
    const buttonColor = useSharedValue('#4CD964');

    // Wrap handlers in useCallback to maintain reference stability
    const handleAnswer = React.useCallback(async () => {
        try {
            let _socketReconnected = socket;
            if (!socket?.connected) {
                _socketReconnected = await reconnectSocket();
            }

            stopSpeak();

            // Notify server call was answered
            if (Platform.OS === 'ios' && _state?.currentCallData?.sessionId) {
                NativeModules.CallActionHandler?.notifyServerCallAnswered(_state.currentCallData.sessionId);
            }

            if (_state?.currentCallData?.onJoinNavigate) {
                dispatch(updateIsCallRecieving({
                    isCallRecieving: false,
                    currentCallData: null,
                    isCallOnGoing: {
                        waitlistId: _state?.currentCallData?.sessionId,
                        roomId: _state?.currentCallData?.roomId,
                        channel: _state?.currentCallData?.channel,
                        callStatus: 'progress',
                        permissions: {
                            canShareFiles: true,
                            canUserPost: true,
                            canShareAudio: true,
                            canShareVideo: true,
                            canAccessGallery: true,
                            canAccessEndCall: true
                        }
                    }
                }));

                navigate('app', {
                    screen: _appScreens.session,
                    params: {
                        waitlistId: _state?.currentCallData?.sessionId,
                        roomId: _state?.currentCallData?.roomId,
                        channel: _state?.currentCallData?.channel,
                        callStatus: 'progress',
                        permissions: {
                            canShareFiles: true,
                            canUserPost: true,
                            canShareAudio: true,
                            canShareVideo: true,
                            canAccessGallery: true,
                            canAccessEndCall: true,
                            isVideoHardDisabled: false
                        }
                    }
                });

                _socketReconnected?.emit('accept_call', {
                    roomId: _state?.currentCallData?.sessionId,
                    type: "session_connect_again"
                });
            } else {
                _socketReconnected?.emit('accept_call', {
                    roomId: _state?.currentCallData?.sessionId
                });
            }
        } catch (error) { }
    }, [dispatch, _state?.currentCallData, socket]);

    const handleDecline = React.useCallback(async () => {
        try {
            // Notify server call was rejected
            if (Platform.OS === 'ios' && _state?.currentCallData?.sessionId) {
                NativeModules.CallActionHandler?.notifyServerCallRejected(_state.currentCallData.sessionId);
            }

            if (socket) {
                socket.emit('cancel_call', {
                    roomId: _state?.currentCallData?.sessionId,
                    ...(_state?.currentCallData?.onJoinNavigate ? { isCallSessionType: true } : {}),
                });
            }
            dispatch(updateIsCallRecieving({
                isCallRecieving: false,
                currentCallData: null,
                isCallOnGoing: null
            }));
            endCallForiOSVOIP()
        } catch (error) {
            console.log("error in ending call", error)
        }

    }, [dispatch, _state?.currentCallData, socket]);

    // Breathing animation
    useEffect(() => {
        breatheAnim.value = withRepeat(
            withSequence(
                withTiming(1.1, { duration: 1000 }),
                withTiming(1, { duration: 1000 })
            ),
            -1,
            true
        );

        socket?.on('call_partially_accepted', ({ acceptedBy, roomId }) => {
            if (acceptedBy === user?._id) {
                setcallPickedState('picked_by_me');
            } else {
                setcallPickedState('picked_by_other');
            }
        });

    }, [socket, user?._id, _state?.currentCallData?.sessionId]);

    useEffect(() => {
        if (!_state?.isCallRecieving) return;

        const _message = `Aapko ek ${_state?.currentCallData?.callMode} call receive hui hai, ${_state?.currentCallData?.callerName} se jaldi se jaldi accept karein.`;
        speak({ message: _message, repeat: true, intervalGap: 3 });


        setTimer(60);
        const interval = setInterval(() => {
            setTimer(prev => {
                if (prev <= 1) {
                    clearInterval(interval);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        // Start 60 second timer
        const timer = setTimeout(async () => {
            stopSpeak();
            dispatch(updateIsCallRecieving({
                isCallRecieving: false,
                currentCallData: null,
                isCallOnGoing: null
            }));
        }, 60000);

        return () => {
            clearTimeout(timer);
            stopSpeak();
            setcallPickedState('ringing');
        };
    }, [_state?.isCallRecieving, _state?.currentCallData?.sessionId]);

    useEffect(() => {
        const initCall = async () => {
            if (socket?.connected && _state?.currentCallData?.autoAccept) {
                try {
                    handleAnswer();
                } catch (error) { }
            }
        }
        initCall()
    }, [socket, _state?.isCallRecieving, _state?.currentCallData?.autoAccept, _state?.currentCallData?.sessionId])

    if (!_state?.isCallRecieving) return null;
    return (
        <GestureHandlerRootView style={styles.container}>
            <View key={_state?.currentCallData?.sessionId} style={styles.overlay}>


                {isSpeaking && <View style={{ position: 'absolute', top: 70, right: 40, backgroundColor: '#fff', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 4, zIndex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <TouchableOpacity onPress={() => {
                        stopSpeak();
                    }}>
                        <Text allowFontScaling={false} style={{ fontSize: 16, fontWeight: 'bold', color: '#000' }}>Mute</Text>
                    </TouchableOpacity>
                </View>}

                <Image
                    source={{ uri: _state?.currentCallData?.callerImage }}
                    style={styles2.logo}
                />
                <View style={{ alignItems: 'center' }}>
                    <Text allowFontScaling={false} style={styles2.appName}>Vedic Meet User</Text>
                    <Text allowFontScaling={false} style={styles2.name}>{_state?.currentCallData?.callerName || 'Unknown Caller'}</Text>
                    <Text allowFontScaling={false} style={styles2.name}>{_state?.currentCallData?.userId || ''}</Text>
                    <Text allowFontScaling={false} style={[
                        styles2.name,
                        (callPickedState === 'picked_by_me') ? { color: '#000' } : { color: '#fff' }
                    ]}>{_state?.currentCallData?.callMode ? _state.currentCallData.callMode.charAt(0).toUpperCase() + _state.currentCallData.callMode.slice(1) + ' Call' : ''}</Text>

                </View>

                {(_state?.currentCallData?.autoAccept || callPickedState === 'picked_by_me') && <View style={styles.callJoined}>
                    <Text allowFontScaling={false} style={{ fontSize: 22, fontWeight: 'bold', color: '#4CD964', textAlign: 'center', marginBottom: 6 }}>
                        Call Connecting
                    </Text>
                    <Text allowFontScaling={false} style={{ fontSize: 16, color: '#fff', textAlign: 'center', opacity: 0.8, marginTop: 10 }}>
                        Waiting for user to join in {_timer} seconds.
                    </Text>
                </View>}

                {callPickedState === 'picked_by_other' && (
                    <View style={[{ marginTop: 10 }]}>
                        <Text allowFontScaling={false} style={styles.statusText}>User has joined, waiting for you to join...</Text>
                    </View>
                )}


                {(callPickedState === 'ringing' || callPickedState === 'picked_by_other') && !_state?.currentCallData?.autoAccept && (
                    <View style={styles2.textContainer}>
                        <Pressable
                            onPress={handleAnswer} >
                            <AcceptCallIcon w={90} />
                        </Pressable>
                        <Pressable
                            onPress={handleDecline}
                        >
                            <RejectCallIcon w={90} style={{ transform: [{ rotate: '135deg' }] }} />
                        </Pressable>
                    </View>
                )}

            </View>
        </GestureHandlerRootView>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 999999,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        minHeight: '100%', // Ensure overlay covers full height
    },
    callerInfo: {
        alignItems: 'center',
        marginTop: 30,
        padding: 20,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 15,
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 3,
    },
    caller: {
        fontSize: 22,
        color: 'white',
        opacity: 0.9,
        marginTop: 12,
        fontWeight: '600',
    },
    actionContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
        paddingVertical: 80,
        width: '100%',
    },
    actionButton: {
        height: 80,
        width: 80,
        borderRadius: 40,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#4CD964', // Default color
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.5,
        shadowRadius: 8,
        elevation: 10,
        borderWidth: 2,
        borderColor: 'rgba(255, 255, 255, 0.5)',
    },
    instructionText: {
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        position: 'absolute',
        width: '100%',
        color: '#FFFFFF',
        letterSpacing: 1.5,
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 3,
    },
    topText: {
        top: 80,
    },
    bottomText: {
        bottom: 80,
    },
    callerImage: {
        marginTop: 15,
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 3,
        borderColor: 'white',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 4.65,
        elevation: 8,
    },
    statusContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 25,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        width: '80%',
        marginBottom: 50,
    },
    statusTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 15,
    },
    statusText: {
        fontSize: 18,
        color: 'white',
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 24,
    },
    joinButton: {
        backgroundColor: '#4CD964',
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 25,
        marginTop: 10,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.3,
        shadowRadius: 3,
        elevation: 5,
    },
    joinButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    cancelButton: {
        backgroundColor: '#FF3B30',
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 25,
        marginTop: 10,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.3,
        shadowRadius: 3,
        elevation: 5,
    },
    cancelButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    pulseContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: -1,
    },
    pulse: {
        width: 150,
        height: 150,
        borderRadius: 75,
        backgroundColor: 'rgba(76, 217, 100, 0.2)',
    },
});

const styles2 = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    logo: {
        width: calculateWidth(40),
        height: calculateWidth(40),
        marginTop: calculateHeight(15),
        marginBottom: calculateHeight(2.5),
        borderRadius: calculateWidth(40),
        resizeMode: 'contain',
        alignSelf: 'center',
    },
    appName: { fontFamily: FONTS.FONT_REGULAR, fontSize: 17, color: '#D8D8D8' },
    name: { fontFamily: FONTS.FONT_REGULAR, fontSize: 28, marginTop: 20, color: '#fff' },
    textContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: calculateHeight(10),
    },
});