import { useEffect, useState } from 'react';
import messaging from '@react-native-firebase/messaging';
import { Linking, Platform } from 'react-native';
import { store } from '../store/root';
import { updateIsCallRecieving } from '../store/slices/app';
import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import { playSound, stopCurrentSound } from './functions/commons';
import { createIOSNotificationChannel } from './notifications/ios-notification';
import { initializeDefaultChannels } from './notifications/channel-manager';
import { inAppNotify } from './commons';
import { navigate } from '../screens/_index';
import {
    displayAndroidNotification,
    handleTaskNotification,
    handleIncomingCall,
    displayDefaultNotification,
    navigateFromNotification,
    parseNotificationParams,
} from './notifications/notification-helpers';

// displayAndroidNotification is now imported from notification-helpers.js

export const firebaseToken = async () => {
    return await messaging().getToken();
}
const useFirebaseMessaging = () => {
    const [fcmToken, setFcmToken] = useState(null);
    const [error, setError] = useState(null);

    // Request permission for notifications
    const requestUserPermission = async () => {
        try {
            const authStatus = await messaging().requestPermission();
            const enabled = authStatus === messaging.AuthorizationStatus.AUTHORIZED || authStatus === messaging.AuthorizationStatus.PROVISIONAL;

            if (enabled) {

                // For Android, also check if we can display notifications
                if (Platform.OS === 'android') {
                    const settings = await notifee.getNotificationSettings();
                }
            } else { }
        } catch (err) {
            console.error('Error requesting notification permission:', err);
            setError(err);
        }
    };

    useEffect(() => {
        const createChannel = async () => {
            try {
                // Initialize default channels using unified channel manager
                await initializeDefaultChannels();

                // Create iOS-specific notification channel
                await createIOSNotificationChannel();
            } catch (error) {
                console.error('Error creating notification channels:', error);
            }
        }
        createChannel();
        const setupFirebase = async () => {
            try {
                await requestUserPermission();

                // Listen to foreground messages
                const unsubscribeOnMessage = messaging().onMessage(async remoteMessage => {
                    const { data, notification } = remoteMessage;
                    if (Platform.OS === 'android') {
                        playSound('notification.mp3');
                    }

                    if (data?.type === 'task') {
                        // Use unified task notification handler
                        await handleTaskNotification(notification, data);
                    } else if (data?.type === 'incoming_call') {
                        // Use unified incoming call handler
                        handleIncomingCall(data, updateIsCallRecieving, store.dispatch, Linking.openURL);
                    } else if (data?.screen) {
                        // Parse params if they exist
                        // let navigationParams = {};
                        // if (data.params) {
                        //     try {
                        //         navigationParams = typeof data.params === 'string' ? JSON.parse(data.params) : data.params;
                        //     } catch (error) {
                        //         navigationParams = {};
                        //     }
                        // }

                        // // Navigate to the specified screen
                        // if (data.screen) {
                        //     navigate('app', {
                        //         screen: data.screen,
                        //         params: navigationParams
                        //     });
                        // }

                        // // Play default notification sound
                        // playSound('notification.mp3');
                        // inAppNotify({
                        //     type: 'success',
                        //     title: notification?.title || 'New Message',
                        //     message: notification?.body || 'You have a new message'
                        // });

                        // Use unified default notification handler
                        await displayDefaultNotification(notification, data);
                    } else {
                        // Use unified default notification handler
                        await displayDefaultNotification(notification, data);
                    }
                });

                // Handle notification tap when app is in background/closed
                const unsubscribeOnNotificationOpenedApp = messaging().onNotificationOpenedApp(remoteMessage => {
                    handleNotificationTap(remoteMessage);
                });

                // Handle notification tap when app is completely closed
                messaging()
                    .getInitialNotification()
                    .then(remoteMessage => {
                        if (remoteMessage) {
                            handleNotificationTap(remoteMessage);
                        }
                    });

                // Handle background messages
                // NOTE: This will override the background handler in index.js
                // Make sure to handle all message types here
                console.log('[FIREBASE] Registering background message handler in firebase.js');
                console.log('[FIREBASE] This handler will override the one in index.js');
                const backgroundMessageHandler = messaging().setBackgroundMessageHandler(async remoteMessage => {
                    console.log('[FIREBASE_BG_HANDLER] ===== BACKGROUND MESSAGE RECEIVED =====');
                    console.log('[FIREBASE_BG_HANDLER] Message received:', JSON.stringify(remoteMessage));
                    const { data, notification } = remoteMessage;
                    console.log('[FIREBASE_BG_HANDLER] Data type:', data?.type);
                    console.log('[FIREBASE_BG_HANDLER] Full data:', JSON.stringify(data));
                    console.log('[FIREBASE_BG_HANDLER] Notification:', JSON.stringify(notification));
                    
                    if (data?.type === 'task') {
                        // Use unified task notification handler
                        await handleTaskNotification(notification, data);
                    } else if (data?.type === 'incoming_call') {
                        // Use unified incoming call handler
                        handleIncomingCall(data, updateIsCallRecieving, store.dispatch, Linking.openURL);
                    } else {
                        // Use unified default notification handler
                        await displayDefaultNotification(notification, data);
                    }
                });

                // Cleanup subscriptions on unmount
                return () => {
                    unsubscribeOnMessage();
                    unsubscribeOnNotificationOpenedApp();
                    backgroundMessageHandler();
                };
            } catch (err) {
                console.error('Error setting up Firebase Messaging:', err);
                setError(err);
            }
        };

        // Helper function to handle notification taps
        const handleNotificationTap = (remoteMessage) => {
            const { data, notification } = remoteMessage;
            console.log('Handling notification tap:', { data, notification });

            if (data?.type === 'incoming_call') {
                // Use unified incoming call handler
                handleIncomingCall(data, updateIsCallRecieving, store.dispatch, Linking.openURL);
            } else if (data?.screen) {
                // Use unified navigation helper
                console.log('Navigating to screen from tap:', data.screen, 'with params:', data.params);
                navigateFromNotification(data.screen, data.params, navigate);
            } else {
                // Default behavior: navigate to notification screen
                console.log('Navigating to notification screen from tap');
                navigateFromNotification('NotificationScreen', null, navigate);
            }
        };

        setupFirebase();

        // Add notification action listener for Android
        if (Platform.OS === 'android') {
            // Handle foreground notification events
            const unsubscribeForeground = notifee.onForegroundEvent(({ type, detail }) => {
                if (type === EventType.ACTION_PRESS) {
                    const actionId = detail?.pressAction?.id;
                    if (actionId === 'dismiss') {
                        notifee.cancelNotification(detail?.notification?.id);
                    } else if (actionId === 'stop_sound') {
                        stopCurrentSound();
                    }
                } else if (type === EventType.DISMISSED) {
                    stopCurrentSound();
                } else if (type === EventType.PRESS) {
                }
            });

            // Handle background notification events
            notifee.onBackgroundEvent(async ({ type, detail }) => {
                if (type === EventType.ACTION_PRESS) {
                    const actionId = detail?.pressAction?.id;
                    const notificationData = detail?.notification?.data;

                    if (actionId === 'dismiss') {
                        notifee.cancelNotification(detail?.notification?.id);
                    } else if (actionId === 'stop_sound') {
                        stopCurrentSound();
                    } else if (actionId === 'default') {
                        handleNotificationTapFromNotifee(notificationData);
                    }
                } else if (type === EventType.DISMISSED) {
                    stopCurrentSound();
                } else if (type === EventType.PRESS) {
                    const notificationData = detail?.notification?.data;
                    handleNotificationTapFromNotifee(notificationData);
                }
            });

            // Cleanup notification listeners
            return () => {
                unsubscribeForeground();
            };
        }

        // Helper function to handle notification taps from Notifee
        const handleNotificationTapFromNotifee = (notificationData) => {
            console.log('Handling notification tap from Notifee:', notificationData);

            if (!notificationData) {
                // Default behavior: navigate to notification screen
                console.log('No notification data, navigating to notification screen');
                navigateFromNotification('NotificationScreen', null, navigate);
                return;
            }

            // Parse the notification data
            const data = parseNotificationParams(notificationData);

            if (data?.type === 'incoming_call') {
                console.log("**************************")
                console.log("incoming data : ", {
                    isCallRecieving: true,
                    currentCallData: {
                        callUUID: data?.callId,
                        callerName: data?.callerName,
                        callerImage: data?.callerImage,
                        sessionId: data?.sessionId,
                        callMode: data?.callMode,
                        callType: 'incoming',
                    }
                })
                console.log("**************************")
                // Use unified incoming call handler
                handleIncomingCall(data, updateIsCallRecieving, store.dispatch, Linking.openURL);
            } else if (data?.screen) {
                // Use unified navigation helper
                console.log('Navigating to screen from Notifee tap:', data.screen, 'with params:', data.params);
                navigateFromNotification(data.screen, data.params, navigate);
            } else {
                // Default behavior: navigate to notification screen
                console.log('Navigating to notification screen from Notifee tap');
                navigateFromNotification('NotificationScreen', null, navigate);
            }
        };
    }, []);

    return { fcmToken, error };
};

export default useFirebaseMessaging;
