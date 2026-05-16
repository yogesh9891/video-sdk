import { useEffect, useState, useRef } from 'react';
import Tts from 'react-native-tts';
import { getSocket } from '../utils/socket-connections';
import { APP_SOCKET_URI } from '../utils/constant';
import BackgroundTimer from 'react-native-background-timer';
import { navigate, navigationRef, reset } from '../screens/_index';
import { _appScreens } from '../screens/_names';
import { Text, TouchableOpacity, View } from 'react-native';
import axiosInstance from '../utils/axios';
import controller from '../utils/controller/_index';
import { CommonActions } from '@react-navigation/native';
import { useDispatch } from 'react-redux';
import { updateUserState } from '../store/slices/user';
import appEventEmitter, { _EVENT_EMITTER_EVENTS } from '../utils/event-emitter';

const WARNING_TIME = 45;      // 2 minutes
const WARNING_INTERVAL = 5000; // 5 seconds
const TIMER_INTERVAL = 10000; // 10 seconds

const useLiveCallOps = (roomId, callStatus) => {
    const dispatch = useDispatch();
    const [remainingTime, setRemainingTime] = useState(null);
    const [timeDone, setTimeDone] = useState(0);
    const [showWarning, setShowWarning] = useState({
        forRecharge: true
    });
    const [metaInfo, setMetaInfo] = useState(null);
    const startTimeRef = useRef(Date.now());
    const socketRef = useRef(null);
    const warningGivenRef = useRef(false);
    const appSocket = getSocket(`${APP_SOCKET_URI}/app`);
    const pingIntervalRef = useRef(null);
    const warningIntervalRef = useRef(null);
    const prevTimeRef = useRef(null);
    const retryTimeoutRef = useRef(null);
    const isStoppedRef = useRef(false);
    const isMountedRef = useRef(true);

    const speakWarning = () => {
        if (!showWarning?.forRecharge || isStoppedRef.current || !isMountedRef.current) return;
        Tts.speak('Recharge your wallet, call will end soon', {
            rate: 0.5,
            pitch: 1.0,
            onStart: () => console.log('TTS warning started'),
            onDone: () => console.log('TTS warning finished'),
            onError: (err) => console.log('TTS error', err)
        });
    };

    const clearWarnings = () => {
        warningGivenRef.current = false;
        if (warningIntervalRef.current) {
            BackgroundTimer.clearInterval(warningIntervalRef.current);
            warningIntervalRef.current = null;
        }
        Tts.stop();
    };

    const actionLiveOps = (type) => {
        if (type === 'sound_stop') {
            isStoppedRef.current = true;
            clearWarnings();
            setShowWarning(_ => ({ ..._, forRecharge: false }));
        }
    };

    const fetchRemainingTime = () => {
        if (callStatus === 'completed' || !isMountedRef.current) return;
        if (appSocket && appSocket.connected) {
            appSocket.emit('room_remaining_time', { roomId }, ({ time, elapsedTime }) => {
                if (!isMountedRef.current) return;
                setRemainingTime(time);
                prevTimeRef.current = time;
                setTimeDone(elapsedTime);
                if (time === -1) {
                    const verifyEndCallWithRetry = () => {
                        let retryCount = 0;
                        const maxRetries = 10;
                        const retryInterval = 2000;

                        const attemptVerification = () => {
                            if (!isMountedRef.current) return;

                            appSocket.emit('verify_end_call', { roomId }, confirmation => {
                                if (!isMountedRef.current) return;
                                if (confirmation == true) {
                                    clearRetryTimeout();
                                    appEventEmitter.emit(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, {
                                        type: 'stop',
                                        value: true
                                    });
                                    setTimeout(() => {
                                        reset({
                                            index: 0,
                                            routes: [
                                                { name: 'app', params: { screen: _appScreens.home } },
                                                {
                                                    name: 'app', params: {
                                                        screen: _appScreens.feedback,
                                                        params: {
                                                            feedback_type: 'consultancy',
                                                            consultantRequestFormId: roomId,
                                                            feedback_data: { waitlistId: roomId }
                                                        }
                                                    }
                                                }
                                            ],
                                        });
                                    }, 300);
                                } else {
                                    retryCount++;
                                    if (retryCount < maxRetries) {
                                        retryTimeoutRef.current = BackgroundTimer.setTimeout(attemptVerification, retryInterval);
                                    } else {
                                        navigate('app', { screen: _appScreens.home })
                                    }
                                }
                            });
                        };

                        const clearRetryTimeout = () => {
                            if (retryTimeoutRef.current) {
                                BackgroundTimer.clearTimeout(retryTimeoutRef.current);
                                retryTimeoutRef.current = null;
                            }
                        };

                        attemptVerification();
                        return clearRetryTimeout;
                    };

                    const clearRetryFn = verifyEndCallWithRetry();
                    clearWarnings();
                    setShowWarning(_ => ({ ..._, forRecharge: false }));
                    isStoppedRef.current = true;
                }

                if (time <= WARNING_TIME && time > 0 && showWarning?.forRecharge && !isStoppedRef.current) {
                    if (!warningGivenRef.current) {
                        speakWarning();
                        warningGivenRef.current = true;
                        warningIntervalRef.current = BackgroundTimer.setInterval(() => {
                            if (isMountedRef.current) {
                                speakWarning();
                            }
                        }, WARNING_INTERVAL);
                    }
                } else if (warningGivenRef.current) {
                    clearWarnings();
                }
            });
        }
    };

    const checkSessionCounts = () => {
        axiosInstance
            .get(`/user/session/waitlist-status?status=progress`)
            .then(({ data: {
                totalConsultationTaken,
                consultancyAccessbilities,
                alreadyTakenConsultancies
            } }) => {
                setMetaInfo({
                    totalSessions: totalConsultationTaken,
                    consultancyAccessbilities: consultancyAccessbilities
                });
                // Update alreadyTakenConsultancies in Redux store
                dispatch(updateUserState({
                    key: 'alreadyTakenConsultancies',
                    value: alreadyTakenConsultancies
                }));
            });
    }

    useEffect(() => {
        isMountedRef.current = true;

        Tts.setDefaultLanguage('en-US');
        Tts.setDefaultRate(0.3);
        Tts.setDefaultPitch(1.0);

        Tts.getInitStatus().then(() => {
            if (isMountedRef.current) {
                console.log('TTS engine is ready');
            }
        }).catch(err => {
            if (isMountedRef.current) {
                console.log('TTS initialization failed', err);
            }
        });

        fetchRemainingTime();
        checkSessionCounts()

        pingIntervalRef.current = BackgroundTimer.setInterval(() => {
            if (isMountedRef.current) {
                fetchRemainingTime();
            }
        }, TIMER_INTERVAL);

        return () => {
            isMountedRef.current = false;
            BackgroundTimer.clearInterval(pingIntervalRef.current);
            if (warningIntervalRef.current) {
                BackgroundTimer.clearInterval(warningIntervalRef.current);
            }
            if (retryTimeoutRef.current) {
                BackgroundTimer.clearTimeout(retryTimeoutRef.current);
            }
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
            Tts.stop();
        };
    }, []);

    return [remainingTime, timeDone, actionLiveOps, showWarning, metaInfo];
};

export default useLiveCallOps;



export const QuickRechargeWarningBox = ({ quickRecharge, stopSoundToRecharge }) => {
    return <TouchableOpacity style={{
        position: 'absolute', top: 68, zIndex: 1, left: 0, right: 0, height: 50,
        backgroundColor: '#c92f38', flexDirection: 'row'
    }}>
        <TouchableOpacity onPress={quickRecharge} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '500', textAlign: 'center' }}>Recharge</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={stopSoundToRecharge} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '500', textAlign: 'center' }}>Discard</Text>
        </TouchableOpacity>
    </TouchableOpacity>
}

export const CallPaymentInfosWarningBox = ({
    sessionDetails,
    currentUser,
    consultantDetails,
    is120SecondsLeft = false,
    quickRechargeHndl,
    discard
}) => {

    if (!is120SecondsLeft) return null;

    const [rechargeWay, setRechargeWay] = useState('extend_request');
    const [isChatExtended, setIsChatExtended] = useState(false);

    const extendHandler = () => {
        controller.sessions.rechargeStatus({
            waitlistId: sessionDetails?._id,
            type: 'extend'
        }).then(({ success, data, message }) => {
            if (success && data === 'recharge_required') {
                setRechargeWay('recharge');
            } else if (success && data === 'successfull_extended') {
                setIsChatExtended(true);
            }
        })
    };

    useEffect(() => {
        if (is120SecondsLeft && consultantDetails && sessionDetails) {
            const _consultantPrice = consultantDetails?.price?.default;
            const _extraMoneyInWallet = currentUser.wallet - sessionDetails.session_info.holdAmount;
            if (_extraMoneyInWallet > _consultantPrice && !isChatExtended) {
                setRechargeWay('extend_request');
            } else {
                setRechargeWay('recharge');
            }
        }
    }, [sessionDetails, currentUser, is120SecondsLeft])

    if (rechargeWay === 'extend_request') {
        return (
            <View style={{
                position: 'absolute',
                top: Platform.OS === 'ios' ? 110 : 58,
                zIndex: 1,
                left: 0,
                right: 0,
                backgroundColor: '#c92f38',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
                paddingHorizontal: 16,
            }}>
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '500', flex: 1 }}>
                    Coins are available in your wallet. Please accept to continue the call at the normal rate
                </Text>
                <View style={{
                    flexDirection: 'row'
                }}>
                    <TouchableOpacity onPress={extendHandler} style={{
                        paddingHorizontal: 18,
                        paddingVertical: 6,
                        borderRadius: 16,
                        backgroundColor: 'rgba(255,255,255,0.15)',
                        marginLeft: 12,
                    }}>
                        <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>Accept</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={discard} style={{
                        paddingHorizontal: 18,
                        paddingVertical: 6,
                        borderRadius: 16,
                        marginLeft: 12,
                    }}>
                        <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>Reject</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    if (rechargeWay === 'recharge') {
        return <View style={{
            position: 'absolute',
            top: Platform.OS === 'ios' ? 110 : 72,
            zIndex: 1,
            left: 8,
            right: 8,
            height: 50,
            backgroundColor: '#c92f38',
            flexDirection: 'row',
            borderRadius: 12,
            shadowColor: '#000',
            shadowOffset: {
                width: 0,
                height: 4,
            },
            shadowOpacity: 2,
            shadowRadius: 6,
            elevation: 12,
        }}>
            <TouchableOpacity onPress={quickRechargeHndl} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '500', textAlign: 'center' }}>Recharge</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={discard} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '500', textAlign: 'center' }}>Discard</Text>
            </TouchableOpacity>
        </View>
    }

    return null;
}


export const InfoBox = ({ type, message }) => {
    if (type === 'session_reconnecting') {
        return <View style={{
            position: 'absolute', top: 62, zIndex: 1, left: 0, right: 0,
            backgroundColor: '#c92f38', flexDirection: 'row', padding: 12
        }}>
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '400', paddingVertical: 12 }}>{message}</Text>
        </View>
    }
    return null;
}

export const SessionActivityInfoBox = ({ type, session_state }) => {
    if (type === 'session_activity' && session_state === 'viewing_tools') {
        return (
            <View style={{
                position: 'absolute',
                top: 62,
                zIndex: 1,
                left: 0,
                right: 0,
                backgroundColor: '#c92f38',
                flexDirection: 'row',
                padding: 8,
                justifyContent: 'center',
                alignItems: 'center'
            }}>
                <Text style={{
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: '300',
                    fontStyle: 'italic',
                    paddingVertical: 4,
                    letterSpacing: 0.5
                }}>
                    Analysing your kundali, please be patient
                </Text>
            </View>
        );
    }
    return null;
}