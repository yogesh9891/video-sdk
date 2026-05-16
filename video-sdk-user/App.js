import React, { useEffect } from 'react'
import { StatusBar, Platform, Linking } from 'react-native';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import InternetConnectionJSX from './src/components/uniques/internet-connection';

import Screens from './src/screens/_index'
import { useNotifeeNotifications } from './src/utils/notifications'
import useFirebaseMessaging from './src/utils/firebase';
import IncomingCall from './src/components/uniques/incoming-call';
import useSocketInit from './src/hooks/useSocketInit';
import { APP_SOCKET_URI } from './src/utils/constant';
import { SafeAreaView } from 'react-native-safe-area-context';
import COLORS from './src/constants/Colors';
import useAppInit from './src/hooks/useAppInit';
import useAppOpens from './src/hooks/useAppOpens';
import { extractAndStoreTrackingParams } from './src/utils/urlTracking';
import useUnifiedAnalytics from './src/hooks/useUnifiedAnalytics';
import { getStoredTrackingParams } from './src/utils/urlTracking';
import { initializeReferrerTracking } from './src/utils/referrerTracking';



export default function App() {

  useNotifeeNotifications();
  useFirebaseMessaging();
  useAppInit();
  const { socket, isConnected, getSocket } = useSocketInit(`${APP_SOCKET_URI}/app`);
  useAppOpens(isConnected, socket);
  const { updateTrackingParams, logEvent, initializeAllSDKs } = useUnifiedAnalytics();

  // Backend handles install/uninstall tracking automatically from API calls

  // Initialize SDKs only once on app mount
  useEffect(() => {
    // Initialize SDKs only once - the hook handles preventing multiple initializations
    initializeAllSDKs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - only run once on mount

  // Initialize URL tracking on app launch (deferred, non-blocking)
  useEffect(() => {
    // Defer URL tracking to avoid blocking app startup
    const timeoutId = setTimeout(() => {
      const initUrlTracking = async () => {
        try {

          console.log('🔄 Starting URL tracking initialization...');

          // Initialize referrer tracking (for Play Store/App Store referrers)
          try {
            await initializeReferrerTracking();
          } catch (error) {
            console.debug('Error initializing referrer tracking:', error);
          }

          // Get initial URL (non-blocking)
          Linking.getInitialURL().then(async (initialUrl) => {
            console.log('🔄 Initial URL:', initialUrl);
            if (initialUrl) {
              const trackingParams = await extractAndStoreTrackingParams(initialUrl);
              if (trackingParams) {
                updateTrackingParams(trackingParams);
              }
            } else {
              // Check for stored tracking params
              const storedParams = await getStoredTrackingParams();
              if (storedParams) {
                updateTrackingParams(storedParams);
              }
            }
          }).catch(() => { });

          // Listen for deep links while app is running
          const linkingListener = Linking.addEventListener('url', async (event) => {

            console.log('🔄 Deep link URL:', event.url);
            // Process deep link in background (non-blocking)
            setTimeout(async () => {
              try {
                const trackingParams = await extractAndStoreTrackingParams(event.url);
                if (trackingParams) {
                  updateTrackingParams(trackingParams);
                  // logEvent('deep_link_opened', {
                  //   source: trackingParams.source || 'direct',
                  //   url: event.url
                  // }).catch(() => { });
                }
              } catch (error) {
                console.debug('Error processing deep link:', error);
              }
            }, 0);
          });

          return () => {
            linkingListener?.remove();
          };
        } catch (error) {
          console.debug('Error initializing URL tracking:', error);
        }
      };

      initUrlTracking();
    }, 500); // Defer by 500ms

    return () => clearTimeout(timeoutId);
  }, [updateTrackingParams]);

  // Set global socket when available
  React.useEffect(() => {
    if (socket) {
      global.socket = socket;
    }
  }, [socket]);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: COLORS.PRIMARY_COLOR }}
      edges={['top', 'right', 'left', 'bottom']}
    >
      <StatusBar
        barStyle="light-content" // or "dark-content" as needed
        backgroundColor={COLORS.PRIMARY_COLOR}
        translucent={Platform.OS === 'android'} // Only translucent on Android 
      />
      <InternetConnectionJSX />
      <Screens />
      <IncomingCall socket={socket} />
      <Toast />
    </SafeAreaView>
  );
} 