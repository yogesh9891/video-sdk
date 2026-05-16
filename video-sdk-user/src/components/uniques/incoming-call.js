import { View, Text, StyleSheet, Image, SafeAreaView, Pressable, ImageBackground, Alert } from 'react-native'
import { useSelector, useDispatch } from 'react-redux';
import React, { useEffect, useRef, useState } from 'react'
import Sound from 'react-native-sound';
import Animated, {
    withRepeat,
    withSequence,
    useSharedValue,
    withTiming
} from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { updateIsCallRecieving } from '../../store/slices/app';
import { AcceptCallIcon, CallPickIcon, RejectCallIcon } from '../../utils/icons';
import useTTS from '../../hooks/useTTS';
import { calculateHeight, calculateWidth } from '../../constants/Dimensions';
import FONTS from '../../constants/Fonts';
import { _EVENT_EMITTER_EVENTS } from '../../utils/event-emitter';
import RNCallKeep from 'react-native-callkeep';
import { AWS_URL } from '../../utils/constant';
export default function IncomingCall({ socket }) {

    const _state = useSelector(state => state.app);
    const { user } = useSelector(state => state.user);
    const [speak, stopSpeak] = useTTS();
    const [_timer, setTimer] = useState(60);
    const [imageBackground, setImageBackground] = useState(null);
    const dispatch = useDispatch();
    const soundRef = useRef(null);
    const [callPickedState, setcallPickedState] = useState('ringing'); // 'ringing', 'picked_by_me', 'picked_by_other'
    const breatheAnim = useSharedValue(1);
    // Wrap handlers in useCallback to maintain reference stability
    const handleAnswer = React.useCallback(() => {
        try {
            if (soundRef.current) {
                soundRef.current?.stop();
                soundRef.current?.release();
            };
            if (!socket?.connected) {
                console.log('Socket not connected, cannot accept call');
                return;
            }
            socket?.emit('accept_call', {
                roomId: _state?.currentCallData?.sessionId
            });
        } catch (error) {
            console.log('Error accepting call:', error);
        } finally {
            RNCallKeep.endAllCalls();
        }
    }, [dispatch, _state?.currentCallData, socket]);

    const handleDecline = React.useCallback(async () => {
        Alert.alert('Reject This Call', 'Are you sure you want to reject this consultation?', [
            {
                text: 'No, Let me join',
                style: 'cancel'
            },
            {
                text: 'Reject Now', onPress: () => {
                    socket?.emit('cancel_call', {
                        roomId: _state?.currentCallData?.sessionId
                    });

                    if (soundRef.current) {
                        soundRef.current?.stop();
                        soundRef.current?.release();
                    };

                    dispatch(updateIsCallRecieving({
                        isCallRecieving: false,
                        currentCallData: null
                    }));
                }
            }])
    }, [dispatch, _state?.currentCallData]);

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
                setImageBackground('https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/Vedic_Meet/banner/chat_background.png')
            } else {
                setcallPickedState('picked_by_other');
            }
        });

    }, [socket, user?._id]);

    useEffect(() => {
        if (!_state?.isCallRecieving) return;
        // Reset imageBackground to null for new calls
        setImageBackground(null);
        speak(`Aapko ek ${_state?.currentCallData?.callMode} call receive hui hai, ${_state?.currentCallData?.callerName} se jaldi se jaldi accept karein.`);

        // Track 60 seconds in decrementing way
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

        // Start 60 second timeout for auto-decline
        const timer = setTimeout(async () => {
            if (soundRef.current) {
                soundRef.current.stop();
                soundRef.current.release();
            }

            dispatch(updateIsCallRecieving({
                isCallRecieving: false,
                currentCallData: null
            }));

        }, 60000);

        // Setup ringtone
        const sound = new Sound('ringtone.mp3', Sound.MAIN_BUNDLE, error => {
            if (error) {
                console.log('Failed to load the sound', error);
                return;
            }
            soundRef.current = sound;
            sound.setNumberOfLoops(-1);
            sound.play(success => {
                if (!success) {
                    console.log('Sound playback failed');
                }
            });
        });

        return () => {
            stopSpeak();
            clearTimeout(timer);
            setcallPickedState('ringing');
            clearInterval(interval);
            if (soundRef.current) {
                soundRef.current.release();
            }
        };
    }, [_state?.isCallRecieving]);

    useEffect(() => {
        if (socket?.connected && _state?.currentCallData?.autoAccept) {
            try {
                handleAnswer();
            } catch (error) {
                console.log("error in init call", error)
            }
        }
    }, [socket, _state?.currentCallData?.autoAccept])

    if (!_state?.isCallRecieving) return null;

    return (
        <GestureHandlerRootView style={styles.container}>
            <ImageBackground
                key={imageBackground}
                style={styles.overlay}
                source={{
                    uri: imageBackground
                }}
                blurRadius={4}
            >
                {callPickedState !== 'picked_by_me' ? null
                    : <View
                        style={{
                            height: calculateWidth(40),
                            marginTop: calculateHeight(15),
                            marginBottom: calculateHeight(2.5),
                        }}
                    />}
                {callPickedState === 'picked_by_me' ? null :
                    <View style={{ alignItems: 'center' }}>
                        <Image
                            source={{ uri: `${AWS_URL}${_state?.currentCallData?.callerImage}` }}
                            style={styles2.logo}
                        />
                        <Text style={[
                            styles2.appName,
                            (callPickedState === 'picked_by_me') && { color: '#000' }
                        ]}>Vedic Meet Consultant</Text>
                        <Text style={[
                            styles2.name,
                            (callPickedState === 'picked_by_me') ? { color: '#000' } : { color: '#fff' }
                        ]}>{_state?.currentCallData?.callerName || 'Unknown Caller'}</Text>
                        <Text style={[
                            styles2.name,
                            (callPickedState === 'picked_by_me') ? { color: '#000' } : { color: '#fff' }
                        ]}>{_state?.currentCallData?.callMode ? _state.currentCallData.callMode.charAt(0).toUpperCase() + _state.currentCallData.callMode.slice(1) + ' Call' : ''}</Text>
                    </View>
                }

                {callPickedState === 'picked_by_me' && <View style={styles.callJoined}>
                    <View style={styles.connectingBox}>
                        <Text style={{ fontSize: 22, fontWeight: 'bold', color: (callPickedState === 'picked_by_me') ? '#000' : '#4CD964', textAlign: 'center', marginBottom: 6 }}>
                            Call Connecting
                        </Text>
                        <Text style={{ fontSize: 16, color: (callPickedState === 'picked_by_me') ? '#000' : '#fff', textAlign: 'center', opacity: 0.8, marginTop: 10 }}>
                            Waiting for consultant to join in {_timer} seconds.
                        </Text>
                    </View>
                </View>}

                {callPickedState === 'picked_by_other' && (
                    <View style={[{ marginTop: 10 }]}>
                        <Text style={styles.statusText}>Consultant has joined, waiting for you to join...</Text>
                    </View>
                )}
                {(callPickedState === 'ringing' || callPickedState === 'picked_by_other') && !_state?.currentCallData?.autoAccept && (
                    <View style={styles2.textContainer}>
                        <Pressable
                            onPress={handleDecline}
                        >
                            <RejectCallIcon w={80} style={{ transform: [{ rotate: '135deg' }] }} />
                            <Text style={{ fontSize: 14, color: 'white', textAlign: 'center', marginTop: 10 }}>Reject</Text>
                        </Pressable>
                        <Pressable
                            onPress={handleAnswer} >
                            <AcceptCallIcon w={80} />
                            <Text style={{ fontSize: 14, color: 'white', textAlign: 'center', marginTop: 10 }}>Accept</Text>
                        </Pressable>

                    </View>
                )}
            </ImageBackground>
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
        zIndex: 999999
    },
    overlay: {
        flex: 1,
        backgroundColor: 'black',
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
    callJoined: {
        marginTop: calculateHeight(10),
    },
    connectingBox: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: 15,
        padding: 25,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
        borderWidth: 1,
        borderColor: 'rgba(0, 0, 0, 0.1)',
        minWidth: 280,
        marginHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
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
        marginTop: calculateHeight(8),
        borderRadius: calculateWidth(40),
        resizeMode: 'contain',
        alignSelf: 'center',
    },
    appName: { fontFamily: FONTS.FONT_REGULAR, fontSize: 17, color: '#D8D8D8', marginTop: calculateHeight(2) },
    name: { fontFamily: FONTS.FONT_REGULAR, fontSize: 34, marginTop: 20, },
    textContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: calculateHeight(30),
    },
});