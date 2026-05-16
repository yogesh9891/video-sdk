import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, Alert, BackHandler, Platform, Dimensions, Button } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { updateIsCallRecieving } from '../../store/slices/app';
import { useDispatch } from 'react-redux';
import { _appScreens } from '../../screens/_names';
import { Timer, TimerText } from '../styled';
import { navigate, navigationRef, reset } from '../../screens/_index';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import MainButton from '../ButtonComponent/MainButton';
import axiosInstance from '../../utils/axios';
import { updateUserState } from '../../store/slices/user';
import appEventEmitter, { _EVENT_EMITTER_EVENTS } from '../../utils/event-emitter';
import { CancelCallModalJSX, NextCallerModalJSX } from './commons';
import { useModal } from '../../hooks/useModal';
import COLORS from '../../constants/Colors';
import RNCallKeep from 'react-native-callkeep';
import { displayCallNotificationForWaitlist } from '../../utils/notifications';

export default function Notification({ socket }) {
    const [currentScreen, setCurrentScreen] = useState(null);
    const [waitlistStatus, setWaitlistStatus] = useState(null);
    const [progressingEntry, setProgressingEntry] = useState(null);
    const [hideNotification, setHideNotification] = useState(false);
    const [_nextCallMdlMeta, openNextCallMdl, closeNextCallMdl, NextCallerModal] = useModal();
    const [_cancelCallMdlMeta, openCancelCallMdl, closeCancelCallMdl, CancelCallModal] = useModal();
    const [expanded, setExpanded] = useState(true);
    const dispatch = useDispatch();
    const _tempState = useRef({
        isMissedCallModalVisible: false,
        isNextCallModalShown: false,
        lastMissedCallTime: 0,
        lastNextCallTime: 0,
        missedCallTimeout: null,
        nextCallTimeout: null
    });

    const toggleExpand = () => {
        setExpanded(!expanded);
    };

    const cancelSession = (item, _reason) => {
        socket.emit('user_cancel_session', {
            waitlistId: item.waitlistId,
            status: item?.status,
            reason: _reason
        }, (_status) => {
            setWaitlistStatus(_status);
        });
        closeCancelCallMdl();
    }

    const renderWaitlistItem = (item, index) => {
        return (
            <View
                style={[
                    {
                        width: Dimensions.get('window').width - 48, // Full width minus padding
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: '#fff',
                        paddingLeft: 24,
                        paddingRight: 8,
                        paddingVertical: 12,
                        maxheight: 85,
                        marginTop: 8
                    },
                ]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <Image
                        source={{ uri: item.consultant_image }}
                        style={{ height: 34, width: 34, borderRadius: 32 }}
                    />
                    <View style={{ flexDirection: 'column', marginLeft: 12 }}>
                        <View style={{ flexDirection: 'row' }}>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_BOLD,
                                    fontSize: 12,
                                    color: '#4A4A4A'
                                }}>
                                {item.consultant_name}
                                {(item?.isConsultantBusy && item?.used_for != 'session') && <>
                                    <Text style={{ fontSize: 10, color: '#888', fontWeight: '600' }}>|| Wait Time :  <TimerText seconds={(item?.currentSessionRemainingTime || 0) + (item?.totalWaitlistTime || 0)} /></Text>
                                </>}
                            </Text>
                        </View>
                        {(() => {
                            const mode = item.session_info?.mode;
                            const sessionsStatus = item.consultant_sessionsStatus;

                            if (item.used_for == 'session') {
                                return <Text style={{
                                    color: COLORS.WHITE,
                                    backgroundColor: COLORS.PRIMARY_COLOR,
                                    paddingHorizontal: 7,
                                    paddingVertical: 2,
                                    borderRadius: 4,
                                    fontSize: 8,
                                    fontWeight: '600',
                                    marginLeft: 4,
                                    textTransform: 'uppercase'
                                }}>Session Booked At : {item?.session_info?.sessionMeta?.timeFrom}</Text>
                            }
                            else if (mode === 'chat' && sessionsStatus?.isChatLive && !item.isConsultantBusy) {
                                return <Text style={{ color: '#4CAF50' }}>Connecting...</Text>;
                            } else if (mode === 'audio' && sessionsStatus?.isVoiceLive && !item.isConsultantBusy) {
                                return <Text style={{ color: '#4CAF50' }}>Connecting...</Text>;
                            } else if (mode === 'video' && sessionsStatus?.isVideoLive && !item.isConsultantBusy) {
                                return <Text style={{ color: '#4CAF50' }}>Connecting...</Text>;
                            } else if (item.isConsultantBusy) {
                                return <Text style={{ color: '#CC4D4D' }}>Consultant is Busy</Text>;
                            }

                            else {
                                return <Text style={{ color: 'red' }}>Consultant is Offline</Text>;
                            }
                        })()}
                    </View>
                </View>
                <MainButton
                    title={'Cancel'}
                    containerStyle={{
                        borderRadius: 6,
                        paddingVertical: 7,
                        paddingHorizontal: 15,
                        marginTop: 5,
                    }}
                    textStyle={{ fontSize: 11 }}
                    onPress={() => {
                        openCancelCallMdl(item);
                    }}
                />
            </View>
        )
        return (
            <TouchableOpacity
                onPress={() => {
                    Alert.alert('Change in mind?', 'You can cancel this session anytime.', [
                        {
                            text: 'Cancel',
                            onPress: () => console.log('Cancel Pressed'),
                            style: 'cancel',
                        },
                        {
                            text: 'OK', onPress: () => {
                                cancelSession(item);
                            }
                        },
                    ]);
                }}
                key={item._id}
                style={styles.waitlistItem}>
                <Image
                    source={{ uri: item.consultantInfo.profileImage }}
                    style={styles.consultantImage}
                />
                <View style={styles.waitlistInfo}>
                    <View style={styles.infoRow}>
                        <Text style={styles.consultantName}>{item.consultantInfo.name}</Text>
                        <Text style={[styles.consultantName, { color: item.entry.status === 'missed' ? 'red' : 'green', textTransform: 'uppercase', marginLeft: 12 }]}>{item.entry.status}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.sessionMode}>
                            {item.entry.session_info.mode.charAt(0).toUpperCase() + item.entry.session_info.mode.slice(1)}
                        </Text>
                        <Text style={styles.price}>${item.entry.session_info.price}/min</Text>
                        <Text style={styles.position}>#{item.position}</Text>
                        <Text style={styles.estimatedTime}>
                            {item.estimatedWaitTime > 0
                                ? `${Math.round(item.estimatedWaitTime / 60)}m wait`
                                : "Next!"}
                        </Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.additionalInfo}>
                            Est. Wait: {item.estimatedWaitTime > 0 ? <TimerText seconds={item.estimatedWaitTime} /> : 'Offline'}
                        </Text>
                        <Text style={styles.additionalInfo}>
                            Requested Time: {Math.round(item.totalRequestedTime / 60)} min
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const navigateToSession = (waitlistId, roomId, mode, accessbilities) => {
        dispatch(updateIsCallRecieving({
            isCallRecieving: false,
            currentCallData: null
        }));

        navigate('app', {
            screen: _appScreens.sessions,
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
            setTimeout(() => {
                socket.emit('user_waitlist_status', ({ entry, progressingEntry }) => {
                    setWaitlistStatus(entry);
                    setProgressingEntry(progressingEntry);

                    if (entry.length > 0) {
                        const firstEntry = entry[0];
                        const consultantName = firstEntry?.consultantInfo?.accountName || firstEntry?.consultant_name || "Consultant";
                        const consultantImage = firstEntry?.consultantInfo?.profileImage || firstEntry?.consultant_image || "";
                        const callType = firstEntry?.session_info?.mode || firstEntry?.formdata?.callDetail?.typeOfConsult || "chat";
                        const initialTime = (firstEntry?.currentSessionRemainingTime || 0) + (firstEntry?.totalWaitlistTime || 0);

                        displayCallNotificationForWaitlist(
                            consultantName,
                            consultantImage,
                            callType,
                            initialTime
                        );
                    }
                });
            }, 1000);

            socket.on('notification', (_data) => {
            });

            socket.on('join_call_room', ({ waitlistId, roomId, channel, accessbilities }) => {
                try {
                    RNCallKeep.endAllCalls();
                    navigateToSession(waitlistId, roomId, channel, accessbilities);
                } catch (error) {
                    console.log("error in join_call_room : ", error)
                }
            });

            socket.on('leave_call_room', ({ waitlistId, roomId, callEndedBy }) => {
                // callEndedBy : cons, consultant, user, system
                axiosInstance.get(`/user/session/waitlist-status`).then(({ data: { totalConsultationTaken, consultancyAccessbilities, alreadyTakenConsultancies } }) => {
                    dispatch(updateUserState({
                        key: 'totalConsultationTaken',
                        value: totalConsultationTaken
                    }));
                    dispatch(updateUserState({
                        key: 'consultancyAccessbilities',
                        value: consultancyAccessbilities
                    }));
                    dispatch(updateUserState({
                        key: 'alreadyTakenConsultancies',
                        value: alreadyTakenConsultancies
                    }));
                });

                appEventEmitter.emit(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, {
                    type: 'stop',
                    value: true
                });

                reset({
                    index: 0,
                    routes: [
                        { name: 'app', params: { screen: _appScreens.home } },
                        {
                            name: 'app', params: {
                                screen: _appScreens.feedback,
                                params: {
                                    feedback_type: 'consultancy',
                                    consultantRequestFormId: waitlistId,
                                    feedback_data: { waitlistId: waitlistId }
                                }
                            }
                        }
                    ],
                });

                // if (callEndedBy === 'user') {
                //     reset({
                //         index: 0,
                //         routes: [
                //             { name: 'app', params: { screen: _appScreens.home } },
                //             {
                //                 name: 'app', params: {
                //                     screen: _appScreens.feedback,
                //                     params: {
                //                         feedback_type: 'consultancy',
                //                         consultantRequestFormId: waitlistId,
                //                         feedback_data: { waitlistId: waitlistId }
                //                     }
                //                 }
                //             }
                //         ],
                //     });
                // } else {
                //     reset({
                //         index: 0,
                //         routes: [
                //             { name: 'app', params: { screen: _appScreens.home } },
                //             {
                //                 name: 'app', params: {
                //                     screen: _appScreens.OnCallEndScreen,
                //                     params: {
                //                         waitlistId: waitlistId,
                //                         roomId: roomId
                //                     }
                //                 }
                //             }
                //         ],
                //     });
                // }
            });

            // Prevent multiple alerts by using a flag and timestamp
            socket.on('call_missed', (_data) => {
                const currentTime = Date.now();
                const timeSinceLastCall = currentTime - _tempState.current.lastMissedCallTime;

                // Clear any existing timeout
                if (_tempState.current.missedCallTimeout) {
                    clearTimeout(_tempState.current.missedCallTimeout);
                }

                // Prevent duplicate alerts within 5 seconds
                if (_tempState.current.isMissedCallModalVisible || timeSinceLastCall < 5000) {
                    return;
                }

                _tempState.current.lastMissedCallTime = currentTime;
                _tempState.current.isMissedCallModalVisible = true;

                dispatch(updateIsCallRecieving({
                    isCallRecieving: false,
                    currentCallData: null
                }));

                // Set a timeout to reset the flag after 10 seconds
                _tempState.current.missedCallTimeout = setTimeout(() => {
                    _tempState.current.isMissedCallModalVisible = false;
                }, 10000);

                Alert.alert(
                    'Call missed',
                    'Consultant missed the call.',
                    [
                        {
                            text: 'OK',
                            onPress: () => {
                                _tempState.current.isMissedCallModalVisible = false;
                            }
                        },
                    ],
                    {
                        onDismiss: () => {
                            _tempState.current.isMissedCallModalVisible = false;
                        }
                    }
                );
            });


            socket.on('call_missed_calling_next_consultant', (_data) => {
                const currentTime = Date.now();
                const timeSinceLastCall = currentTime - _tempState.current.lastNextCallTime;

                // Clear any existing timeout
                if (_tempState.current.nextCallTimeout) {
                    clearTimeout(_tempState.current.nextCallTimeout);
                }

                // Prevent duplicate alerts within 3 seconds
                if (_tempState.current.isNextCallModalShown || timeSinceLastCall < 3000) {
                    return;
                }

                _tempState.current.lastNextCallTime = currentTime;
                _tempState.current.isNextCallModalShown = true;

                dispatch(updateIsCallRecieving({
                    isCallRecieving: false,
                    currentCallData: null
                }));

                openNextCallMdl();
                _tempState.current.nextCallTimeout = setTimeout(() => {
                    closeNextCallMdl();
                    _tempState.current.isNextCallModalShown = false;
                }, 3000);
            });

            socket.on('call_canceled', ({ roomId, cancelledBy }) => {
                dispatch(updateIsCallRecieving({
                    isCallRecieving: false,
                    currentCallData: null
                }));
                reset({
                    index: 0,
                    routes: [
                        { name: 'app', params: { screen: _appScreens.home } }
                    ],
                });

                Alert.alert('Call canceled', `${cancelledBy === 'user' ? "You" : 'Consultant'} canceled the call.`);
                return;
                // setTimeout(() => {
                //     navigationRef.dispatch(
                //         CommonActions.reset({
                //             index: 0,
                //             routes: [
                //                 {
                //                     name: 'app', params: { screen: _appScreens.home }
                //                 },
                //             ],
                //         })
                //     );
                //     console.log("Navigation completed");
                // }, 300);
            });
        }

        // Cleanup function to remove event listeners when component unmounts or socket changes
        return () => {
            if (socket) {
                socket.off('notification');
                socket.off('join_call_room');
                socket.off('leave_call_room');
                socket.off('call_missed');
                socket.off('call_missed_calling_next_consultant');
                socket.off('call_canceled');
            }

            // Clear any pending timeouts
            if (_tempState.current.missedCallTimeout) {
                clearTimeout(_tempState.current.missedCallTimeout);
            }
            if (_tempState.current.nextCallTimeout) {
                clearTimeout(_tempState.current.nextCallTimeout);
            }
        };
    }, [socket, currentScreen]);


    useEffect(() => {
        // Check initial route when component mounts
        if (navigationRef.isReady()) {
            const currentRoute = navigationRef.getCurrentRoute();
            setCurrentScreen(currentRoute?.name);
            if (currentRoute && currentRoute.name === _appScreens.sessions) {
                setHideNotification(true);
            } else {
                setHideNotification(false);
            }
        }
        // Add listener for future navigation changes
        const unsubscribe = navigationRef.addListener('state', () => {
            if (navigationRef.isReady()) {

                const route = navigationRef.getCurrentRoute();
                setCurrentScreen(route?.name);
                if (route && route.name === _appScreens.sessions) {
                    setHideNotification(true);
                } else {
                    setHideNotification(false);

                }

            }
        });


        return () => {
            // Clean up listener on unmount
            if (unsubscribe) unsubscribe();
        };

    }, [socket]);

    // const displayStateChangeNotification = async (state) => {
    //     // Create a channel (required for Android)
    //     const channelId = await notifee.createChannel({
    //         id: 'app_state',
    //         name: 'App State Changes',
    //         importance: AndroidImportance.HIGH
    //     });

    //    await notifee.displayNotification({
    //                             id: 'progressing_entry', // Use a fixed ID to update/remove later
    //                             // title: data.title || 'Session in Progress',
    //                             // body: data.body || `${data.consultantName} is guiding you`,
    //                             title:"Mohit",
    //                             body:"Mohit",
    //                             android: {
    //                                 channelId,
    //                                 asForegroundService: true, // For persistent notification
    //                                 importance: AndroidImportance.HIGH,
    //                                 color: AndroidColor.RED,
    //                                 ongoing: true, // Makes it persistent
    //                                 progress: {
    //                                     max: parseInt(data.totalTime, 10) || 100,
    //                                     current: parseInt(data.remainingTime, 10) || 0,
    //                                     indeterminate: false,
    //                                 },
    //                                 smallIcon: 'ic_launcher', // Make sure you have this icon in your resources
    //                                 // largeIcon: data.consultantImage, 
    //                             },
    //                             ios: {

    //                             }
    //                         });
    // };

    // useEffect(() => {
    //     console.log('progressingEntry===>',progressingEntry);
    //     const handler = async (nextAppState) => {
    //         console.log('nextAppState===>',nextAppState);
    //         if (nextAppState === 'background') {
    //             console.log('background');
    //              await displayStateChangeNotification('background');
    //         } else if (nextAppState === 'active') {
    //             console.log('active');
    //             await displayStateChangeNotification('active');
    //         }
    //     };
    //     appEventEmitter.addListener(_EVENT_EMITTER_EVENTS.APP_STATE_CHANGED, handler);

    //     return () => {
    //         appEventEmitter.removeListener(_EVENT_EMITTER_EVENTS.APP_STATE_CHANGED, handler);
    //     };
    // }, [progressingEntry]);

    return (
        <View>
            <NextCallerModal
                extraStyles={{
                    height: '100%',
                    width: '100%',
                    backgroundColor: 'rgba(255,255,255,0.4)',
                    justifyContent: 'center'
                }}>
                <NextCallerModalJSX />
            </NextCallerModal>
            <CancelCallModal
                extraStyles={{
                    height: '100%',
                    width: '100%',
                    backgroundColor: 'rgba(255,255,255,0.4)',
                    justifyContent: 'center'
                }}>
                <CancelCallModalJSX
                    onSelectReason={_reason => {
                        if (_reason === 'let_waitlist_continue') {
                            closeCancelCallMdl();
                            return;
                        }
                        cancelSession(_cancelCallMdlMeta, _reason);
                    }}
                />
            </CancelCallModal>
            {waitlistStatus?.length > 0 && (
                <View style={[styles.waitlistContainer, { display: hideNotification ? 'none' : 'flex' }]}>
                    <TouchableOpacity
                        style={styles.header}
                        onPress={toggleExpand}
                        activeOpacity={0.7}
                    >
                        <Image
                            source={{ uri: waitlistStatus[0]?.consultantInfo?.profileImage }}
                            style={{ width: 20, height: 20, borderRadius: 10 }}
                        />
                        <Text style={styles.headerText}>
                            {waitlistStatus.length === 1
                                ? "You're in a waitlist"
                                : `You're in ${waitlistStatus.length} waitlists`}
                        </Text>
                        <Text style={styles.expandIcon}>{expanded ? '▲' : '▼'}</Text>
                    </TouchableOpacity>

                    {expanded && <ScrollView
                        style={styles.expandedList}
                        horizontal={true}
                        showsHorizontalScrollIndicator={false}
                    >
                        {waitlistStatus.map((item, index) => renderWaitlistItem(item, index))}
                    </ScrollView>}
                </View>
            )}

            {progressingEntry && (
                <View style={[styles.progressingEntryContainer, styles.progressingShadow, { display: hideNotification ? 'none' : 'flex' }, styles.snackbarShadow]}>
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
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
                                (progressingEntry.waitlist?.accessbilities || ['chat'])
                            );
                        }}
                    >
                        <View style={styles.notificationCard}>
                            <Image source={{ uri: progressingEntry.waitlist?.consultantInfo?.profileImage }} style={{ width: 40, height: 40, borderRadius: 30, marginRight: 10, marginTop: 10 }} />
                            <View style={styles.textSection}>
                                <Text style={styles.infoText}>
                                    {progressingEntry.waitlist?.consultantInfo?.accountName || "Someone"} is guiding You
                                </Text>
                                <Timer
                                    onTimerComplete={() => setProgressingEntry(null)}
                                    seconds={progressingEntry.remainingTime}
                                    style={{ fontSize: 12, fontWeight: 'bold', color: '#c92f38' }}
                                    isSpecialAudioEndless={(progressingEntry?.waitlist?.coupon?.code == "5COINSPERMIN_99AUDIOENDLESS") && (progressingEntry?.waitlist?.session_info?.mode == "audio")}
                                />
                            </View>
                            <Image source={IMAGES.HOME_CONSULTANT_ICON} style={styles.astrologerImage} />
                        </View>
                    </TouchableOpacity>
                </View>
            )
            }
        </View >
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#fff',
    },
    waitlistContainer: {
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#d9d9d9',
        marginBottom: 10,
        marginHorizontal: 10,
        overflow: 'hidden',
        paddingTop: 8,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
            },
            android: {
                elevation: 3,
            },
        }),
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginHorizontal: 10,
        borderRadius: 10,
        backgroundColor: '#f0f0f0',
        padding: 8,
    },
    headerText: {
        fontWeight: 'bold',
        fontSize: 13,
        color: '#000',
    },
    expandIcon: {
        fontSize: 12,
        color: '#000',
    },
    waitlistItem: {
        flexDirection: 'row',
        padding: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        minWidth: 250,
    },
    consultantImage: {
        width: 58,
        height: 58,
        borderRadius: 30,
        marginRight: 8,
    },
    waitlistInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    consultantName: {
        fontWeight: 'bold',
        fontSize: 13,
        marginBottom: 2,
        color: '#000',
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    sessionMode: {
        backgroundColor: '#e6f7ff',
        color: '#000',
        paddingHorizontal: 5,
        paddingVertical: 1,
        borderRadius: 4,
        fontSize: 11,
        marginRight: 6,
    },
    price: {
        fontSize: 11,
        color: '#666',
        marginRight: 6,
    },
    snackbarShadow: {
        ...Platform.select({
            ios: {
                shadowColor: 'rgba(0, 0, 0, 0.10)',
                shadowOffset: {
                    width: 1,
                    height: 1,
                },
                shadowOpacity: 1,
                shadowRadius: 1,
            },
            android: {
                elevation: 1,
            },
        }),
    },
    position: {
        fontSize: 11,
        color: '#666',
        marginRight: 6,
    },
    estimatedTime: {
        fontSize: 11,
        color: '#666',
    },
    expandedList: {
        maxHeight: 120,
        width: '100%',
    },
    additionalInfo: {
        fontSize: 10,
        color: '#888',
        marginRight: 8,
    },
    progressingEntryContainer: {
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.18,
                shadowRadius: 8,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    notificationCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderWidth: 1,
        borderRadius: 10,
        borderColor: '#d9d9d9',
        padding: 8,
        marginHorizontal: 10,
        marginBottom: 10,
        position: 'relative',
        minHeight: 40,
    },
    textSection: {
        flex: 1,
    },
    infoText: {
        marginTop: 10,
        fontSize: 16,
        color: '#222',
        fontWeight: '500',
    },
    progressBarContainer: {
        marginTop: 16,
        height: 16,
        justifyContent: 'center',
    },
    progressBarBackground: {
        height: 6,
        backgroundColor: '#d9d9d9',
        borderRadius: 3,
        overflow: 'hidden',
        position: 'relative',
    },
    progressBarFill: {
        height: 6,
        backgroundColor: '#D94B4B',
        borderRadius: 3,
        position: 'absolute',
        left: 0,
        top: 0,
    },
    progressHandle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#D94B4B',
        position: 'absolute',
        top: -9,
    },
    astrologerImage: {
        width: 50,
        height: 50,
        resizeMode: 'contain',
        position: 'absolute',
        right: 15,
        bottom: 10,
    },
    progressingShadow: {
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.18,
                shadowRadius: 8,
            },
            android: {
                elevation: 8,
            },
        }),
    },
});


