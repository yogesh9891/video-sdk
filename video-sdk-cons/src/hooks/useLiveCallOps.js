import { useEffect, useState, useRef } from 'react';
import { getSocket } from '../utils/socket-connections';
import { APP_SOCKET_URI } from '../utils/constants';
import BackgroundTimer from 'react-native-background-timer';
import { navigate, reset } from '../screens/_index';
import { _appScreens } from '../screens/_names';
import { updateIsCallRecieving } from '../store/slices/app';
import { useDispatch } from 'react-redux';
import { useLocalStorage } from './useStateStorage';
import RNRestart from 'react-native-restart';
import { resetFirebaseInitialization } from '../utils/firebase';
import appEventEmitter, { _EVENT_EMITTER_EVENTS } from '../utils/event-emitter';

const WARNING_TIME = 30;
const TIMER_INTERVAL = 10000;

const useLiveCallOps = (roomId, callStatus, threadId) => {

    const [lastSessionTakenAt, setLastSessionTakenAt] = useLocalStorage();
    const [remainingTime, setRemainingTime] = useState(null);
    const [updatedPermissions, setUpdatedPermissions] = useState({
        canUserPost: true,
    });
    const [elapsedTime, setElapsedTime] = useState(null);
    const dispatch = useDispatch();
    const socketRef = useRef(null);
    const warningGivenRef = useRef(false);
    const appSocket = getSocket(`${APP_SOCKET_URI}/app`);
    const pingIntervalRef = useRef(null);
    const prevTimeRef = useRef(null);
    const retryTimeoutRef = useRef(null);

    const clearWarnings = () => {
        warningGivenRef.current = false;
    };

    const fetchRemainingTime = () => {
        if (appSocket && appSocket.connected) {
            appSocket.emit('room_remaining_time',
                { roomId, callStatus },
                ({ time, elapsedTime }) => {
                    setRemainingTime(time);
                    setElapsedTime(elapsedTime);
                    prevTimeRef.current = time;

                    if (time === -1) {
                        const verifyEndCallWithRetry = () => {
                            let retryCount = 0;
                            const maxRetries = 10; // Maximum number of retries
                            const retryInterval = 2000; // 2 seconds

                            const attemptVerification = () => {
                                appSocket.emit('verify_end_call', { roomId }, confirmation => {
                                    if (confirmation == true) {
                                        try {
                                            clearRetryTimeout();
                                            dispatch(updateIsCallRecieving({
                                                isCallRecieving: false,
                                                currentCallData: null,
                                                isCallOnGoing: null
                                            }));
                                            setLastSessionTakenAt('last_session_taken_at', {
                                                at: Date.now(),
                                                navigate: {
                                                    screen: _appScreens.session,
                                                    params: {
                                                        roomId: threadId,
                                                        waitlistId: roomId,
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
                                            appEventEmitter.emit(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, {
                                                type: 'stop',
                                                value: true
                                            });
                                            resetFirebaseInitialization();
                                        } catch (error) {
                                            RNRestart.restart();
                                        } finally {
                                            RNRestart.restart();
                                        }
                                    } else {
                                        retryCount++;
                                        if (retryCount < maxRetries) {
                                            retryTimeoutRef.current = BackgroundTimer.setTimeout(attemptVerification, retryInterval);
                                        } else {
                                            console.log('Max retries reached for call end verification');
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
                    }

                    if (time === -2) {
                        setUpdatedPermissions({
                            canUserPost: false,
                        });
                    }

                    if (time <= WARNING_TIME && time > 0) {
                        if (!warningGivenRef.current) {
                            warningGivenRef.current = true;
                        }
                    }

                    if ((time > WARNING_TIME || time <= 0) && warningGivenRef.current) {
                        clearWarnings();
                    }
                });
        }
    };

    useEffect(() => {
        // Fetch remaining time immediately on first render
        fetchRemainingTime();

        // Use BackgroundTimer instead of setInterval
        pingIntervalRef.current = BackgroundTimer.setInterval(() => {
            fetchRemainingTime();
        }, TIMER_INTERVAL);

        // Clean up on unmount
        return () => {
            BackgroundTimer.clearInterval(pingIntervalRef.current);
            if (retryTimeoutRef.current) {
                BackgroundTimer.clearTimeout(retryTimeoutRef.current);
            }
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
    }, [roomId, callStatus]);

    return [remainingTime, elapsedTime, updatedPermissions];
};

export default useLiveCallOps;
