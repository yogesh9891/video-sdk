import { View, Text, TouchableOpacity, Alert, KeyboardAvoidingView, Keyboard, Platform, DeviceEventEmitter } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { CallIcon, ChatIcon, DropDownIcon, GalleryIcon, LeftIcon, VideoIcon } from '../utils/icons'
import ChatContainer from '../components/uniques/session-containers/chat'
import VideoContainer from '../components/uniques/session-containers/video'
import { getSocket, initiateSocketConnection } from '../utils/socket-connections'
import { navigate, reset } from './_index'
import { APP_SOCKET_URI, CHAT_SOCKET_URI, WEBSITE_URL } from '../utils/constants'
import { _appScreens } from './_names'
import { ImageWithFallback, InfoHelperMarquee, QuickMenu } from '../components/commons'
import { Timer } from '../components/styled'
import useLiveCallOps from '../hooks/useLiveCallOps'
import RNScreenshotPrevent from 'react-native-screenshot-prevent';
import { useIsFocused } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux'
import { GalleryJSX, QuickNotesJSX, SessionDetailsJSX, ThreadAllPreviousSummariesJSX } from '../components/uniques/commons'
import ToolsWebview, { OnlyForKundaliTool } from '../components/uniques/tools-webview'
import { updateIsCallRecieving } from '../store/slices/app'
import appEventEmitter, { _EVENT_EMITTER_EVENTS } from '../utils/event-emitter'
import { getKundaliURL, showToast } from '../utils/functions/commons'
import NetInfo from "@react-native-community/netinfo"
import { useLiveSessionLogs } from '../hooks/useLiveSessionLogs'


export default function Session({ route }) {
    const {
        channel = 'chat',
        roomId,
        waitlistId,
        permissions,
        callStatus = 'progress'
    } = route?.params || {}

    const [startTrackNow, unmountTrackNow] = useLiveSessionLogs();
    const { user } = useSelector(state => state.user);
    const { isCallOnGoing } = useSelector(state => state.app);
    const isFocused = useIsFocused();
    const dispatch = useDispatch();
    const audioVideoRef = useRef(null);
    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
        setIsKeyboardVisible(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
        setIsKeyboardVisible(false);
    });

    // Initialize currentChannel with channel value and update it when channel changes
    const [currentChannel, setCurrentChannel] = useState(channel);
    const [activePage, setActivePage] = useState(1);
    const [selectedTool, setSelectedTool] = useState(null);
    const [sessionActivity, setSessionActivity] = useState(null);

    const _permissions = {
        canShareFiles: permissions?.canShareFiles,
        canUserPost: permissions?.canUserPost,
        canShareAudio: permissions?.canShareAudio,
        canShareVideo: permissions?.canShareVideo,
        canAccessGallery: permissions?.canAccessGallery,
        canAccessEndCall: permissions?.canAccessEndCall
    }

    const quickMenuRef = useRef(null)
    const tempStateRef = useRef({
        isAleartOpen: false,
        lastChannelState: channel,
        isToastOpen: false
    });

    const appSocket = getSocket(`${APP_SOCKET_URI}/app`);
    const [remainingTime, elapsedTime, _updatedPermissions] = useLiveCallOps(waitlistId, callStatus, roomId)
    const [connectedState, setConnectedState] = useState({ chat: false, audio: false, video: false })
    const [temporaryData, setTemporaryData] = useState({
        blockedRanges: null,
        sessionDetails: null,
        userDetails: null,
        consultantDetails: null
    });

    const actionHandlers = (type, action) => {
        if (type === 'video' && action === 'end') {
            if (remainingTime <= 60) {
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
                switchSessionModeRequestConfirmation('chat');
            }
        }
    }

    const switchSessionModeRequestConfirmation = (channel) => {
        Alert.alert('Switch Session Request', 'Are you sure you want to request to switch to ' + channel + ' call?', [
            {
                text: 'Cancel',
                style: 'cancel'
            },
            {
                text: 'Switch',
                onPress: () => {
                    appSocket.emit('session_switch_permission', {
                        channel: channel,
                        waitlistId,
                        type: 'request'
                    })
                    tempStateRef.current.isToastOpen = false;
                }
            }
        ])
    }

    const _menus = [{
        type: 'header',
        label: 'Call Types',
    }, {
        label: 'Switch to Chat',
        icon: <ChatIcon w={16} c='#fff' />,
        onPress: () => {
            switchSessionModeRequestConfirmation('chat');
        }
    }, {
        disabled: !_permissions.canShareAudio,
        label: 'Switch to Audio',
        icon: <CallIcon w={16} c='#fff' />,
        onPress: () => {
            switchSessionModeRequestConfirmation('audio');
        }
    }, {
        disabled: !_permissions.canShareVideo,
        label: 'Switch to Video',
        icon: <VideoIcon w={16} c='#fff' />,
        onPress: () => {
            switchSessionModeRequestConfirmation('video');
        }
    }, {
        disabled: !_permissions.canAccessGallery,
        label: 'Gallery',
        icon: <GalleryIcon w={16} c='#fff' />,
        onPress: () => {
            setSelectedTool('Gallery');
            handleTabSwitch(0);
        }
    }, {
        type: 'header',
        label: 'Call Options',
    }, {
        disabled: !_permissions.canAccessEndCall,
        label: 'End Call',
        onPress: () => {

            // Check if we need to navigate to home first
            const isSession = temporaryData?.sessionDetails?.used_for === 'session';
            if (isSession) {
                appSocket.emit('on_going_session_activity', {
                    to: temporaryData.userDetails?._id,
                    type: 'session_reconnecting',
                    message: `The call was disconnected from the consultant's side. The system is reconnecting them now, and they will join within 60 seconds. Please wait. If the consultant doesn't join, your amount will be refunded. If you disconnect, the amount won't be refunded. If the consultant joins after 1 minute, an extra minute will be added to your session.`
                });
                reset('app', { screen: _appScreens.home });
            }

            appSocket.emit('end_call', { waitlistId, elapsedTime }, ({ message, success }) => {
                if (success) {

                } else {
                    // Show error if not already navigated away
                    if (!isSession) {
                        Alert.alert(message);
                    }
                }
            });

            audioVideoRef?.current?.cleanup();
        }
    }];

    const tryingMessageSending = () => {
        return new Promise((resolve) => {
            appSocket.emit('can_send_message', { waitlistId }, ({ canSend, message }) => {
                if (!canSend) {
                    Alert.alert(message);
                }
                resolve(Boolean(canSend));
            });
        });
    }

    useEffect(() => {
        initiateSocketConnection({
            uri: `${CHAT_SOCKET_URI}/chats`,
            currentUser: user,
            onConnect: connected => {
                setConnectedState(prev => ({ ...prev, chat: connected }))
                showToast('You are back online. You can now send messages again.');
            },
            onDisconnect: (reason) => {
                setConnectedState(prev => ({ ...prev, chat: false }))
                showToast('You are losing your connection. Please wait while we reconnect.');
            }
        })

        // Listener for network state changes
        const unsubscribe = NetInfo.addEventListener(state => {
            const chatSocket = getSocket(`${CHAT_SOCKET_URI}/chats`);

            // When internet is reconnected and socket exists but not connected
            if (state.isConnected && chatSocket && !chatSocket.connected) {
                chatSocket?.connect?.();
            }
        });

        appSocket.emit('get-blocked-chats-ranges', { waitlistId }, ({ success, data }) => {
            if (success) {
                setTemporaryData(prev => ({ ...prev, blockedRanges: (data?.length > 0) ? data : null }))
            }
        })

        // Get caller details immediately when component mounts
        if (waitlistId) {
            appSocket.emit('get-session-details', { waitlistId }, ({ success, data }) => {
                if (success && data) {
                    const { userDetails, consultantDetails, sessionDetails } = data;
                    setTemporaryData(prev => ({
                        ...prev,
                        sessionDetails: sessionDetails,
                        userDetails: userDetails,
                        consultantDetails: consultantDetails
                    }));

                    appSocket.emit('on_going_session_activity', {
                        to: userDetails?._id,
                        type: null,
                        message: null
                    });
                }
            });
        }

        return () => {
            keyboardDidShowListener.remove();
            keyboardDidHideListener.remove();
            unsubscribe();
        }
    }, [roomId, appSocket, waitlistId, callStatus])

    useEffect(() => {
        setCurrentChannel(channel);

        // Listen to appEventEmitter (for foreground)
        const handleCallEnded = () => {
            audioVideoRef?.current?.cleanup();

            // unmount the tracking
            unmountTrackNow();
        };

        appEventEmitter.on(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, handleCallEnded);

        // Also listen to DeviceEventEmitter (for background compatibility)
        // const deviceListener = DeviceEventEmitter.addListener(
        //     _EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED,
        //     handleCallEnded
        // );

        RNScreenshotPrevent.enabled(isFocused ? true : false);

        // Cleanup listeners
        return () => {
            appEventEmitter.removeListener(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, handleCallEnded);
            // deviceListener.remove();
        };
    }, [isFocused]);

    useEffect(() => {
        if (appSocket) {

            const handleSessionSwitchPermission = ({ type, channel }) => {
                if (type === 'request') {
                    if (currentChannel === channel || tempStateRef.current.isAleartOpen) {
                        return;
                    }
                    tempStateRef.current.isAleartOpen = true;
                    Alert.alert('User Requests', 'You have been requested to switch to ' + channel + ' call.', [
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
                            tempStateRef.current.isAleartOpen = false;
                        }
                    })
                } else if (type === 'accepted') {
                    setConnectedState(({ chat: false, audio: false, video: false, [channel]: true }))
                    setCurrentChannel(channel)
                    if (!tempStateRef.current.isToastOpen) {
                        showToast(`Call switched to ${channel}.`)
                        tempStateRef.current.isToastOpen = true;
                    }
                } else if (type === 'rejected') {
                    tempStateRef.current.isAleartOpen = false;
                    if (!tempStateRef.current.isToastOpen) {
                        showToast('The user has rejected your request to switch to ' + channel + ' call.')
                        tempStateRef.current.isToastOpen = true;
                    }
                    return;
                }
            }

            appSocket.on('listening_session_switch_permission', handleSessionSwitchPermission);

            // start tracking the session
            if (callStatus == 'progress') {
                startTrackNow({ waitlistId })
            }

            // Cleanup function to remove event listeners
            return () => {
                if (appSocket) {
                    appSocket.off('listening_session_switch_permission', handleSessionSwitchPermission);
                    unmountTrackNow();
                }
            };
        }
    }, [appSocket, waitlistId, currentChannel, callStatus])

    // Simple tab switching function
    const handleTabSwitch = (pageIndex) => {
        setActivePage(pageIndex);
    };

    // Listening for session activity
    const listeningSessionActivity = (type, session_state) => {
        setSessionActivity({ type, session_state })
    }

    const _isAudioEndless = (temporaryData?.sessionDetails?.coupon?.code == "5COINSPERMIN_99AUDIOENDLESS") && (temporaryData?.sessionDetails?.session_info?.mode == "audio")


    return (
        <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 40}
            enabled={true}
            // Add additional properties for better keyboard handling
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
        >
            <View style={{ flex: 1, position: 'relative' }}>
                <View style={{ zIndex: 999, position: 'relative', flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#c92f38', paddingTop: 44, paddingVertical: 16, paddingHorizontal: 22 }}>
                    <TouchableOpacity
                        style={{
                            padding: 12,
                            justifyContent: 'center',
                            alignItems: 'center',
                            width: 40,
                            height: 40,
                            zIndex: 999
                        }}
                        hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                        activeOpacity={0.5}
                        onPress={() => {
                            // Check if fromScreen is provided in route params
                            const fromScreen = route?.params?.fromScreen;

                            if (fromScreen) {
                                // Navigate back to the specific screen
                                navigate('app', { screen: fromScreen });
                            } else {
                                // Default behavior - go to home
                                navigate('app', { screen: _appScreens.home });
                            }

                            if (callStatus == 'progress') {
                                dispatch(updateIsCallRecieving({
                                    isCallRecieving: false,
                                    currentCallData: null,
                                    isCallOnGoing: {
                                        waitlistId: waitlistId,
                                        roomId: roomId,
                                        channel: currentChannel,
                                        callStatus: 'progress',
                                        permissions: {
                                            canShareFiles: true,
                                            canUserPost: permissions?.canUserPost,
                                            canShareAudio: permissions?.canShareAudio,
                                            canShareVideo: permissions?.canShareVideo,
                                            canAccessGallery: true,
                                            canAccessEndCall: true
                                        }
                                    }
                                }));
                            }
                        }}
                        onPressIn={() => console.log("BACK BUTTON PRESS IN")}
                        onPressOut={() => console.log("BACK BUTTON PRESS OUT")}
                    >
                        <LeftIcon c='#fff' w={24} />
                    </TouchableOpacity>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <ImageWithFallback uri={temporaryData.userDetails?.profileImage} />
                        <View>
                            <Text style={{ fontWeight: '500', color: '#fff' }}>
                                {temporaryData.userDetails?.name || 'Caller'}
                            </Text>
                            {callStatus === 'completed' && <Text style={{ color: '#fff' }}>Chat Ended</Text>}
                            {callStatus === 'not_started' && <Text style={{ color: '#fff' }}>Not Started</Text>}
                            {callStatus === 'progress' && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                <Timer seconds={remainingTime} isSpecialAudioEndless={_isAudioEndless} />
                                <Text key={sessionActivity?.session_state} style={{ color: '#fff', fontSize: 10, fontWeight: '400' }}>{((sessionActivity?.session_state == 'typing') ? 'Typing..' : (sessionActivity?.session_state == 'on_screen') ? 'Online' : (sessionActivity?.session_state == 'offline') ? 'Offline' : '')}</Text>
                            </View>}
                        </View>
                    </View>
                    <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 12, display: callStatus == 'progress' ? 'flex' : 'none' }}>
                        <QuickMenu menus={_menus} ref={quickMenuRef} Icon={<DropDownIcon w={30} c='#fff' />} />
                    </View>
                </View>
                {selectedTool && <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20, marginVertical: 10, paddingHorizontal: 14 }}>
                    <TouchableOpacity style={{ flex: 1 }} onPress={() => handleTabSwitch(0)}>
                        <Text style={{ fontSize: 16, textAlign: 'center', fontWeight: '500', borderBottomWidth: 4, borderBottomColor: (activePage == 0) ? '#C92F38' : '#000', color: (activePage == 0) ? '#C92F38' : '#000', paddingBottom: 5 }}>{selectedTool}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={{ flex: 1 }} onPress={() => handleTabSwitch(1)}>
                        <Text style={{ fontSize: 16, textAlign: 'center', fontWeight: '500', borderBottomWidth: 4, borderBottomColor: (activePage == 1) ? '#C92F38' : '#000', color: (activePage == 1) ? '#C92F38' : '#000', paddingBottom: 5 }}>Consultation</Text>
                    </TouchableOpacity>
                </View>}
                {callStatus == 'completed' && (Number(remainingTime) > 0) && (isCallOnGoing === null) && <View
                    key={`${roomId}-${waitlistId}-${callStatus}`}
                    style={{
                        backgroundColor: '#fff',
                        padding: 16,
                        justifyContent: 'center',
                        gap: 10
                    }}>
                    <Text style={{ fontSize: 18, fontWeight: '600', color: '#c92f38', marginBottom: 6 }}>
                        Call Ended But Still You Have <Timer seconds={remainingTime} style={{ fontSize: 20, color: '#c92f38', fontWeight: '500' }} />
                    </Text>
                    <Text style={{ fontSize: 14, color: '#c92f38' }}>
                        You can send up to 3 messages within 4 hours after the call has ended.
                    </Text>
                </View>}

                {callStatus == 'progress' &&
                    (elapsedTime <= 300) &&
                    (temporaryData?.sessionDetails?.coupon?.code == "CONSULTATION@5" || temporaryData?.sessionDetails?.coupon?.code == "FREE5MINUTES")
                    && <InfoHelperMarquee
                        timer={elapsedTime}
                        isActive={true}
                    />}

                {/* Persistent rendering - all components stay mounted, only visibility changes */}
                <View style={{ flex: 1, position: 'relative' }}>
                    {/* Tools Tab - Always mounted but conditionally visible */}
                    <View style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        paddingHorizontal: 12,
                        opacity: activePage === 0 ? 1 : 0,
                        pointerEvents: activePage === 0 ? 'auto' : 'none'
                    }}>
                        {selectedTool === 'Summaries' && <ThreadAllPreviousSummariesJSX
                            roomId={roomId}
                        />}
                        {selectedTool === 'Quick Notes' && <QuickNotesJSX />}
                        {selectedTool === 'Gallery' && <GalleryJSX
                            roomId={roomId}
                        />}
                        {selectedTool === 'Details' && <SessionDetailsJSX
                            userDetails={temporaryData?.userDetails}
                            sessionDetails={temporaryData?.sessionDetails}
                            roomId={roomId}
                        />}

                        <OnlyForKundaliTool
                            isActive={selectedTool === 'Kundali'}
                            uri={
                                (() => {
                                    try {
                                        return getKundaliURL(temporaryData?.sessionDetails?.request_form);
                                    } catch (e) {
                                        return `${WEBSITE_URL}/kundali`;
                                    }
                                })()
                            }
                        />




                        {selectedTool === 'Create Kundali' && <ToolsWebview
                            uri={`${WEBSITE_URL}/tools/create-kundali`}
                        />}
                        {selectedTool === 'Panchang' && <ToolsWebview
                            uri={`${WEBSITE_URL}/tools/panchang`}
                        />}
                        {selectedTool === 'Matching' && <ToolsWebview
                            uri={`${WEBSITE_URL}/tools/create-kundali/kundali-matchmaking`}
                        />}
                        {selectedTool === 'Name Numerology' && <ToolsWebview
                            uri={`${WEBSITE_URL}/tools/name-numerology-calculator`}
                        />}
                        {selectedTool === 'DOB Calculator' && <ToolsWebview
                            uri={`${WEBSITE_URL}/tools/numerology-calculator`}
                        />}
                        {selectedTool === 'Tarot Shuffle' && <ToolsWebview
                            uri={`${WEBSITE_URL}/tools/yes-or-no-tarot`}
                        />}
                        {selectedTool === 'Lo Shu Grid' && <ToolsWebview
                            uri={`${WEBSITE_URL}/tools/lo-shu-grid-calculator`}
                        />}
                    </View>

                    {/* Consultation Tab - Always mounted but conditionally visible */}
                    <View style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        opacity: activePage === 1 ? 1 : 0,
                        pointerEvents: activePage === 1 ? 'auto' : 'none'
                    }}>
                        <View style={{ flex: 1, display: currentChannel === 'chat' ? 'flex' : 'none' }}>
                            <ChatContainer
                                isOnScreen={isFocused}
                                isViewingTools={activePage === 0}
                                key={`${currentChannel}-${roomId}`}
                                callStatus={callStatus}
                                {...(callStatus !== 'progress' ? {
                                    tryingMessageSending
                                } : {})}
                                currentUser={{
                                    _id: user._id,
                                    name: user.accountName,
                                    photo: user.profileImage
                                }}
                                blockedRanges={temporaryData.blockedRanges}
                                threadId={roomId}
                                isConnected={connectedState.chat}
                                permissions={{
                                    ..._permissions,
                                    ..._updatedPermissions
                                }}
                                selectTool={_tool => {
                                    setSelectedTool(_tool)
                                    handleTabSwitch(0)
                                }}
                                waitlistId={waitlistId}
                                sessionDetails={temporaryData.sessionDetails}
                                sessionActivity={listeningSessionActivity}
                            />
                        </View>

                        <View style={{ flex: 1, display: currentChannel !== 'chat' ? 'flex' : 'none' }}>
                            <VideoContainer
                                ref={audioVideoRef}
                                roomId={roomId}
                                callType={currentChannel === 'chat' ? null : currentChannel}
                                hasUsedCall={(connectedState.audio || connectedState.video)}
                                userDetails={temporaryData.userDetails}
                                selectTool={_tool => {
                                    setSelectedTool(_tool)
                                    handleTabSwitch(0)
                                }}
                                actionHandlers={actionHandlers}
                            />
                        </View>
                    </View>
                </View>
            </View>
        </KeyboardAvoidingView>
    )
} 