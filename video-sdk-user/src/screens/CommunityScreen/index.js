// import {
//   StyleSheet,
//   Text,
//   View,
//   ActivityIndicator,
// } from 'react-native';
// import React, { useState, useEffect } from 'react';
// import COLORS from '../../constants/Colors';
// import FONTS from '../../constants/Fonts.ts';
// import { useDispatch, useSelector } from 'react-redux';
// import { showToast } from '../../utils/functions/commons';
// import { getUserDataGraphologyAsync } from '../../redux/features/userDetailsSlice.js';
// import { useIsFocused } from '@react-navigation/native';
// import { useAnalytics } from '../../hooks/useAnalytics.js';
// import useSocketInit from '../../hooks/useSocketInit.js';
// import { APP_SOCKET_URI } from '../../utils/constant.js';

// const Community = ({ navigation }) => {
//   const {logEvent} = useAnalytics("community");
//   const { socket, isConnected } = useSocketInit(`${APP_SOCKET_URI}/community`);

//   const isFocused = useIsFocused();
//   const list = useSelector(item => item?.userData?.communityList);
//   const dispatch = useDispatch();
//   const userData = useSelector(item => item?.userData?.userData);
//   const targetId = userData?._id;
//   const [selected, setSelected] = useState('');
//   const [users, setUsers] = useState('');
//   const [community, setCommunity] = useState('');
//   const [isLoading, setIsLoading] = useState(false);
//   const [isJoining, setIsJoining] = useState(false);
//   useEffect(() => {
//     socket.on('joinCommunity', event => {
//       setIsJoining(false);
//       if (event?.result?.userIsBlock) {
//         showToast("Your'e blocked from admin");
//         return;
//       }
//       dispatch(getUserDataGraphologyAsync());
//       navigation.navigate(NAVIGATION_KEYS.COMMUNITY_CHAT_SCREEN, {
//         communityRoomId: selected,
//         users: users,
//         community: community,
//         activeMember: event?.result?.community?.totalActiveMemebr,
//         screen: true
//       });
//       setSelected('');
//       setUsers('');
//       setCommunity('');
//     });
//     socket.on('internalServer_error', event => {
//       setIsJoining(false);
//       showLog('Internal Server Error', event);
//     });
//     socket.on('invalidData', event => {
//       setIsJoining(false);
//       showLog('Invalid Calls', event);
//     });
//     return () => {
//       socket.off('joinCommunity');
//       socket.off('internalServer_error');
//       socket.off('invalidData');
//     };
//   }, [selected, users, community]);

//   const joinCommunity = () => {
//     if (!selected) {
//       showToast('Please select community');
//       return;
//     }
//     setIsJoining(true);
//     socket.emit('joinCommunity', {
//       communityRoomId: selected,
//     });
//   };

//   useEffect(() => {

//     if (list && isFocused) {
//       setIsLoading(true);
//       const _communityItem = list?.find(e => e._id == '6728a1e3ffd97d3197f7545b'); 
//       setSelected(it => {
//         if (it === _communityItem?._id) return ""
//         else return _communityItem?._id
//       });
//       setUsers(_communityItem?.member);
//       setCommunity(_communityItem);
//       setTimeout(() => {
//         setIsJoining(true);
//         socket.emit('joinCommunity', {
//           communityRoomId: '6728a1e3ffd97d3197f7545b',
//         });
//       }, 100);
//       setIsLoading(false);
//     }
//   }, [list?.length, isFocused])

//   if (isLoading || isJoining) {
//     return (
//       <View style={styles.loaderContainer}>
//         <ActivityIndicator size="large" color={COLORS.PRIMARY_COLOR} />
//         <Text style={styles.loadingText}>
//           {isJoining ? 'Joining community...' : 'Loading community...'}
//         </Text>
//       </View>
//     );
//   }

//   return null;
// };

// export default Community;

// const styles = StyleSheet.create({
//   loaderContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: COLORS.WHITE,
//   },
//   loadingText: {
//     marginTop: 10,
//     fontSize: 16,
//     color: COLORS.BLACK,
//     fontFamily: FONTS.FONT_REGULAR,
//   },
// });



import { View, Text, ActivityIndicator, KeyboardAvoidingView, Keyboard } from 'react-native'
import controller from '../../utils/controller/_index'
import React, { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux';
import { initiateSocketConnection } from '../../utils/socket-connections';
import { CHAT_SOCKET_URI, COLORS } from '../../utils/constant';
import ChatContainer from '../../components/uniques/session-containers/chat';
import CommonHeader from '../../components/commonHeader';
import { useNavigation, useRoute } from '@react-navigation/native';

const _permissions = {
  canShareFiles: false,
  canUserPost: true,
  canShareAudio: false,
  canShareVideo: false,
  canAccessGallery: true,
  canAccessEndCall: false,
  isQuickToolsAccessible: true
}

export default function CommunityScreen() {

  const { user } = useSelector(state => state.user);
  const [loading, setIsLoading] = useState(true);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [roomId, setRoomId] = useState(null);
  const navigation = useNavigation()
  const route = useRoute()
  const chatContainerRef = useRef(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);


  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setIsKeyboardVisible(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setIsKeyboardVisible(false);
    });
    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);
  // Check if user came from drawer or friend circle
  const fromDrawer = route?.params?.fromDrawer || false;
  const fromFriendCircle = route?.params?.fromFriendCircle || false;
  useEffect(() => {

    if (user) {
      initiateSocketConnection({
        uri: `${CHAT_SOCKET_URI}/chats`,
        currentUser: user,
        onConnect: connected => {
          setIsSocketConnected(connected)
        }
      });

      (async () => {
        setIsLoading(true)
        const { data: { data, success, message } } = await controller.community.joinCommunity({
          group: 'Community',
          user: {
            _id: user._id,
            name: user.name,
            photo: user.profileImage
          }
        });
        if (!success) {
          return;
        }

        setRoomId(success ? data : null)
        setIsLoading(false)
      })()
    };

  }, [user])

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
    <View style={{ flex: 1, paddingBottom: 4 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 , paddingBottom: Platform.OS === 'android' ? isKeyboardVisible ? 45 : 0 : 0}} >

      <CommonHeader navigation={navigation} title="Community" fromDrawer={fromDrawer} fromFriendCircle={fromFriendCircle} />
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
          isCommunity={true}
        />
      </KeyboardAvoidingView>
    </View>
  )
}
