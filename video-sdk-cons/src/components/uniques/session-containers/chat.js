import React, { useState, useRef, useEffect } from 'react';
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
    Keyboard,
    TouchableWithoutFeedback,
    SafeAreaView,
    KeyboardAvoidingView,
    StatusBar,
    AppState,
    Button
} from 'react-native';
import { GestureHandlerRootView, PanGestureHandler } from 'react-native-gesture-handler';
import Animated, {
    useAnimatedGestureHandler,
    useAnimatedStyle,
    withSpring,
    useSharedValue,
    runOnJS
} from 'react-native-reanimated';
import { useAudioRecorder } from '../../../hooks/useAudioRecorder';
import { useReplyMessage } from '../../../hooks/useReplyMessage';
import { PlayIcon, PauseIcon, CrossIcon, SeenDeliveredTickIcon } from '../../../utils/icons';
import { useModal } from '../../../hooks/useModal';
import { _seedMessages } from './seed-data';
import RenderHTML from 'react-native-render-html';
import { getSocket, isSocketConnected } from '../../../utils/socket-connections';
import { getFormattedDate, playSound, showToast } from '../../../utils/functions/commons';
import { CHAT_SOCKET_URI } from '../../../utils/constants';
import InputBox from './input-box';
import { useDispatch } from 'react-redux';
import { update10LastMessage } from '../../../store/slices/app';
import { playNotificationSound } from '../../../utils/firebase';
import ImageViewer from '../image-viewer';

const { width, height } = Dimensions.get('window');

export default function ChatContainer({
    isViewingTools,
    isOnScreen,
    sessionActivity,
    callStatus,
    currentUser,
    threadId,
    isConnected,
    communityId,
    permissions,
    tryingMessageSending,
    blockedRanges,
    sessionDetails,
    selectTool,
    hideToolBox = true,
    waitlistId
}) {

    const _socketRef = useRef(null);
    const dispatch = useDispatch();
    const [messages, setMessages] = useState([]);
    const { replyTo, handleGestureEvent, clearReply } = useReplyMessage();
    const [_tempData, openModal, closeModal, ModalWrapper] = useModal();
    const [activeReactionKey, setActiveReactionKey] = useState(null);
    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
    const [userLastMessageSeen, setUserLastMessageSeen] = useState(null);
    const scrollRef = useRef(null);
    const messageTimeoutRef = useRef(null);

    const [chatStates, setChatStates] = useState({
        isRefreshing: false,
        page: 2,
        isInitialLoad: true,
        isLoading: false,
    });

    const handleImagePress = (imageUrl) => {
        openModal({ type: 'IMAGE', data: imageUrl });
    };

    const { handlePlayAudio } = useAudioRecorder();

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

    const renderMessage = ({ item }) => {
        const isMyMessage = item?.from?.id === currentUser?._id;

        // Calculate message status based on userLastMessageSeen
        let messageStatus = 'sent';
        if (userLastMessageSeen && item.createdAt) {
            const lastSeenDate = new Date(userLastMessageSeen);
            const messageDate = new Date(item.createdAt);
            messageStatus = lastSeenDate >= messageDate ? 'seen' : 'delivered';
        }

        return (
            <MessageItem
                item={item}
                onGesture={handleGestureEvent}
                messageStatus={messageStatus}
                isMyMessage={isMyMessage}
                onAudioPlay={handleMessageAudioPlay}
                onImagePress={handleImagePress}
                scrollRef={scrollRef}
                messages={messages}
                currentUser={currentUser}
                activeReactionKey={activeReactionKey}
                setActiveReactionKey={setActiveReactionKey}
            />
        );
    };

    const _sendMessage = async (_newMessage) => {

        if (chatStates.isLoading) return;

        // Check if socket is connected before sending
        setChatStates(e => ({ ...e, isLoading: true }));
        const socket = _socketRef.current;
        if (!socket || !socket.connected) {
            showToast('Connection lost. Please wait while we reconnect...');
            // Try to reconnect if socket exists but not connected
            if (socket && !socket.connected) {
                socket.connect();
            }
            setChatStates(e => ({ ...e, isLoading: false }));
            return;
        }

        try {
            socket.emit('send-message',
                { message: _newMessage },
                ({ newMessage, lastSeenOfUser }) => {
                    try {
                        setMessages(prev => [...prev, newMessage]);
                        dispatch(update10LastMessage([newMessage]));
                        clearReply();
                    } catch (e) {
                        showToast('Your internet connection is poor.');
                    }
                });
        } catch (error) {
            showToast('Your internet connection is poor.');
        } finally {
            setChatStates(e => ({ ...e, isLoading: false }));
        }
    }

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

    useEffect(() => {
        const socket = getSocket(`${CHAT_SOCKET_URI}/chats`);
        if (socket && isConnected) {
            _socketRef.current = socket;
            socket.emit('fetch-previous-chats-update-status', {
                threadId: threadId,
                blockedRanges: blockedRanges,
                ...(communityId && { communityId: communityId }),
                page: 1
            }, ({ success, chats, lastUsersScreenStatus }) => {
                if (success) {
                    setMessages(chats);
                    dispatch(update10LastMessage(chats?.reverse()));
                    if (chatStates.isInitialLoad) {
                        setChatStates(prev => ({ ...prev, isInitialLoad: false }));
                        setTimeout(() => {
                            scrollRef.current?.scrollToEnd({ animated: true });
                        }, 1000);
                    }

                    if (lastUsersScreenStatus) {
                        const _otherUser = lastUsersScreenStatus?.users?.find(e => e.id !== currentUser?._id);
                        setUserLastMessageSeen(_otherUser?.lastSeen);
                    }
                } else {
                    console.log('error fetching previous chats');
                }
            });

            socket.on('new-message', (newMessage) => {
                if (Platform.OS === 'ios') {
                    playNotificationSound('notification.mp3')
                } else {
                    playSound('notification.mp3')
                }

                if (newMessage?.type == 'message') {
                    setTimeout(() => {
                        setMessages(prev => {
                            const messageExists = prev.some(msg => msg._id === newMessage._id);
                            if (messageExists) {
                                return prev;
                            }
                            return [...prev, newMessage];
                        });
                        scrollRef.current?.scrollToEnd({ animated: true });
                        dispatch(update10LastMessage([newMessage]));
                    }, 1000);
                } else {
                    setMessages(prev => {
                        const messageExists = prev.some(msg => msg._id === newMessage._id);
                        if (messageExists) {
                            return prev;
                        }
                        return [...prev, newMessage];
                    });
                    scrollRef.current?.scrollToEnd({ animated: true });
                    dispatch(update10LastMessage([newMessage]));
                }

            });

            socket.on('message-actions', ({ type, messageId, data }) => {
                setMessages(prev => prev.map(item => item._id === messageId ? { ...item, content: 'Message Deleted by User' } : item))
            });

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

        // Cleanup function to clear timeout when component unmounts or dependencies change
        return () => {
            if (messageTimeoutRef.current) {
                clearTimeout(messageTimeoutRef.current);
                messageTimeoutRef.current = null;
            }
        };
    }, [isConnected, threadId, waitlistId, blockedRanges?.length, callStatus]);

    // Simple unified effect for keyboard and app state
    useEffect(() => {
        let appState = AppState.currentState;
        let lastSessionState = null;

        // Helper to emit only if state changes
        const emitSessionState = (session_state) => {
            if (
                _socketRef.current &&
                isConnected &&
                session_state !== lastSessionState
            ) {
                _socketRef.current.emit('session-activity', {
                    type: 'session_activity',
                    session_state,
                    toSendSocketID: sessionDetails?.user_id
                });
                lastSessionState = session_state;
            }
        };

        // Keyboard listeners
        const showListener = Keyboard.addListener('keyboardDidShow', () => {
            setIsKeyboardVisible(true);
            setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
            emitSessionState('typing');
        });
        const hideListener = Keyboard.addListener('keyboardDidHide', () => {
            setIsKeyboardVisible(false);
            setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
            // Only emit 'on_screen' if the user is actually on screen and not viewing tools
            if (isOnScreen && !isViewingTools) {
                emitSessionState('on_screen');
            } else if (isViewingTools) {
                emitSessionState('viewing_tools');
            } else {
                emitSessionState('off_screen');
            }
        });

        // Initial send
        if (_socketRef.current && isConnected && isOnScreen) {
            _socketRef.current.emit('message-last-seen', {
                threadId: threadId,
                toSendSocketID: sessionDetails?.user_id
            });
        }

        // App state listener
        const handleAppStateChange = (nextAppState) => {
            if (appState.match(/active/) && nextAppState.match(/inactive|background/)) {
                emitSessionState('off_screen');
            } else if (appState.match(/inactive|background/) && nextAppState === 'active') {
                if (isKeyboardVisible) {
                    emitSessionState('typing');
                } else if (isOnScreen && !isViewingTools) {
                    emitSessionState('on_screen');
                } else if (isViewingTools) {
                    emitSessionState('viewing_tools');
                } else {
                    emitSessionState('off_screen');
                }
            }
            appState = nextAppState;
        };
        const appStateListener = AppState.addEventListener('change', handleAppStateChange);

        // On mount, emit correct state
        if (_socketRef.current && isConnected) {
            if (isKeyboardVisible) {
                emitSessionState('typing');
            } else if (isViewingTools) {
                emitSessionState('viewing_tools');
            } else if (isOnScreen) {
                emitSessionState('on_screen');
            } else {
                emitSessionState('off_screen');
            }
        }

        return () => {
            showListener?.remove();
            hideListener?.remove();
            appStateListener?.remove?.();
        };
    }, [isConnected, isOnScreen, isKeyboardVisible, isViewingTools, sessionDetails?.user_id]);

    return <ImageBackground
        source={{
            uri: 'https://firebasestorage.googleapis.com/v0/b/occult-science-vedicmeet.appspot.com/o/apps%2Fassests%2FCustomerSupportChatImageBackground.jpg?alt=media'
        }}
        style={[styles.container, { flex: 1 }]}>
        <ModalWrapper
            extraStyles={
                _tempData?.type === 'AUDIO' ? {
                    height: width * 0.6,
                    borderTopLeftRadius: width / 2,
                    borderTopRightRadius: width / 2,
                    padding: 0,
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                } : {}
            }
        >
            {_tempData?.type === 'IMAGE' && <>
                <SafeAreaView key={_tempData?.data} style={{ position: 'relative' }}>
                    <TouchableOpacity
                        style={{ position: 'absolute', top: 20, right: 20, zIndex: 1000, backgroundColor: '#fff', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 7 }}
                        onPress={() => closeModal()}
                    >
                        <Text style={{ color: '#000', fontSize: 16, fontWeight: '600' }}>CLOSE</Text>
                    </TouchableOpacity>
                    <ImageViewer
                        key={_tempData?.data}
                        uri={_tempData?.data}
                        height={height - 100}
                    />
                </SafeAreaView>
            </>}

            {_tempData?.type === 'AUDIO' && <>
                <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <AudioMeter
                        level={_tempData?.data?.level || 0}
                        isActive={_tempData?.data?.isActive || false}
                    />
                    <TouchableOpacity
                        style={{ position: 'absolute', top: 20, right: 20 }}
                        onPress={() => closeModal()}
                    >
                        <Text style={{ color: '#000', fontSize: 24 }}>CLOSE</Text>
                    </TouchableOpacity>
                </SafeAreaView>
            </>}
        </ModalWrapper>

        <View style={{ flex: 1 }}>
            <FlatList
                ref={scrollRef}
                data={messages}
                renderItem={renderMessage}
                keyExtractor={item => item._id}
                contentContainerStyle={[styles.messagesList, { flexGrow: 1 }]}
                stickyHeaderHiddenOnScroll={false}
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
                    if (_socketRef.current && isConnected && isOnScreen) {
                        _socketRef.current.emit('message-last-seen', {
                            threadId: threadId,
                            toSendSocketID: sessionDetails?.user_id
                        });
                    }
                }}
                onBlur={() => {
                    setTimeout(() => {
                        scrollRef.current?.scrollToEnd({ animated: true });
                    }, 50);
                }}
                scrollEventThrottle={16}
                simultaneousHandlers={scrollRef}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
                showsVerticalScrollIndicator={false}
                refreshing={chatStates.isRefreshing}
                onRefresh={onRefresh}
                removeClippedSubviews={false}
                maintainVisibleContentPosition={{
                    minIndexForVisible: 0,
                    autoscrollToTopThreshold: 10
                }}
                // Add bottom padding to ensure content doesn't get hidden behind InputBox
                contentInsetAdjustmentBehavior="automatic"
            />
        </View>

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

        {sessionDetails?.status == 'completed' && <Text style={{ textAlign: 'center', fontSize: 13, fontWeight: '500', color: '#fff', paddingVertical: 4, backgroundColor: '#c92f38' }}>{sessionDetails?.session_info?.messageLimit > 0 ? 'You can only send 3 messages in last 4 hours' : 'Message limit exceeded'}</Text>}
        <InputBox
            communityId={communityId}
            currentUser={currentUser}
            threadId={threadId}
            replyTo={replyTo}
            permissions={permissions}
            tryingMessageSending={tryingMessageSending}
            sendMessage={_sendMessage}
            selectTool={selectTool}
            hideToolBox={hideToolBox}
            waitlistId={waitlistId}
        />

    </ImageBackground>
};

const MessageItem = ({
    item,
    currentUser,
    onGesture,
    messageStatus,
    isMyMessage,
    onAudioPlay,
    onImagePress,
    scrollRef,
    messages,
    activeReactionKey,
    setActiveReactionKey
}) => {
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
            (activeReactionKey == item?._id) ? { backgroundColor: 'rgba(0, 0, 0, 0.05)' } : {}
        ]}>
            <Animated.View style={[styles.replyIndicator, replyIndicatorStyle]}>
                <Text style={styles.replyIndicatorText}>Reply</Text>
            </Animated.View>

            <PanGestureHandler
                onGestureEvent={gestureHandler}
                simultaneousHandlers={scrollRef}
                activeOffsetX={[-20, 20]}
                failOffsetY={[-20, 20]}
            >
                <Animated.View
                    style={[
                        styles.messageContainer,
                        isMyMessage ? styles.myMessageContainer : {
                            ...styles.otherMessageContainer,
                            ...(item?.from.id == '000000000000000000000000' ? {
                                width: '100%',
                                padding: 10
                            } : {})
                        },
                        animatedStyle
                    ]}
                >
                    {/* {!isMyMessage && <Image source={{ uri: item.from.profileImg }} style={styles.avatar} />} */}
                    <Pressable
                        // onLongPress={() => {
                        //     setActiveReactionKey(item._id);
                        // }}
                        // onPress={() => {
                        //     setActiveReactionKey(null);
                        // }}
                        style={[
                            // styles.messageContent,
                            isMyMessage ? styles.myMessageContent : (item?.from.id == '000000000000000000000000' ? {
                                backgroundColor: 'transparent',
                                width: '100%',
                                // borderWidth: 0.5,
                                // borderColor: '#000',
                                // borderRadius: 10,
                                padding: 10
                            } : styles.otherMessageContent)
                        ]}>

                        {item.replyTo && (
                            <TouchableOpacity
                                onPress={handleReplyPress}
                                style={[styles.replyContainer,
                                {
                                    backgroundColor: '#eee',
                                    borderRadius: 10,
                                    padding: 10,
                                    marginBottom: 10,
                                }]}
                            >
                                <Text style={styles.replyText}>
                                    Reply to {item.from.name}
                                </Text>
                                <Text style={styles.replyMessage} numberOfLines={1}>
                                    {repliedMessage?.type == 'message' ? repliedMessage.content : repliedMessage?.type || 'Unknown message type'}
                                </Text>
                            </TouchableOpacity>
                        )}

                        {item?.from.id == '000000000000000000000000' && item.metaEditor?.html?.includes('User Details') && <View
                            style={{ backgroundColor: '#c92f38', padding: 10, borderRadius: 4, marginBottom: 10, marginHorizontal: 40, alignSelf: 'center' }}>
                            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>New Session Request</Text>
                            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>Request On : {new Date(item?.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })} @{new Date(item?.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</Text>
                        </View>}

                        {item?.from && (item?.from.id != '000000000000000000000000') && <Text style={{ textAlign: isMyMessage ? 'right' : 'left', fontWeight: '600', fontSize: 10, color: '#000' }}>{item?.from.name}</Text>}
                        {(() => {

                            if (item?.isDeleted?.byMe[currentUser?._id] === true) {
                                return <Text style={{ color: '#6B7280', fontSize: 12, fontWeight: '600' }}>Message Delete By User</Text>;
                            }

                            if (item?.isDeleted?.forAll === true) {
                                return <Text style={{ color: '#6B7280', fontSize: 12, fontWeight: '600' }}>Message Deleted By User</Text>;
                            }

                            switch (item.type) {
                                case 'blocked':
                                    return (
                                        <View style={{ padding: 8, backgroundColor: '#f3f4f6', borderRadius: 8 }}>
                                            <Text style={{ fontSize: 14, color: '#4b5563', fontWeight: '500', marginBottom: 4 }}>
                                                Completed Session chat is blocked By User
                                            </Text>
                                            <Text style={{ fontSize: 12, color: '#6b7280' }}>
                                                Session was on: {new Date(item?.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })} @{new Date(item?.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                                            </Text>
                                        </View>
                                    )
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
                                case 'html':
                                    return <View style={{ overflow: 'hidden', alignSelf: 'flex-start' }}>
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
                                                },
                                                p: {
                                                    marginVertical: 8,
                                                    fontSize: 16,
                                                    color: '#000'
                                                }
                                            }}
                                            renderersProps={{
                                                a: {
                                                    onPress: (event, href) => {
                                                        console.log('href --> ', href)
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

                        {item.type === 'blocked' ? null : <View style={styles.messageFooter}>
                            {/* <View style={styles.reactions}>
                                <Text>👍 {item.reactions.likes}</Text>
                            </View> */}
                            <Text style={styles.timestamp}>{getFormattedDate(item.createdAt)}</Text>
                            {isMyMessage && <SeenDeliveredTickIcon
                                key={messageStatus}
                                status={messageStatus} // not_sent, sent, delivered, seen
                            />}
                        </View>}

                        {(activeReactionKey == item?._id) && <View style={[
                            {
                                position: 'absolute',
                                bottom: 0,
                                backgroundColor: '#fff',
                                transform: [{ translateY: 16 }],
                                flexDirection: 'row',
                                gap: 10,
                                paddingVertical: 4,
                                paddingHorizontal: 20,
                                borderRadius: 10,
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 200,
                                elevation: 3
                            },
                            isMyMessage ? { left: 0, right: 100 } : { right: 0, left: 100 }
                        ]}>
                            <Text style={{ fontSize: 24 }}>😂  😂  😂  😂</Text>
                        </View>}
                    </Pressable>
                    {/* {isMyMessage && <Image source={{ uri: item.from.profileImg }} style={styles.avatar} />} */}
                </Animated.View>
            </PanGestureHandler>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F3F4F6',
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
    attachButton: {
        padding: 5,
    },
    micButton: {
        padding: 5,
    },
    sendButton: {
        padding: 5
    },
    messagesList: {
        paddingVertical: 15,
        paddingBottom: 20, // Increased from 80 to 100 to accommodate larger InputBox
    },
    recordingIndicator: {
        position: 'absolute',
        bottom: 80,
        alignSelf: 'center',
        backgroundColor: 'rgba(0,0,0,0.7)',
        padding: 10,
        borderRadius: 8,
    },
    recordingText: {
        color: 'white',
        fontSize: 14,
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
        marginRight: 10,
        borderRadius: 10,
        padding: 10,
        maxWidth: '80%'
    },
    otherMessageContent: {
        backgroundColor: '#FFFFFF',
        marginLeft: 10,
        marginRight: 10,
        borderRadius: 10,
        padding: 10,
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
});