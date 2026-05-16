import { View, Text, ActivityIndicator } from 'react-native'
import React, { useEffect, useState, useRef } from 'react'
import { useSelector } from 'react-redux';
import { initiateSocketConnection } from '../../utils/socket-connections';
import { CHAT_SOCKET_URI, COLORS } from '../../utils/constant';
import ChatContainer from '../../components/uniques/session-containers/chat';
import CommonHeader from '../../components/commonHeader';
import { useNavigation } from '@react-navigation/native';

const _permissions = {
  canShareFiles: true,
  canUserPost: true,
  canShareAudio: true,
  canShareVideo: true,
  canAccessGallery: true,
  canAccessEndCall: false,
  isQuickToolsAccessible: false
}

export default function CommunityScreen({ route }) {

  const { user } = useSelector(state => state.user);
  const [loading, setIsLoading] = useState(true);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [roomId, setRoomId] = useState(null);
  const navigation = useNavigation();
  const roomID = route.params.roomID;
  const chatContainerRef = useRef(null);
  useEffect(() => {

    if (user && roomID) {
      initiateSocketConnection({
        uri: `${CHAT_SOCKET_URI}/chats`,
        currentUser: user,
        onConnect: connected => {
          setIsSocketConnected(connected)
        }
      });

      setRoomId(roomID)
      setIsLoading(false)
    };

  }, [user, roomID])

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
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CommonHeader navigation={navigation} title="Customer Support" shouldGoBack={true} />
      <ChatContainer
        ref={chatContainerRef}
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
    </View>
  )
}
