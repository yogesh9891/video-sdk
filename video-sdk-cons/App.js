import React from 'react'
import { View, StyleSheet, StatusBar, Platform } from 'react-native';

import Screens from './src/screens/_index'
import { useNotifeeNotifications } from './src/utils/notifications'
import useFirebaseMessaging from './src/utils/firebase';
import IncomingCall from './src/components/uniques/incoming-call';
import Notification from './src/components/uniques/notification';
import useSocketInit from './src/hooks/useSocketInit';
import { APP_SOCKET_URI } from './src/utils/constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import COLORS from './src/constants/Colors';
import Toast, { BaseToast, ErrorToast as ToastError } from 'react-native-toast-message';
import useAppOpens from './src/hooks/useAppOpens';
import { useSelector } from 'react-redux';
import InternetConnectionJSX from './src/components/uniques/internet-connection';

export default function App() {

  useNotifeeNotifications();
  useFirebaseMessaging();
  const { socket, isConnected, reconnectSocket, getSocket } = useSocketInit(`${APP_SOCKET_URI}/app`);
  useAppOpens(isConnected, socket);
  const _state = useSelector(state => state.app);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        translucent={true}
        backgroundColor={COLORS.PRIMARY_COLOR}
        barStyle={'dark-content'}
      />
      <InternetConnectionJSX />
      <Notification
        socket={socket}
      />
      <Screens />
      <IncomingCall
        socket={socket}
        reconnectSocket={reconnectSocket}
      />
      <Toast
        config={{
          error: (props) => (
            <ToastError
              {...props}
              style={{
                backgroundColor: '#FF6B6B',
                borderLeftColor: '#FF0000',
                marginTop: Platform.OS === 'ios' ? 50 : 30,
              }}
              text1Style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#FFFFFF',
              }}
              text2Style={{
                fontSize: 14,
                color: '#FFFFFF',
              }}
            />
          ),
          success: (props) => (
            <BaseToast
              {...props}
              style={{
                backgroundColor: '#4CAF50',
                borderLeftColor: '#2E7D32',
                marginTop: Platform.OS === 'ios' ? 50 : 30,
              }}
              text1Style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#FFFFFF',
              }}
              text2Style={{
                fontSize: 14,
                color: '#FFFFFF',
              }}
            />
          ),
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative'
  }
});