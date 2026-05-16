import { View, Text, ActivityIndicator, Alert, KeyboardAvoidingView } from 'react-native'
import controller from '../../utils/controller/_index'
import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux';
import { getSocket, initiateSocketConnection } from '../../utils/socket-connections';
import { APP_SOCKET_URI, CHAT_SOCKET_URI, COLORS } from '../../utils/constant';
import ChatContainer from '../../components/uniques/session-containers/chat';
import CommonHeader from '../../components/commonHeader';
import { useNavigation } from '@react-navigation/native';
import { goBack } from '../_index';
import { showToast } from '../../utils/functions/commons';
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
    const { consultantId } = route.params;
    const { user } = useSelector(state => state.user);
    const [loading, setIsLoading] = useState(true);
    const [isSocketConnected, setIsSocketConnected] = useState(false);
    const [roomId, setRoomId] = useState(null);
    const appSocket = getSocket(`${APP_SOCKET_URI}/app`);
    const navigation = useNavigation()


    const sendNotification = async () => {
        const { data, success, message } = await controller.popularConsultant.leaveAMessage(consultantId, true);
        console.log("sendNotification", data, success, message)
        
    }
    useEffect(() => {

        if (user && consultantId) {
            initiateSocketConnection({
                uri: `${CHAT_SOCKET_URI}/chats`,
                currentUser: user,
                onConnect: connected => {
                    setIsSocketConnected(connected)
                }
            });

            (async () => {
                setIsLoading(true)
                const { data, success, message } = await controller.popularConsultant.leaveAMessage(consultantId,false);
                if (!success) {
                    goBack();
                    return;
                }

                setRoomId(success ? data.threadId : null)
                setIsLoading(false)
            })()
        };

    }, [user, consultantId])

    const tryingMessageSending = () => {
        return new Promise((resolve) => {
            appSocket.emit('can_send_message_in_leave_for_consultant', {
                consultantId: consultantId,
                userId: user._id
            }, ({ canSend, message }) => {
                if (!canSend) {
                    Alert.alert(message);
                    return;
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

    return (
        <View style={{ flex: 1 }}>
            <CommonHeader navigation={navigation} title="Leave a Message for consultant" shouldGoBack={true} />
            <View style={{ justifyContent: 'center', backgroundColor: COLORS.primary, padding: 10 }}>
                <Text style={{ color: COLORS.white, fontSize: 16, fontFamily: FONTS.FONT_REGULAR, fontWeight: '400' }}>
                    The daily message limit is 5.
                </Text>
            </View>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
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
                />
            </KeyboardAvoidingView>
        </View>
    )
}
