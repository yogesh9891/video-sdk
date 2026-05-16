import React, { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import {
    View,
    Text,
    Image,
    TextInput,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Dimensions,
    Platform,
    Pressable,
    ImageBackground,
    Linking,
    ToastAndroid,
    KeyboardAvoidingView,
    Keyboard,
    Alert,
    Button,
    InteractionManager,
    AppState
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { GestureHandlerRootView, PanGestureHandler } from 'react-native-gesture-handler';
import Animated, {
    useAnimatedGestureHandler,
    useAnimatedStyle,
    withSpring,
    useSharedValue,
    runOnJS,
    withRepeat,
    withTiming,
    interpolate
} from 'react-native-reanimated';

import { useAudioRecorder } from '../../../hooks/useAudioRecorder';
import { useReplyMessage } from '../../../hooks/useReplyMessage';
import { PlayIcon, PauseIcon, AttachIcon, MicIcon, SendIcon, TickIcon, CrossIcon, CameraIcon, GalleryIcon, BackwardIcon, ToolsIcon2, CrossIcon2, MicIcon2, SeenDeliveredTickIcon } from '../../../utils/icons';
import { useModal } from '../../../hooks/useModal';
import { _seedMessages } from './seed-data';
import RenderHTML from 'react-native-render-html';
import { getSocket } from '../../../utils/socket-connections';
import { getFormattedDate, playSound } from '../../../utils/functions/commons';
import { CHAT_SOCKET_URI } from '../../../utils/constant';
import axios from 'axios';
import { uploadAudioToServer } from '../../../utils/functions/fs-ops';
import { PollShow, PollTool, ToolMenu } from '../../commons';
import IMAGES from '../../../constants/Images';
import { SafeAreaView } from 'react-native-safe-area-context';
import { responsiveHeight } from 'react-native-responsive-dimensions';
import { showToast } from '../../../utils/commons';
import AudioMeter from './audio-meter';
import NetInfo from "@react-native-community/netinfo"

const { width, height } = Dimensions.get('window');

const ChatContainer = forwardRef(({
    currentUser,
    consultantDetails,
    threadId,
    isConnected,
    communityId,
    permissions,
    isCommunity,
    tryingMessageSending,
    waitlistId,
    isOnScreen,
    hideCompleteInputBox = false,
    sessionActivity
}, ref) => {

    const scrollRef = useRef(null);
    const isLoading = useRef(false);
    const _socketRef = useRef(null);
    const textInputRef = useRef(null);

    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState([]);
    const [showFixedBar, setShowFixedBar] = useState(true);
    const [keyboardHeight, setKeyboardHeight] = useState(0);
    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
    const { replyTo, handleGestureEvent, clearReply } = useReplyMessage();
    const [_tempData, openModal, closeModal, ModalWrapper] = useModal();
    const [isGalleryMenuOpen, setIsGalleryMenuOpen] = useState(false);
    const [activeReactionKey, setActiveReactionKey] = useState(null);
    const [userLastMessageSeen, setUserLastMessageSeen] = useState(null);


    const [toolMenu, setToolMenu] = useState({
        isOpen: false,
    });
    const [chatStates, setChatStates] = useState({
        isRefreshing: false,
        page: 2,
        isInitialLoad: true,
    });

    // Expose methods to parent component
    useImperativeHandle(ref, () => ({
        dismissKeyboard: () => {
            Keyboard.dismiss();
            if (textInputRef.current) {
                textInputRef.current.blur();
            }
        },
        sharePhotoFromGallery: () => {
            handleImagePicker({
                notToOpenGallery: false
            })
        }
    }));

    useEffect(() => {
        const timeouts = [];

        const scrollToBottom = () => {
            // Let layout settle; avoids guessing a delay
            InteractionManager.runAfterInteractions(() => {
                scrollRef.current?.scrollToEnd({ animated: true });
            });
        };

        const onShow = (e) => {
            setKeyboardHeight(e.endCoordinates?.height ?? 0);
            setIsKeyboardVisible(true);
            scrollToBottom();
        };

        const onHide = () => {
            setKeyboardHeight(0);
            setIsKeyboardVisible(false);
            // Optional: only if you want to keep the latest messages in view
            scrollToBottom();
        };

        // Use platform-specific keyboard events
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

        const showSub = Keyboard.addListener(showEvent, onShow);
        const hideSub = Keyboard.addListener(hideEvent, onHide);

        return () => {
            showSub.remove();
            hideSub.remove();
            timeouts.forEach(clearTimeout);
        };
    }, []);


    const onRefresh = React.useCallback(async () => {
        setChatStates(e => ({ ...e, isRefreshing: true }));
        try {
            if (_socketRef.current) {
                _socketRef.current.emit('fetch-previous-chats-update-status', {
                    threadId: threadId,
                    ...(communityId && { communityId: communityId }),
                    page: chatStates.page,
                }, ({ success, chats }) => {
                    if (success && chats && chats.length > 0) {
                        setChatStates(e => ({ ...e, page: e.page + 1 }));
                        setMessages(chats?.reverse());
                    }
                    setChatStates(e => ({ ...e, isRefreshing: false }));
                });
            } else {
                setChatStates(e => ({ ...e, isRefreshing: false }));
            }
        } catch (error) {
            setChatStates(e => ({ ...e, isRefreshing: false }));
        }
    }, [threadId, communityId, chatStates.page]);

    const handleImagePress = (imageUrl) => {
        openModal({ type: 'IMAGE', data: imageUrl });
    };

    const handleToolSelect = (tool) => {
        setToolMenu(e => ({ ...e, isOpen: false }));
        openModal({
            type: 'tool',
            data: {
                tool: tool
            }
        });
    };

    const {
        isRecording,
        currentAudioTime,
        startRecording,
        stopRecording,
        togglePauseRecording,
        handlePlayAudio,
        metering
    } = useAudioRecorder(
        async (audioUri) => {
            const cdnUrl = await uploadAudioToServer(audioUri);

            const _newMessage = {
                threadId: threadId,
                communityId: null, // Can be populated if needed
                from: {
                    id: currentUser._id,
                    name: currentUser.name,
                    profileImg: currentUser.profileImage
                },
                content: '', // Empty for image messages
                type: 'audio', // Setting type to image
                replyTo: null, // No reply for this message
                metadata: {
                    filename: 'audio.mp4',
                    mimetype: 'audio/mp4',
                    fileUrl: cdnUrl
                }
            };

            _socketRef.current.emit('send-message',
                { message: _newMessage },
                ({ newMessage, lastSeenOfUser }) => {
                    setMessages(_prev => [..._prev, newMessage]);
                    setMessage('');
                    clearReply();
                });

        },
        { openModal, closeModal } // Pass modal controls
    );

    // Add send message functionality
    const handleSendMessage = async (type = 'message', metadata = null, specialType = null) => {
        if (!message.trim() && !specialType) return;

        if (isLoading.current) return;

        try {

            isLoading.current = true;
            if (tryingMessageSending) {
                const _canSend = await tryingMessageSending();
                isLoading.current = false;
                if (!_canSend) return;
            }

            const _newMessage = {
                threadId: threadId,
                from: {
                    id: currentUser._id,
                    name: currentUser.name,
                    profileImg: currentUser.profileImage
                },
                content: message.trim(),
                type: type,
                metadata,
                ...(replyTo && { replyTo: replyTo._id }),
                ...(communityId && { communityId: communityId }),
                ...(specialType && { specialType: specialType })
            };

            const socket = _socketRef.current;
            if (!socket || !socket.connected) {
                showToast('You are offline. Please wait while we reconnect.');
                // Try to reconnect if socket exists but not connected
                if (socket && !socket.connected) {
                    socket.connect();
                }
                return;
            }

            socket.emit('send-message',
                { message: _newMessage },
                ({ newMessage, lastSeenOfUser }) => {
                    setMessages(_prev => [..._prev, newMessage]);
                    setMessage('');
                    clearReply();
                });
        } catch (error) {
            console.log(error);
        } finally {
            isLoading.current = false;
        }
    };

    const handleImagePicker = async ({ notToOpenGallery = true }) => {
        try {
            if (notToOpenGallery) {
                setIsGalleryMenuOpen(true);
            }
            const options = {
                mediaType: 'photo',
                quality: 1,
                includeBase64: false,
            };
            const response = await launchImageLibrary(options);
            if (response.didCancel) {
                return;
            }

            if (response.error) {
                console.error('ImagePicker Error: ', response.error);
                return;
            }

            const imageUri = response.assets[0].uri;
            const imageType = response.assets[0].type;
            const imageName = response.assets[0].fileName || 'image.jpg';

            // Create form data for upload
            const formData = new FormData();
            formData.append('file', {
                uri: imageUri,
                type: imageType,
                name: imageName
            });
            formData.append('type', 'chats');
            const { data } = await axios.post(
                `${CHAT_SOCKET_URI}/api/chats/upload`,
                formData,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            );

            if (!data.success) {
                // console.log('Image upload failed:', data.message);
                return;
            }

            const fileUri = data.data.fileUrl;

            const _newMessage = {
                threadId: threadId,
                communityId: '', // Can be populated if needed
                from: {
                    id: currentUser._id,
                    name: currentUser.name,
                    profileImg: currentUser.profileImage
                },
                content: '', // Empty for image messages
                type: 'image', // Setting type to image
                replyTo: null, // No reply for this message
                metadata: {
                    filename: imageName,
                    mimetype: imageType,
                    fileUrl: fileUri
                }
            };

            _socketRef.current.emit('send-message',
                { message: _newMessage },
                ({ newMessage, lastSeenOfUser }) => {
                    console.log("send-message=============", newMessage)
                    setMessages(_prev => [..._prev, newMessage]);
                    setMessage('');
                    clearReply();
                });
        } catch (error) {
            console.log(error);
        }
    };

    const handleCameraCapture = async () => {
        try {
            // setIsGalleryMenuOpen(true);
            const options = {
                mediaType: 'photo',
                quality: 1,
                includeBase64: false,
                saveToPhotos: true,
            };

            const response = await launchCamera(options);
            if (response.didCancel) {
                return;
            }

            if (response.error) {
                console.error('Camera Error: ', response.error);
                return;
            }

            const imageUri = response.assets[0].uri;
            const imageType = response.assets[0].type;
            const imageName = response.assets[0].fileName || 'camera_image.jpg';

            // Create form data for upload
            const formData = new FormData();
            formData.append('file', {
                uri: imageUri,
                type: imageType,
                name: imageName
            });
            formData.append('type', 'chats');
            const { data } = await axios.post(
                `${CHAT_SOCKET_URI}/api/chats/upload`,
                formData,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            );

            if (!data.success) {
                // console.log('Image upload failed:', data.message);
                return;
            }

            const fileUri = data.data.fileUrl;

            const _newMessage = {
                threadId: threadId,
                communityId: '', // Can be populated if needed
                from: {
                    id: currentUser._id,
                    name: currentUser.name,
                    profileImg: currentUser.profileImage
                },
                content: '', // Empty for image messages
                type: 'image', // Setting type to image
                replyTo: null, // No reply for this message
                metadata: {
                    filename: imageName,
                    mimetype: imageType,
                    fileUrl: fileUri
                }
            };

            _socketRef.current.emit('send-message',
                { message: _newMessage },
                ({ newMessage, lastSeenOfUser }) => {
                    setMessages(_prev => [..._prev, newMessage]);
                    setMessage('');
                    clearReply();
                });
        } catch (error) {
            console.log(error);
        }
    };

    const handleMessageAudioPlay = async (messageId) => {
        const message = messages.find(m => m._id === messageId);
        if (!message) return;

        // Stop any currently playing audio in other messages
        const updatedMessages = messages.map(msg => {
            if (msg.type === 'audio' && msg?.audio?.isPlaying) {
                return { ...msg, audio: { ...msg.audio, isPlaying: false } };
            }
            return msg;
        });
        setMessages(updatedMessages);

        // Play the selected audio
        await handlePlayAudio(
            message?.metadata?.fileUrl,
            (isPlaying) => {
                setMessages(prevMessages =>
                    prevMessages.map(msg => {
                        if (msg._id === messageId && msg.type === 'audio') {
                            return { ...msg, audio: { ...msg.audio, isPlaying } };
                        }
                        return msg;
                    })
                );
            },
            (currentTime) => {
                // Optional: Update UI with current playback time if needed
            }
        );
    };

    const deleteAction = (messageId, action) => {
        return new Promise((resolve, reject) => {
            _socketRef.current.emit('message-action', {
                messageId,
                threadId,
                action: 'delete',
                actionValues: { byMe: action === 'me', forAll: action === 'all' }
            }, ({ success, message }) => {
                if (success) {
                    ToastAndroid.show(message, ToastAndroid.SHORT);
                    setActiveReactionKey(null);
                    resolve(true);
                } else {
                    ToastAndroid.show(message, ToastAndroid.SHORT);
                    resolve(false);
                }
            });
        })
    }

    const renderMessage = ({ item }) => {
        const isMyMessage = item.from.id === currentUser._id;

        // Calculate message status based on userLastMessageSeen
        let messageStatus = 'sent';
        if (userLastMessageSeen && item.createdAt) {
            const lastSeenDate = new Date(userLastMessageSeen);
            const messageDate = new Date(item.createdAt);
            messageStatus = lastSeenDate >= messageDate ? 'seen' : 'delivered';
        }

        return (
            <MessageItem
                currentUser={currentUser}
                item={item}
                messageStatus={messageStatus}
                onGesture={handleGestureEvent}
                isMyMessage={isMyMessage}
                onAudioPlay={handleMessageAudioPlay}
                onImagePress={handleImagePress}
                scrollRef={scrollRef}
                messages={messages}
                activeReactionKey={activeReactionKey}
                setActiveReactionKey={setActiveReactionKey}
                deleteAction={deleteAction}
            />
        );
    };

    useEffect(() => {
        const socket = getSocket(`${CHAT_SOCKET_URI}/chats`);
        if (socket && isConnected) {
            _socketRef.current = socket;
            socket.emit('fetch-previous-chats-update-status', {
                threadId: threadId,
                ...(communityId && { communityId: communityId }),
                page: 1
            }, ({ success, chats, lastUsersScreenStatus }) => {
                if (success) {
                    setMessages(chats?.reverse());
                    if (chatStates.isInitialLoad) {
                        setChatStates(prev => ({ ...prev, isInitialLoad: false }));
                        setTimeout(() => {
                            scrollRef.current?.scrollToEnd({ animated: true });
                        }, 3000);
                    }

                    if (lastUsersScreenStatus) {
                        const _otherUser = lastUsersScreenStatus?.users?.find(e => e.id !== currentUser?._id);
                        setUserLastMessageSeen(_otherUser?.lastSeen);
                    }
                } else {
                    console.log('error fetching previous chats');
                }
            });

            const handleNewMessage = (newMessage) => {
                playSound('notification.mp3')
                if (communityId) {
                    if (newMessage.communityId == communityId) {
                        setMessages(prev => {
                            const messageExists = prev.some(msg => msg._id === newMessage._id);
                            if (messageExists) {
                                console.log("Message already exists, skipping duplicate");
                                return prev;
                            }
                            return [...prev, newMessage];
                        });
                        scrollRef.current?.scrollToEnd({ animated: true });
                    }
                } else {
                    if (newMessage.threadId == threadId) {
                        if (newMessage.type == 'audio') {
                            console.log("newMessageaudio=============", newMessage)
                            setTimeout(() => {
                                setMessages(prev => {
                                    const messageExists = prev.some(msg => msg._id === newMessage._id);
                                    if (messageExists) {
                                        console.log("Message already exists, skipping duplicate");
                                        return prev;
                                    }
                                    return [...prev, newMessage];
                                });
                            }, 500);
                        } else {
                            setMessages(prev => {
                                const messageExists = prev.some(msg => msg._id === newMessage._id);
                                if (messageExists) {
                                    console.log("Message already exists, skipping duplicate");
                                    return prev;
                                }
                                return [...prev, newMessage];
                            });
                            setTimeout(() => {
                                scrollRef.current?.scrollToEnd({ animated: true });
                            }, 1000);
                        }
                    }
                }
            };

            socket.on('new-message', handleNewMessage);

            socket.on('session-activity', ({ type, session_state }) => {
                sessionActivity(type, session_state)
            })

            socket.on('message-last-seen', ({ threadId: receivedThreadId, lastSeen }) => {
                if (receivedThreadId === threadId) {
                    setUserLastMessageSeen(lastSeen)
                } else {
                    console.log("Thread IDs don't match, ignoring event")
                }
            })
        }

        NetInfo.addEventListener(state => {
            if (state.isConnected && _socketRef.current && !_socketRef.current.connected) {
                _socketRef.current?.connect?.();
            } else {
                _socketRef.current?.emit('session-activity', {
                    type: 'session_activity',
                    session_state: 'offline',
                    toSendSocketID: consultantDetails?._id
                });
            }
        });

    }, [isConnected, threadId, waitlistId, communityId]);

    // Close gallery menu when clicking outside
    useEffect(() => {
        const handleClickOutside = () => {
            if (isGalleryMenuOpen) {
                setIsGalleryMenuOpen(false);
            }
        };

        // Add event listener for clicks outside
        const subscription = Keyboard.addListener('keyboardDidHide', handleClickOutside);

        return () => {
            subscription?.remove();
        };
    }, [isGalleryMenuOpen]);

    useEffect(() => {
        let appState = AppState.currentState;

        const sendAvailability = (customState = null) => {
            const session_state = customState
                ? customState
                : isKeyboardVisible
                    ? 'typing'
                    : isOnScreen
                        ? 'on_screen'
                        : 'off_screen';

            if (_socketRef.current && isConnected) {
                _socketRef.current.emit('session-activity', {
                    type: 'session_activity',
                    session_state,
                    toSendSocketID: consultantDetails?._id
                });
            }
        };

        // Initial send
        sendAvailability();

        if (_socketRef.current && isConnected && isOnScreen) {
            _socketRef.current.emit('message-last-seen', {
                threadId: threadId,
                toSendSocketID: consultantDetails?._id
            });
        }

        // Listen for app state changes to handle "off_screen" when app goes to background
        const handleAppStateChange = (nextAppState) => {
            if (
                appState.match(/active/) &&
                nextAppState.match(/inactive|background/)
            ) {
                // App is going to background
                sendAvailability('off_screen');
            } else if (
                appState.match(/inactive|background/) &&
                nextAppState === 'active'
            ) {
                // App is coming to foreground, recalculate state
                sendAvailability();
            }
            appState = nextAppState;
        };

        const subscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            subscription?.remove?.();
        };
    }, [isConnected, threadId, isOnScreen, isKeyboardVisible, consultantDetails?._id]);

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardAvoidingView
                behavior="padding"
                keyboardVerticalOffset={responsiveHeight(isCommunity ? 6 : 12)}
                enabled={true}
                style={{ flex: 1 }}
            >
                <View style={styles.container}>
                    <ImageBackground
                        source={{ uri: 'https://firebasestorage.googleapis.com/v0/b/occult-science-vedicmeet.appspot.com/o/apps%2Fassests%2FCustomerSupportChatImageBackground.jpg?alt=media' }}
                        style={styles.backgroundImage}
                    >
                        {isCommunity && showFixedBar && (
                            <View style={styles.fixedBar}>
                                <Text style={styles.fixedBarText}>Chat anonymously with other users who face similar problems as you</Text>
                                <TouchableOpacity
                                    onPress={() => setShowFixedBar(false)}>
                                    <CrossIcon w={24} c="#000" />
                                </TouchableOpacity>
                            </View>
                        )}

                        <ModalWrapper
                            extraStyles={
                                _tempData?.type === 'AUDIO'
                                    ? {
                                        padding: 0,
                                        flexDirection: 'column',
                                        justifyContent: 'flex-end',
                                        backgroundColor: 'red'
                                    }
                                    : _tempData?.type === 'tool'
                                        ? {
                                            height: '100%',
                                            width: '100%',
                                            backgroundColor: 'rgba(255,255,255,0.9)'
                                        }
                                        : {}
                            }
                        >
                            {_tempData?.type === 'IMAGE' && <SafeAreaView>
                                <Image
                                    source={{ uri: _tempData.data }}
                                    style={{ width: '100%', height: '100%', resizeMode: 'contain' }}
                                />
                                <TouchableOpacity
                                    style={{ position: 'absolute', top: 40, right: 20 }}
                                    onPress={() => closeModal()}
                                >
                                    <Text style={{ color: '#000', fontSize: 24 }}>CLOSE</Text>
                                </TouchableOpacity>
                            </SafeAreaView>}
                            {_tempData?.type === 'tool' && <>
                                <TouchableOpacity
                                    style={{ position: 'absolute', top: 20, right: 20 }}
                                    onPress={() => closeModal()}
                                >
                                    <Text style={{ color: '#000', fontSize: 16, fontWeight: '500' }}>DISCARD</Text>
                                </TouchableOpacity>

                                {_tempData?.data?.tool == 'Poll' && <>
                                    <PollTool
                                        onSubmit={(data) => {
                                            handleSendMessage('poll', null, data);
                                            closeModal();
                                        }}
                                        onClose={() => closeModal()}
                                    />
                                </>}

                            </>}
                        </ModalWrapper>
                        <FlatList
                            ref={scrollRef}
                            data={messages}
                            renderItem={renderMessage}
                            keyExtractor={item => item._id}
                            contentContainerStyle={[styles.messagesList, { paddingBottom: isKeyboardVisible ? 20 : 0 }]}
                            stickyHeaderHiddenOnScroll={false}
                            onContentSizeChange={() => {
                                if (isKeyboardVisible) {
                                    setTimeout(() => {
                                        scrollRef.current?.scrollToEnd({ animated: true });
                                    }, 50);
                                } else {
                                    scrollRef.current?.scrollToEnd({ animated: true });
                                }

                                // send other user message last seen from this user
                                if (_socketRef.current && isConnected && isOnScreen) {
                                    _socketRef.current.emit('message-last-seen', {
                                        threadId: threadId,
                                        toSendSocketID: consultantDetails?._id
                                    });
                                }
                            }}
                            onLayout={() => scrollRef.current?.scrollToEnd({ animated: true })}
                            scrollEventThrottle={16}
                            simultaneousHandlers={scrollRef}
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                            refreshing={chatStates.isRefreshing}
                            onRefresh={onRefresh}
                            removeClippedSubviews={false}
                            maintainVisibleContentPosition={{
                                minIndexForVisible: 0,
                                autoscrollToTopThreshold: 10
                            }}
                        />
                        {replyTo && (
                            <View style={styles.replyPreview}>
                                <View style={styles.replyPreviewContent}>
                                    <Text style={styles.replyPreviewSender}>
                                        Reply to {replyTo.from.name}
                                    </Text>
                                    <Text style={styles.replyPreviewMessage} numberOfLines={1}>
                                        {replyTo.type == 'message' ? replyTo.content : (replyTo.type == 'html' ? 'post' : 'file')}
                                    </Text>
                                </View>
                                <TouchableOpacity style={{
                                    position: 'absolute', top: 0, right: 0, bottom: 0, width: 60, justifyContent: 'center', alignItems: 'center'
                                }} onPress={clearReply}>
                                    <CrossIcon w={34} c="#697565" />
                                </TouchableOpacity>
                            </View>
                        )}

                        {!hideCompleteInputBox && <View style={[styles.inputContainer, { paddingBottom: isKeyboardVisible ? 10 : (Platform.OS === 'ios' ? 18 : 10) }]}>
                            {isRecording ? <View style={styles.inputContainer3}>
                                <View style={{ flexDirection: 'row', gap: 24, alignItems: 'center', paddingHorizontal: 24 }}>
                                    <AudioMeter
                                        level={metering}
                                        isActive={isRecording}
                                    />
                                    <Text style={{ color: '#fff', fontWeight: '600' }}>Recording...</Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginRight: 8 }}>
                                    <TouchableOpacity
                                        style={{ backgroundColor: '#fff', borderRadius: 100, padding: 4 }}
                                        onPress={() => stopRecording({ send: false })}
                                    >
                                        <CrossIcon2 />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={{ backgroundColor: '#4CAF50', borderRadius: 100, padding: 4 }}
                                        onPress={() => stopRecording({ send: true })}
                                    >
                                        <SendIcon name="send" w={28} color="#fff" />
                                    </TouchableOpacity>
                                </View>
                            </View> : <>
                                {permissions?.isQuickToolsAccessible && <TouchableOpacity
                                    onPress={() => setToolMenu(e => ({ ...e, isOpen: !e?.isOpen }))}
                                    style={styles.attachButton}>
                                    <Image source={IMAGES.ATTACH_FILE} style={styles.attachIcon} resizeMode="contain" />
                                </TouchableOpacity>}
                                <View style={[styles.inputContainer2, { paddingBottom: Platform.OS === 'ios' ? 10 : 10 }]}>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Your message"
                                        placeholderTextColor="#6B7280"
                                        value={message}
                                        onChangeText={setMessage}
                                        multiline
                                        ref={textInputRef}
                                        onFocus={() => {
                                            setTimeout(() => {
                                                scrollRef.current?.scrollToEnd({ animated: true });
                                            }, 150);
                                        }}
                                        onContentSizeChange={() => {
                                            if (isKeyboardVisible) {
                                                setTimeout(() => {
                                                    scrollRef.current?.scrollToEnd({ animated: true });
                                                }, 50);
                                            }
                                        }}
                                        onBlur={() => {
                                            // Scroll to bottom when input loses focus
                                            setTimeout(() => {
                                                scrollRef.current?.scrollToEnd({ animated: true });
                                            }, 50);
                                        }}
                                    />
                                </View>
                                {permissions?.canShareFiles && <View
                                    style={{ position: 'relative' }}>
                                    <TouchableOpacity
                                        onPress={() => {
                                            // setIsGalleryMenuOpen(false);
                                            handleCameraCapture();
                                        }}
                                        style={[styles.micButton, { backgroundColor: '#FFFFFF' }]}
                                        activeOpacity={0.7}
                                    >
                                        <CameraIcon w={28} c="#000" />
                                    </TouchableOpacity>

                                    {isGalleryMenuOpen && (
                                        <View style={styles.galleryMenu}>
                                            <TouchableOpacity
                                                style={styles.galleryMenuItem}
                                                onPress={() => {
                                                    setIsGalleryMenuOpen(false);
                                                    handleCameraCapture();
                                                }}
                                            >
                                                <CameraIcon w={24} />
                                                <Text style={styles.galleryMenuText}>Camera</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={styles.galleryMenuItem}
                                                onPress={() => {
                                                    setIsGalleryMenuOpen(false);
                                                    handleImagePicker();
                                                }}
                                            >
                                                <GalleryIcon w={24} />
                                                <Text style={styles.galleryMenuText}>Gallery</Text>
                                            </TouchableOpacity>
                                        </View>)}
                                </View>}
                                <TouchableOpacity style={
                                    {
                                        padding: 12, // Increased from 9 to 12
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        borderWidth: 1,
                                        backgroundColor: '#fff',
                                        borderColor: '#000',
                                        borderRadius: 100,
                                        marginRight: 8
                                    }
                                } onPress={async () => {
                                    if (!permissions?.canUserPost) {
                                        ToastAndroid.show('You are not allowed to post!', ToastAndroid.SHORT);
                                        return;
                                    }

                                    if (!permissions?.canShareAudio && message?.trim()?.length == 0) {
                                        ToastAndroid.show('Please enter a message!', ToastAndroid.SHORT);
                                        return;
                                    }

                                    if (message?.trim()?.length == 0) {
                                        if (isRecording) {
                                            stopRecording({ send: true });
                                            return;
                                        }
                                        await startRecording();
                                    } else {
                                        if (isRecording) {
                                            stopRecording({ send: true });
                                            return;
                                        }

                                        if (message?.trim()?.length > 0) {
                                            const _regexCheck = /(\b[\w\.-]+@[\w\.-]+\.\w{2,4}\b)|(\b(?:\+\d{1,3}[-. ]?)?\d{10}\b)/g.test(message);
                                            if (_regexCheck) {
                                                showToast('Message cannot contain email or phone number!');
                                                return;
                                            }
                                            handleSendMessage();
                                        } else {
                                            console.log('no message')
                                        }
                                    }
                                }}>
                                    {permissions?.canShareAudio ? <>
                                        {(message?.trim()?.length > 0) ?
                                            <SendIcon name="send" w={18} color={"#fff"} /> :
                                            <MicIcon2 w={18} />}
                                    </> : <>
                                        {permissions?.canUserPost && <SendIcon name="send" w={18} color={"#fff"} />}
                                    </>}
                                </TouchableOpacity>
                            </>}
                        </View>}
                    </ImageBackground>
                </View>
            </KeyboardAvoidingView>
            {toolMenu?.isOpen && <ToolMenu onSelectTool={handleToolSelect} />}
        </GestureHandlerRootView >
    );
});

const MessageItem = ({
    currentUser,
    item,
    messageStatus,
    onGesture,
    isMyMessage,
    onAudioPlay,
    onImagePress,
    scrollRef,
    messages,
    activeReactionKey,
    setActiveReactionKey,
    deleteAction
}) => {
    const [_tempState, set_tempState] = useState({
        isDeletedByMe: false,
        isDeletedForAll: false,
    });
    const translateX = useSharedValue(0);
    const gestureHandler = useAnimatedGestureHandler({
        onStart: () => {
            translateX.value = 0;
        },
        onActive: (event) => {
            // Only activate horizontal drag
            if (Math.abs(event.translationY) < Math.abs(event.translationX)) {
                translateX.value = Math.max(Math.min(event.translationX, 0), 100);
                if (event.translationX < 50) {
                    runOnJS(onGesture)(event, item);
                }
            }
        },
        onEnd: () => {
            translateX.value = withSpring(0, {
                damping: 15,
                stiffness: 150
            });
        },
    });

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.value }],
    }));

    const replyIndicatorStyle = useAnimatedStyle(() => {
        const opacity = Math.min(Math.abs(translateX.value) / 50, 1);
        return {
            opacity,
            transform: [{ translateX: withSpring(translateX.value < 50 ? 0 : 40) }],
        };
    });

    const handleReplyPress = () => {
        if (!item.replyTo) return;

        const originalMessageIndex = messages.findIndex(msg => msg._id === item.replyTo);
        if (originalMessageIndex !== -1) {
            scrollRef.current?.scrollToIndex({
                index: originalMessageIndex,
                animated: true,
                viewPosition: 1.5 // Centers the message in the viewport
            });
        }
    };

    const repliedMessage = messages.find(msg => msg._id === item.replyTo);

    return (
        <View style={[
            styles.messageWrapper,

        ]}>
            {item?.from.id == '000000000000000000000000' && item.metaEditor?.html?.includes('User Details') && <View
                style={{ backgroundColor: '#c92f38', padding: 10, borderRadius: 4, marginBottom: 10, marginHorizontal: 40, alignSelf: 'center' }}>
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>New Session Request</Text>
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>Request On : {new Date(item?.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })} @{new Date(item?.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</Text>
                {/* <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>Request By : {item?.from.name}</Text> */}
            </View>}
            <View style={[styles.messageWrapperActive, activeReactionKey == item?._id ? { backgroundColor: 'rgba(0, 0, 0, 0.05)' } : {}]}>

                <Animated.View style={[styles.replyIndicator, replyIndicatorStyle]}>
                    <Text style={styles.replyIndicatorText}>Reply</Text>
                </Animated.View>


                <PanGestureHandler
                    onGestureEvent={gestureHandler}
                    simultaneousHandlers={scrollRef}
                    activeOffsetX={[-20, 20]}
                    failOffsetY={[-20, 20]}
                >
                    <Animated.View style={[
                        styles.messageContainer,
                        isMyMessage ? styles.myMessageContainer : styles.otherMessageContainer,
                        animatedStyle,
                    ]}>
                        {/* {!isMyMessage && <Image source={{ uri: item.from.profileImg }} style={styles.avatar} />} */}
                        <Pressable
                            onLongPress={() => {
                                if (item?.isDeleted?.byMe[item.from.id] === true || item?.isDeleted?.forAll === true) {
                                    return;
                                }
                                setActiveReactionKey(item._id);
                            }}
                            onPress={() => {
                                setActiveReactionKey(null);
                            }}
                            style={[
                                styles.messageContent,
                                isMyMessage ? styles.myMessageContent : styles.otherMessageContent
                            ]}>

                            {item.replyTo && (
                                <TouchableOpacity
                                    onPress={handleReplyPress}
                                    style={[styles.replyContainer,
                                    {
                                        backgroundColor: '#eee',
                                        borderRadius: 10,
                                        padding: 10,
                                        marginBottom: 10
                                    }]}
                                >
                                    <Text style={styles.replyText}>
                                        Reply to {item.from.name}
                                    </Text>
                                    <Text style={styles.replyMessage} numberOfLines={1}>
                                        {repliedMessage?.type == 'message' ? repliedMessage.content : 'File'}
                                    </Text>
                                </TouchableOpacity>
                            )}


                            {(item?.from && item.from.id !== '000000000000000000000000') && <Text style={{ color: '#000', textAlign: isMyMessage ? 'right' : 'left', fontWeight: '500', fontSize: 10 }}>{item?.from.name}</Text>}
                            {(() => {
                                if (item?.isDeleted?.byMe[currentUser?._id] === true || _tempState.isDeletedByMe) {
                                    return <Text style={{ color: '#6B7280', fontSize: 12, fontWeight: '500' }}>Message Deleted</Text>;
                                }

                                if (item?.isDeleted?.forAll === true || _tempState.isDeletedForAll) {
                                    return <Text style={{ color: '#6B7280', fontSize: 12, fontWeight: '500' }}>Message Deleted By User</Text>;
                                }

                                switch (item.type) {
                                    case 'message':
                                        return (
                                            <Text style={styles.messageText}>{item.content}</Text>
                                        );
                                    case 'image':
                                        return (
                                            <TouchableOpacity onPress={() => onImagePress(item.metadata?.fileUrl)}>
                                                <Image source={{ uri: item.metadata?.fileUrl }} style={styles.messageImage} />
                                            </TouchableOpacity>
                                        );
                                    case 'poll':
                                        return <PollShow {...item} currentUser={currentUser} />
                                    case 'html':
                                        return <View style={{ overflow: 'hidden' }}>
                                            <RenderHTML
                                                contentWidth={width}
                                                source={{ html: item.metaEditor.html }}
                                                tagsStyles={{
                                                    img: {
                                                        // maxWidth: width - 230,
                                                        width: '100%',
                                                        height: 200,
                                                        borderRadius: 12,
                                                        resizeMode: 'cover',
                                                        marginVertical: 8
                                                    }
                                                }}
                                                renderersProps={{
                                                    a: {
                                                        onPress: (event, href) => {
                                                            // console.log('href --> ', href)
                                                            Linking.openURL(href);
                                                        }
                                                    }
                                                }}
                                            />
                                        </View>;
                                    case 'audio':
                                        return (
                                            <TouchableOpacity
                                                style={[styles.audioPlayer, isMyMessage ? styles.myAudioPlayer : styles.otherAudioPlayer]}
                                                onPress={() => onAudioPlay(item._id)}
                                            >
                                                {item?.audio?.isPlaying ? (
                                                    <PauseIcon size={24} color="#6B7280" />
                                                ) : (
                                                    <PlayIcon size={24} color="#6B7280" />
                                                )}
                                                <View style={styles.audioWave} />
                                                <Text style={styles.audioDuration}>
                                                    {item?.audio?.isPlaying ? item?.audio?.currentTime : item?.audio?.duration}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    default:
                                        return <Text>{item.type}</Text>;
                                }
                            })()}

                            <View style={styles.messageFooter}>
                                {/* <View style={styles.reactions}>
                                <Text>👍 {item.reactions.likes}</Text>
                            </View> */}
                                <Text style={styles.timestamp}>{getFormattedDate(item.createdAt)}</Text>
                                {isMyMessage && <SeenDeliveredTickIcon
                                    key={messageStatus}
                                    status={messageStatus} // not_sent, sent, delivered, seen
                                />}
                            </View>
                        </Pressable>
                        {/* {isMyMessage && <Image source={{ uri: item.from.profileImg }} style={styles.avatar} />} */}
                    </Animated.View>
                </PanGestureHandler>

                {(activeReactionKey == item?._id) && (currentUser?._id == item?.from?.id)
                    && <View style={{ position: 'absolute', zIndex: 2, left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
                        <TouchableOpacity
                            style={{
                                backgroundColor: 'rgb(255,255,255)',
                                paddingVertical: 8,
                                paddingHorizontal: 16,
                                alignItems: 'center',
                                justifyContent: 'center',
                                flex: 1
                            }}
                            onPress={async () => {
                                const _isDeleted = await deleteAction(item._id, 'me')
                                if (_isDeleted) {
                                    set_tempState(e => ({ ...e, isDeletedByMe: true }));
                                }
                            }}>
                            <Text style={{ color: '#000', fontSize: 16, fontWeight: '500' }}>Delete For Me</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={{
                                backgroundColor: 'rgb(255,0,0)',
                                paddingVertical: 8,
                                paddingHorizontal: 16,
                                alignItems: 'center',
                                justifyContent: 'center',
                                flex: 1
                            }}
                            onPress={async () => {
                                const _isDeleted = await deleteAction(item._id, 'all')
                                if (_isDeleted) {
                                    set_tempState(e => ({ ...e, isDeletedForAll: true }));
                                }
                            }}>
                            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '500' }}>Delete For All</Text>
                        </TouchableOpacity>
                    </View>}

            </View>


        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    inputContainer3: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        paddingVertical: 12,
        paddingHorizontal: 12,
        backgroundColor: '#c92f38',
        borderColor: '#eee',
        borderRadius: 100
    },
    backgroundImage: {
        flex: 1,
        width: '100%',
        height: responsiveHeight(100),
    },
    fixedBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFFFFF',
        padding: 12,
        paddingHorizontal: 24,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    fixedBarText: {
        fontSize: 14,
        color: '#000',
        fontWeight: '500',
    },
    messageWrapperActive: {
    },
    messageWrapper: {
        position: 'relative',
        marginVertical: 2,
    },
    replyIndicator: {
        position: 'absolute',
        right: 0,
        top: '50%',
        transform: [{ translateY: -10 }],
        backgroundColor: '#007AFF',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
        zIndex: 1,
    },
    replyIndicatorText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '600',
    },
    messageContainer: {
        position: 'relative',
        flexDirection: 'row',
        padding: 10,
        zIndex: 2,
        overflow: 'hidden',
        // backgroundColor: '#FFFFFF', // Add background color to prevent transparency
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
    },
    messageContent: {
        borderRadius: 12,
        padding: 12,
    },
    senderName: {
        fontWeight: 'bold',
        marginBottom: 4,
    },
    messageText: {
        fontSize: 14,
        color: '#1F2937',
    },
    messageImage: {
        width: width * 0.6,
        height: 200,
        borderRadius: 8,
        marginTop: 8,
    },
    audioPlayer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        padding: 12,
        marginTop: 8,
        minWidth: 150,
    },
    myAudioPlayer: {
        backgroundColor: '#DCF8C6',
    },
    otherAudioPlayer: {
        backgroundColor: '#F3F4F6',
    },
    audioWave: {
        flex: 1,
        height: 2,
        backgroundColor: '#6B7280',
        marginHorizontal: 12,
        borderRadius: 1,
    },
    audioDuration: {
        fontSize: 12,
        color: '#6B7280',
        marginLeft: 8,
        minWidth: 45,
    },
    messageFooter: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginTop: 8,
    },
    reactions: {
        flexDirection: 'row',
    },
    timestamp: {
        fontSize: 12,
        color: '#6B7280',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 8,
        paddingLeft: 10,
        // padding: 8,
        borderTopWidth: 1,
        borderTopColor: '#E5E7EB',
        gap: 6,
        backgroundColor: '#FFFFFF',
        minHeight: 60,

    },
    inputContainer2: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        backgroundColor: '#FFFFFF',
        borderColor: '#E5E7EB',
        borderRadius: 100,
        paddingTop: 3,
        paddingBottom: 3,
    },
    input: {
        flex: 1,
        borderRadius: 20,
        paddingHorizontal: 12,
        marginHorizontal: 3,
        color: '#000',
        maxHeight: 60,
        backgroundColor: 'transparent',
    },
    sendButton: {
        padding: 12,
        marginRight: 4,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#25D366',
        borderRadius: 25,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
        marginLeft: 8,
    },
    attachButton: {
        padding: 8,
        borderRadius: 20,
        backgroundColor: 'rgba(107, 114, 128, 0.1)',
        marginLeft: 8,
        marginRight: 8,
    },
    attachIcon: {
        width: 24,
        height: 24,
    },
    micButton: {
        paddingHorizontal: 8,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: 'rgba(107, 114, 128, 0.1)',
        marginRight: 8,
    },
    messagesList: {
        paddingVertical: 15,
        flexGrow: 1,
    },
    recordingBarContainer: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        padding: 10,
        backgroundColor: 'transparent',
        zIndex: 1000,
    },
    recordingBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#c92f38',
        borderRadius: 30,
        paddingVertical: 12,
        paddingHorizontal: 24,
        marginHorizontal: 10,
        justifyContent: 'space-between',
    },
    recordingBarText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
        flex: 1,
    },
    recordingBarActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    recordingBarCancel: {
        marginRight: 8,
    },
    recordingBarSend: {
        backgroundColor: '#25D366',
        borderRadius: 20,
        padding: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    myMessageContainer: {
        flexDirection: 'row',
        gap: 12,
        alignSelf: 'flex-end'
    },
    otherMessageContainer: {
        flexDirection: 'row',
    },
    textMessageContent: {
        backgroundColor: '#FFFFFF',
    },
    myMessageContent: {
        backgroundColor: '#DCF8C6',
        marginLeft: 10,
        marginRight: 0,
        maxWidth: '80%'
    },
    otherMessageContent: {
        backgroundColor: '#FFFFFF',
        marginLeft: 0,
        marginRight: 10,
        maxWidth: '80%'
    },
    mySenderName: {
        textAlign: 'right',
    },
    replyContainer: {
        padding: 8,
        borderRadius: 8,
        marginBottom: 8,
        borderLeftWidth: 4,
        borderLeftColor: '#6B7280',
        opacity: 0.8
    },
    replyText: {
        fontSize: 12,
        color: '#6B7280',
        fontWeight: 'bold',
    },
    replyMessage: {
        fontSize: 12,
        color: '#6B7280',
    },
    replyPreview: {
        position: 'relative',
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        padding: 12,
        borderTopWidth: 1,
        borderTopColor: '#E5E7EB',
    },
    replyPreviewContent: {
        flex: 1,
        marginRight: 12,
    },
    replyPreviewSender: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#374151',
    },
    replyPreviewMessage: {
        fontSize: 14,
        color: '#6B7280',
    },
    highlightedMessage: {
        backgroundColor: '#E5E7EB',
        transform: [{ scale: 1.02 }],
    },
    replyContainer: {
        ...Platform.select({
            ios: {
                activeOpacity: 0.6,
            },
            android: {
                android_ripple: {
                    color: 'rgba(0, 0, 0, 0.6)',
                },
            },
        }),
    },
    galleryMenu: {
        position: 'absolute',
        bottom: '120%',
        left: -50,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 8,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
        minWidth: 120,
        zIndex: 1000,
    },
    galleryMenuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 8,
        marginBottom: 4,
        backgroundColor: '#F8F9FA',
    },
    galleryMenuText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#000',
        marginLeft: 8,
    },
});

export default ChatContainer;