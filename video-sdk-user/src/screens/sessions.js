import { View, Text, TouchableOpacity, Modal, Alert, Image, StatusBar, Pressable, Keyboard, KeyboardAvoidingView } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { BackwardIcon, DropDownIcon, HelpServiceIcon } from '../utils/icons'
import ChatContainer from '../components/uniques/session-containers/chat'
import VideoContainer from '../components/uniques/session-containers/video'
import { getSocket, initiateSocketConnection } from '../utils/socket-connections'
import { navigate } from './_index'
import { APP_SOCKET_URI, CHAT_SOCKET_URI, COLORS } from '../utils/constant'
import { _appScreens } from './_names'
import { QuickMenu } from '../components/commons'
import { Timer } from '../components/styled'
import useLiveCallOps, { CallPaymentInfosWarningBox, InfoBox, QuickRechargeWarningBox, SessionActivityInfoBox } from '../hooks/useLiveCallOps'
import { useSelector } from 'react-redux'
import { GalleryJSX } from '../components/uniques/commons'
import ReviewOfferPopupCMP from '../components/uniques/review-offer-popup'
import QuickRechargeCMP from '../components/uniques/quick-recharge'
import IMAGES from '../constants/Images'
import appEventEmitter, { _EVENT_EMITTER_EVENTS } from '../utils/event-emitter'
import { showToast } from '../utils/commons'
import useNotifierWhileSession from '../hooks/useNotifierWhileSession'
import RNRestart from 'react-native-restart';
import { checkMicrophonePermission } from '../components/checkPermission';
import { PERMISSIONS, request, openSettings } from 'react-native-permissions';
import { Platform, PermissionsAndroid } from 'react-native';
import { useIsFocused } from '@react-navigation/native'
import { useLiveSessionLogs } from '../hooks/useLiveSessionLogs'
import { removeCallNotification } from '../utils/notifications'
import useFacebookEvents from '../hooks/useFacebookAnalytics'

export default function Sessions({ route }) {
    const {
        channel = 'chat',
        roomId,
        waitlistId,
        permissions,
        callStatus = 'progress'
    } = route?.params || {}

    const { user } = useSelector(state => state.user);
    const { logConsultationSessionEnd } = useFacebookEvents();
    const _isFocused = useIsFocused();
    const _permissions = {
        canShareFiles: permissions?.canShareFiles,
        canUserPost: permissions?.canUserPost,
        canShareAudio: permissions?.canShareAudio,
        canShareVideo: permissions?.canShareVideo,
        canAccessGallery: permissions?.canAccessGallery,
        canAccessEndCall: permissions?.canAccessEndCall
    }

    const quickMenuRef = useRef(null)
    const audioVideoRef = useRef(null)
    const chatContainerRef = useRef(null)
    const tempStateRef = useRef({
        isAleartOpen: false,
        lastChannelState: channel,
        isToastOpen: false
    });

    const appSocket = getSocket(`${APP_SOCKET_URI}/app`);
    const [startTrackNow, unmountTrackNow] = useLiveSessionLogs();
    const [remainingTime, timeDone, actionLiveOps, showWarning] = useLiveCallOps(waitlistId, callStatus)
    const [currentChannel, setCurrentChannel] = useState(channel)
    const [connectedState, setConnectedState] = useState({ chat: false, audio: false, video: false })
    const [tabState, setTabState] = useState(null) // gallery 
    const [sessionDetails, setSessionDetails] = useState(null);
    const [isQuickRechargeOpen, setIsQuickRechargeOpen] = useState(false);
    const [isNotificationActive, setIsNotificationActive] = useState(false);
    const [onGoingSessionActivity, setOnGoingSessionActivity] = useState({ type: null, message: null });
    const [sessionActivity, setSessionActivity] = useState(null);

    const switchCallToChat = () => {
        appSocket.emit('session_switch_permission', {
            channel: 'chat',
            waitlistId,
            type: 'request'
        })
        showToast(`Requested to switch chat call.`)
        tempStateRef.current.isToastOpen = false;

    };

    const _menus = [{
        type: 'header',
        label: 'Call Types',
    }, {
        label: 'Switch to Chat',
        onPress: () => {
            switchCallToChat()
        }
    }, {
        disabled: !_permissions.canShareAudio,
        label: 'Switch to Audio',
        onPress: async () => {
            // Check microphone permission first
            const hasMicrophonePermission = await checkMicrophonePermission();
            console.log('Has microphone permission:', hasMicrophonePermission);

            if (!hasMicrophonePermission) {
                // Request microphone permission
                let permissionGranted = false;
                try {
                    if (Platform.OS === 'ios') {
                        const audioStatus = await request(PERMISSIONS.IOS.MICROPHONE);

                        if (audioStatus === 'granted') {
                            permissionGranted = true;
                        } else if (audioStatus === 'blocked') {
                            // Permission is blocked, show alert to go to settings
                            Alert.alert(
                                'Microphone Permission Required',
                                'Microphone access is blocked. Please enable it in Settings to use audio calls.',
                                [
                                    {
                                        text: 'Cancel',
                                        style: 'cancel'
                                    },
                                    {
                                        text: 'Open Settings',
                                        onPress: () => openSettings()
                                    }
                                ]
                            );
                            return;
                        } else {
                            permissionGranted = false;
                        }
                    } else {
                        const permissions = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
                        const granted = await PermissionsAndroid.requestMultiple(permissions);
                        const audioPermission = granted["android.permission.RECORD_AUDIO"];

                        if (audioPermission === PermissionsAndroid.RESULTS.GRANTED) {
                            permissionGranted = true;
                        } else if (audioPermission === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
                            // Permission is permanently denied, show alert to go to settings
                            Alert.alert(
                                'Microphone Permission Required',
                                'Microphone access is blocked. Please enable it in Settings to use audio calls.',
                                [
                                    {
                                        text: 'Cancel',
                                        style: 'cancel'
                                    },
                                    {
                                        text: 'Open Settings',
                                        onPress: () => openSettings()
                                    }
                                ]
                            );
                            return;
                        } else {
                            permissionGranted = false;
                        }
                    }
                } catch (error) {
                    console.error('Error requesting microphone permission:', error);
                    permissionGranted = false;
                }
                if (!permissionGranted) {
                    showToast('Microphone permission is required to switch to audio call.');
                    return;
                }
            }

            if (currentChannel === 'chat') {
                chatContainerRef.current?.dismissKeyboard();
            }
            appSocket.emit('session_switch_permission', {
                channel: 'audio',
                waitlistId,
                type: 'request'
            })
            showToast(`Requested to switch audio call.`)
            tempStateRef.current.isToastOpen = false;
        }
    }, {
        disabled: !_permissions.canShareVideo,
        label: 'Switch to Video',
        onPress: () => {
            if (currentChannel === 'chat') {
                chatContainerRef.current?.dismissKeyboard();
            }
            appSocket.emit('session_switch_permission', {
                channel: 'video',
                waitlistId,
                type: 'request'
            })
            showToast(`Requested to switch video call.`)
            tempStateRef.current.isToastOpen = false;
        }
    }, {
        type: 'header',
        label: 'Call Options',
    }, {
        disabled: !_permissions.canAccessGallery,
        label: 'Gallery',
        onPress: () => {
            setTabState('gallery')
        }
    }, {
        disabled: !_permissions.canShareFiles,
        label: 'Share Photo',
        onPress: () => {
            chatContainerRef.current?.sharePhotoFromGallery();
        }
    }, {
        disabled: !_permissions.canAccessEndCall,
        label: 'End Call',
        onPress: () => {
            if (timeDone <= 60) {
                Alert.alert('Call Cannot be Ended', 'You have not talked for 60 seconds.')
                return;
            };

            Alert.alert('End This Call', 'Are you sure you want to end this consultation?', [
                {
                    text: 'Cancel',
                    style: 'cancel'
                },
                {
                    text: 'End Now', onPress: () => {
                        appSocket.emit('end_call', { waitlistId }, (_response) => { })
                    }
                }])
        }
    }];

    const actionHandlers = (type, action) => {
        if (type === 'video' && action === 'end') {
            if (timeDone <= 60) {
                Alert.alert('Call Cannot be Ended', 'You have not talked for 60 seconds.')
                return;
            };
            appSocket.emit('end_call', { waitlistId }, (_response) => {
                console.log('end call response -> ', _response)
            })
            audioVideoRef?.current?.cleanup();
        } else if (type === 'switch' && action) {
            const _isValueValid = ['chat', 'audio', 'video'].includes(action);
            if (!_isValueValid) {
                return;
            }
            if (action === 'chat') {
                switchCallToChat()
            }
        }
    }

    useEffect(() => {
        initiateSocketConnection({
            uri: `${CHAT_SOCKET_URI}/chats`,
            currentUser: user,
            onConnect: connected => {
                setConnectedState(prev => ({ ...prev, chat: connected }))
                showToast('You are back online.');
            },
            onDisconnect: (reason) => {
                setConnectedState(prev => ({ ...prev, chat: false }))
                showToast('You are offline. Please wait while we reconnect.');
            }
        });

        if (waitlistId && appSocket) {
            appSocket.emit('get-session-details', { waitlistId }, ({ success, data }) => {
                if (success && data) {
                    setSessionDetails(data);
                }
            });
        }

        return () => {
            audioVideoRef?.current?.cleanup();
        }
    }, [roomId, appSocket, waitlistId])


    const handleSessionCallEnded = React.useCallback(() => {
        audioVideoRef?.current?.cleanup();
        unmountTrackNow();
        if (isNotificationActive) {
            removeCallNotification()
                .then(() => {
                    setIsNotificationActive(false);
                }).catch((error) => {
                });
        }

        let sessionObj = {
            session_id: waitlistId,
            consultant_id: sessionDetails?.consultantDetails?._id,
            mode: currentChannel,
            duration: remainingTime,
            order_id: sessionDetails?.orderId,
            isFreeConsultation: (sessionDetails?.sessionDetails?.coupon?.code === 'CHAT_AUDIO_LIMITLESS'),
            ...sessionDetails?.sessionDetails
        }
        logConsultationSessionEnd(sessionObj);
    }, [
        waitlistId,
        sessionDetails,
        currentChannel
    ]);


    useEffect(() => {
        let handleSessionSwitchPermission = null;
        let handleOngoingSessionActivity = null;

        if (appSocket && currentChannel && callStatus === 'progress') {

            // start tracking the session
            startTrackNow({ waitlistId })

            appSocket.emit('session_switch_logs', {
                channel: currentChannel,
                waitlistId
            })

            handleSessionSwitchPermission = ({ type, channel }) => {
                if (type === 'request') {
                    if (currentChannel === channel || tempStateRef.current.isAleartOpen) {
                        return;
                    }
                    tempStateRef.current.isAleartOpen = true;
                    Alert.alert('Consultant Request', 'You have been requested to switch to ' + channel + ' call.', [
                        {
                            text: 'Accept',
                            onPress: () => {
                                appSocket.emit('session_switch_permission', {
                                    channel,
                                    waitlistId,
                                    type: 'accepted'
                                })
                                tempStateRef.current.isAleartOpen = false;
                            }
                        },
                        {
                            text: 'Reject',
                            onPress: () => {
                                appSocket.emit('session_switch_permission', {
                                    channel,
                                    waitlistId,
                                    type: 'rejected'
                                });
                                tempStateRef.current.isAleartOpen = false;
                            }
                        }
                    ], {
                        onDismiss: () => {
                            // Reset the flag when alert is dismissed without pressing any button
                            tempStateRef.current.isAleartOpen = false;
                        }
                    });
                } else if (type === 'accepted') {
                    if (currentChannel === 'chat' && (channel === 'audio' || channel === 'video')) {
                        chatContainerRef.current?.dismissKeyboard();
                    }
                    setConnectedState(({ chat: false, audio: false, video: false, [channel]: true }))
                    setCurrentChannel(channel)
                    if (!tempStateRef.current.isToastOpen) {
                        showToast(`Call switched to ${channel}.`)
                        tempStateRef.current.isToastOpen = true;
                    }
                } else if (type === 'rejected') {
                    tempStateRef.current.isAleartOpen = false;
                    if (!tempStateRef.current.isToastOpen) {
                        showToast('The consultant has rejected your request to switch to ' + channel + ' call.')
                        tempStateRef.current.isToastOpen = true;
                    }
                    return;
                }
            };

            handleOngoingSessionActivity = ({ type, message }) => {
                setOnGoingSessionActivity({ type, message })
            };

            appSocket.on('listening_session_switch_permission', handleSessionSwitchPermission);
            appSocket.on('on_going_session_activity', handleOngoingSessionActivity);
        }

        if (currentChannel !== 'chat' && tempStateRef.current.lastChannelState === 'chat') {
            chatContainerRef.current?.dismissKeyboard();
        };

        tempStateRef.current.lastChannelState = currentChannel;

        appEventEmitter.on(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, handleSessionCallEnded);

        // Cleanup function to remove all event listeners
        return () => {
            // Remove socket event listeners
            if (appSocket && handleSessionSwitchPermission) {
                appSocket.off('listening_session_switch_permission', handleSessionSwitchPermission);
            }
            if (appSocket && handleOngoingSessionActivity) {
                appSocket.off('on_going_session_activity', handleOngoingSessionActivity);
            }

            // Remove app event emitter listener
            appEventEmitter.off(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, handleSessionCallEnded);

            // stop tracking the session
            unmountTrackNow();
        };
    }, [currentChannel, appSocket, waitlistId, callStatus, remainingTime, sessionDetails, isNotificationActive, unmountTrackNow]);

    // Use the notification hook
    useNotifierWhileSession(currentChannel, sessionDetails?.consultantDetails, isNotificationActive, setIsNotificationActive);

    const listeningSessionActivity = (type, session_state) => {
        setSessionActivity({ type, session_state })
    }

    const _isAudioEndless = (sessionDetails?.sessionDetails?.coupon?.code == "5COINSPERMIN_99AUDIOENDLESS") && (sessionDetails?.sessionDetails?.session_info?.mode == "audio")

    return (
        <View style={{ flex: 1, position: 'relative' }}>
            <View style={{ zIndex: 2, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#c92f38', paddingVertical: 16, paddingHorizontal: 22, paddingTop: Platform.OS === 'ios' ? (StatusBar.currentHeight || 0) + 50 : 10 }}>
                <TouchableOpacity
                    onPress={() => {
                        if (callStatus === 'progress') {
                            navigate('app', { screen: _appScreens.home })
                        } else {
                            RNRestart.restart();
                        }
                    }}
                    style={{
                        paddingHorizontal: 10,
                        paddingVertical: 10,
                        marginLeft: -10,
                    }}>
                    <Image
                        style={{ height: 20, width: 22 }}
                        source={IMAGES.BACK_ICON}
                        tintColor={'#fff'}
                    />
                </TouchableOpacity>

                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Image
                        source={{ uri: sessionDetails?.consultantDetails?.profileImage }}
                        style={{ width: 40, height: 40, borderRadius: 20 }}
                    />
                    <View>
                        <Text style={{ fontSize: 16, color: '#fff', flex: 1, textTransform: 'capitalize' }}>{sessionDetails?.consultantDetails?.accountName || 'Sessions'}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                            <Timer seconds={remainingTime} color={'#fff'} isSpecialAudioEndless={_isAudioEndless} />
                            <Text key={sessionActivity?.session_state} style={{ color: '#fff', fontSize: 10, fontWeight: '400' }}>{((sessionActivity?.session_state == 'typing') ? 'Typing..' : (sessionActivity?.session_state == 'on_screen') ? 'Online' : '')}</Text>
                        </View>
                    </View>

                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 24 }}>
                    <Pressable onPress={() => { setIsQuickRechargeOpen(true) }}>
                        <Image
                            source={IMAGES.VEDIC_COIN}
                            style={{ width: 30, height: 30 }}
                            resizeMode="contain"
                        />
                    </Pressable>
                    <QuickMenu menus={_menus} ref={quickMenuRef} Icon={<DropDownIcon w={30} c='#fff' />} />
                </View>
            </View>
            <InfoBox key={onGoingSessionActivity?.type} type={onGoingSessionActivity?.type} message={onGoingSessionActivity?.message} />
            <SessionActivityInfoBox type={sessionActivity?.type} session_state={sessionActivity?.session_state} />
            {(showWarning?.forRecharge)
                && remainingTime <= 120
                && waitlistId
                && <CallPaymentInfosWarningBox
                    key={waitlistId}
                    is120SecondsLeft={remainingTime <= 120}
                    sessionDetails={sessionDetails?.sessionDetails}
                    consultantDetails={sessionDetails?.consultantDetails}
                    currentUser={user}
                    quickRechargeHndl={() => { setIsQuickRechargeOpen(true) }}
                    discard={() => actionLiveOps('sound_stop')}
                />}


            <View style={{ flex: 1 }}>
                <View style={{ flex: 1, display: currentChannel === 'chat' ? 'flex' : 'none' }}>
                    <ChatContainer
                        isOnScreen={_isFocused}
                        consultantDetails={sessionDetails?.consultantDetails}
                        ref={chatContainerRef}
                        currentUser={{
                            _id: user._id,
                            name: user.name,
                            photo: user.profileImage
                        }}
                        waitlistId={waitlistId}
                        threadId={roomId}
                        isConnected={connectedState.chat}
                        permissions={_permissions}
                        sessionActivity={listeningSessionActivity}
                    />
                </View>
                <View style={{ flex: 1, display: currentChannel !== 'chat' ? 'flex' : 'none' }}>
                    <VideoContainer
                        key={currentChannel}
                        ref={audioVideoRef}
                        waitlistId={waitlistId}
                        roomId={roomId}
                        callType={currentChannel === 'chat' ? null : currentChannel}
                        hasUsedCall={(connectedState.audio || connectedState.video)}
                        actionHandlers={actionHandlers}
                        sessionDetails={sessionDetails}
                    />
                </View>
            </View>

            <QuickRechargeCMP
                isModalVisible={isQuickRechargeOpen}
                setIsModalVisible={setIsQuickRechargeOpen}
            />
            <ReviewOfferPopupCMP key={remainingTime} remainingTime={remainingTime} isFreeFirstCall={(sessionDetails?.sessionDetails?.coupon?.code === 'CHAT_AUDIO_LIMITLESS')} />
            {/* Gallery Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={(tabState === 'gallery')}
                onRequestClose={() => { setTabState(null) }}
            >
                <TouchableOpacity
                    style={{
                        flex: 1,
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        justifyContent: 'flex-end'
                    }}
                    activeOpacity={1}
                    onPress={() => { setTabState(null) }}
                >
                    <GalleryJSX roomId={roomId} />
                </TouchableOpacity>
            </Modal>
        </View>
    )
}