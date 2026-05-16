
import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux';
import { View, Text, ActivityIndicator, Alert, KeyboardAvoidingView, Keyboard } from 'react-native'
import { useNavigation } from '@react-navigation/native';

import controller from '../../utils/controller/_index'
import { getSocket, initiateSocketConnection } from '../../utils/socket-connections';
import { APP_SOCKET_URI, CHAT_SOCKET_URI, COLORS } from '../../utils/constants';
import ChatContainer from '../../components/uniques/session-containers/chat';
import { goBack } from '../_index';
import Header from '../../components/Header';
import FONTS from '../../constants/Fonts';

const _permissions = {
    canShareFiles: true,
    canUserPost: true,
    canShareAudio: true,
    canShareVideo: true,
    canAccessGallery: true,
    canAccessEndCall: false,
    isQuickToolsAccessible: true
}

export default function LeaveAMessageChatScreen({ route }) {
    console.log('route hhhhhhhh-> ', route.params)
    const { userId, fromScreen } = route.params;
    const { user } = useSelector(state => state.user);
    const [loading, setIsLoading] = useState(true);
    const [isSocketConnected, setIsSocketConnected] = useState(false);
    const [roomId, setRoomId] = useState(null);
    const appSocket = getSocket(`${APP_SOCKET_URI}/app`);
    const navigation = useNavigation()
    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
        setIsKeyboardVisible(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
        setIsKeyboardVisible(false);
    });

    useEffect(() => {
        return () => {
            keyboardDidShowListener.remove();
            keyboardDidHideListener.remove();
        };
    }, []);


    const sendNotification = async () => {
        // const { data, success, message } = await controller.support.leaveAMessage(userId,true);
    //   return data;
    }
    useEffect(() => {
        initiateSocketConnection({
            uri: `${CHAT_SOCKET_URI}/chats`,
            currentUser: user,
            onConnect: connected => {
                setIsSocketConnected(connected)
            }
        });

        console.log('userId -> ', userId)
        if (user && userId) {
            (async () => {
                setIsLoading(true)
                const { data, success, message } = await controller.support.leaveAMessage(userId,false);
                if (!success) {
                    goBack();
                    return;
                }

                setRoomId(success ? data.threadId : null)
                setIsLoading(false)
            })()
        };

    }, [user, userId])



    const tryingMessageSending = () => {
        return new Promise((resolve) => {
            appSocket.emit('can_send_message_in_leave_for_consultant', {
                consultantId: user._id,
                userId: userId
            }, ({ canSend, message }) => {
                if (!canSend) {
                    Alert.alert(message);
                }
                sendNotification();
                resolve(Boolean(canSend));
            });
        });
    }

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        )
    };

    if (!roomId) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text>No room id found</Text>
            </View>
        )
    }

    return <Header
        heading={'User Support Chat'}
        navigation={navigation}
        rightSpace={true}
        style={{ backgroundColor: COLORS.white }}
        commonHeadingStyle={{ marginLeft: -10 }}
        backType="auto"
        fromScreen={fromScreen}>
        <View style={{ justifyContent: 'center', backgroundColor: COLORS.primary, padding: 10 }}>
            <Text style={{ color: COLORS.white, fontSize: 16, fontFamily: FONTS.FONT_REGULAR, fontWeight: '400' }}>
                The daily message limit is 5.
            </Text>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : 'height'} style={{ flex: 1 ,paddingBottom: Platform.OS === "android" ? (isKeyboardVisible ? 45 : 0) : 0}}>
            <ChatContainer
                tryingMessageSending={tryingMessageSending}
                currentUser={{
                    _id: user._id,
                    name: user.name,
                    photo: user.profileImage
                }}
                threadId={roomId}
                isConnected={isSocketConnected}
                permissions={_permissions}
                isCommunity={false}
                hideToolBox={false}
            />
        </KeyboardAvoidingView>
    </Header>
}
