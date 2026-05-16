import { useEffect, useState } from 'react';
import messaging from '@react-native-firebase/messaging';
import { Linking, Platform, AppState } from 'react-native';
import VoipPushNotification from 'react-native-voip-push-notification';
import { store } from '../store/root';
import { updateIsCallRecieving } from '../store/slices/app';
import { playSound, playSoundSimple } from './functions/commons';
import notifee, { EventType } from '@notifee/react-native';
import Sound from 'react-native-sound';
import { navigate } from '../screens/_index';

// Global flag to track if Firebase is initialized
let isFirebaseInitialized = false;

// Function to reset Firebase initialization flag (call this before restart)
export const resetFirebaseInitialization = () => {
    console.log('🔄 Resetting Firebase initialization flag for restart...');
    isFirebaseInitialized = false;
    // Clear any global sound references
    if (global.sessionStartSound) {
        global.sessionStartSound.stop();
        global.sessionStartSound.release();
        global.sessionStartSound = null;
    }
};

// Function to reinitialize Firebase messaging after restart
export const reinitializeFirebaseMessaging = async () => {
    try {
        console.log('🔄 Reinitializing Firebase messaging after restart...');

        // Clear any existing listeners
        if (isFirebaseInitialized) {
            console.log('🧹 Cleaning up existing Firebase listeners...');
            // Note: Firebase doesn't provide a direct cleanup method, but we can re-register
        }

        // Request permissions again
        const authStatus = await messaging().requestPermission();
        const enabled = authStatus === messaging.AuthorizationStatus.AUTHORIZED || authStatus === messaging.AuthorizationStatus.PROVISIONAL;

        if (enabled) {
            console.log('✅ Firebase notification permissions re-granted.');
        }

        // Re-request notifee permissions
        try {
            const notifeeSettings = await notifee.requestPermission();
            console.log('✅ Notifee permission settings re-established:', notifeeSettings);
        } catch (notifeeErr) {
            console.error('❌ Error requesting notifee permission after restart:', notifeeErr);
        }

        // Re-create notification channels
        await ensureNotificationChannels();

        // Re-register background message handler
        await registerBackgroundMessageHandler();

        isFirebaseInitialized = true;
        console.log('✅ Firebase messaging reinitialized successfully');

    } catch (error) {
        console.error('❌ Error reinitializing Firebase messaging:', error);
        isFirebaseInitialized = false;
    }
};

// Function to manually trigger Firebase reinitialization (for testing)
export const manualReinitializeFirebase = async () => {
    console.log('🔄 Manual Firebase reinitialization triggered...');
    isFirebaseInitialized = false;
    await reinitializeFirebaseMessaging();
};

// Function to check Firebase initialization status
export const checkFirebaseStatus = () => {
    console.log('📊 Firebase initialization status:', isFirebaseInitialized);
    return isFirebaseInitialized;
};

// Helper function to ensure notification channels are created
const ensureNotificationChannels = async () => {
    try {
        // Create session start channel
        await notifee.createChannel({
            id: 'session_start',
            name: 'Session Start',
            importance: 4, // High importance
            sound: 'session_start.mp3',
            vibration: true,
            lights: true,
            visibility: 1, // Public visibility
        });

        // Create general notifications channel
        await notifee.createChannel({
            id: 'general_notifications',
            name: 'General Notifications',
            importance: 3, // Default importance
            sound: 'notification.mp3',
            vibration: true,
        });

        console.log('✅ Android notification channels re-created successfully');
    } catch (error) {
        console.error('❌ Error creating notification channels:', error);
    }
};

// Helper function to register background message handler
const registerBackgroundMessageHandler = async () => {
    try {
        messaging().setBackgroundMessageHandler(async remoteMessage => {
            console.log("🔔 ********** Background Message Received (Reinitialized) **********")
            console.log("📨 remoteMessage : ", remoteMessage)
            console.log("🔔 ********** Background Message Received (Reinitialized) **********")
            const { data, notification } = remoteMessage;

            console.log("📋 Background notification type:", data?.type);
            console.log("📋 Background notification data:", data);

            // Play notification sound for all notifications based on type
            if (data?.type) {
                await playNotificationSound(data.type);
            } else {
                console.log("⚠️ No background notification type found, skipping sound");
            }

            if (data?.type == 'incoming_call') {
                console.log("📞 Handling background incoming call notification");
                store.dispatch(updateIsCallRecieving({
                    isCallRecieving: true,
                    currentCallData: {
                        callUUID: data?.callId,
                        callerName: data?.callerName,
                        callerImage: data?.callerImage,
                        sessionId: data?.sessionId,
                        callMode: data?.callMode,
                        userId: data?.userId,
                        callType: 'incoming',
                    },
                    isCallOnGoing: null
                }));
                await Linking.openURL('vedicmeetconsultant://open');
            }
            else if (data?.type == 'session_start') {
                console.log("session_start background notification received")

                // Play session sound immediately for background
                const playSessionSound = () => {
                    const sound = new Sound('session_start.mp3', Sound.MAIN_BUNDLE, error => {
                        if (error) {
                            console.log('Failed to load session_start.mp3, trying session_start.mp3', error);
                            // Fallback to session_start.mp3
                            const fallbackSound = new Sound('session_start.mp3', Sound.MAIN_BUNDLE, fallbackError => {
                                if (fallbackError) {
                                    console.log('Failed to load fallback sound', fallbackError);
                                    return;
                                }

                                global.sessionStartSound = fallbackSound;
                                fallbackSound.setNumberOfLoops(-1);
                                fallbackSound.play(success => {
                                    if (!success) {
                                        console.log('Fallback sound playback failed');
                                    } else {
                                        console.log('Background session sound started playing');
                                    }
                                });
                            });
                            return;
                        }

                        // Store sound reference globally
                        global.sessionStartSound = sound;

                        sound.setNumberOfLoops(-1);
                        sound.play(success => {
                            if (!success) {
                                console.log('Background session sound playback failed');
                            } else {
                                console.log('Background session sound started playing');
                            }
                        });
                    });
                };

                // Create a notification for session start
                const createSessionNotification = async () => {
                    try {
                        // Create channel for session notifications with proper Android configuration
                        const channelId = await notifee.createChannel({
                            id: 'session_start',
                            name: 'Session Start',
                            importance: 4, // High importance
                            sound: 'session_start.mp3', // Custom sound
                            vibration: true,
                            lights: true,
                            visibility: 1, // Public visibility
                        });

                        // Display notification with enhanced Android configuration
                        await notifee.displayNotification({
                            id: 'session_start_sound_control', // Unique ID for this specific notification
                            title: data?.title,
                            body: data?.body,
                            data: data,
                            android: {
                                channelId,
                                importance: 4,
                                ongoing: false, // Allow dismissal
                                autoCancel: true,
                                showTimestamp: true,
                                timestamp: Date.now(),
                                smallIcon: 'ic_launcher', // Make sure this icon exists
                                largeIcon: 'ic_launcher',
                                lights: [0xFF0000, 300, 600], // Red light with pattern
                                vibrationPattern: [300, 500],
                                pressAction: {
                                    id: 'default',
                                },
                                actions: [
                                    {
                                        title: 'Dismiss',
                                        pressAction: {
                                            id: 'dismiss',
                                        },
                                    },
                                ],
                                // Ensure notification appears in status bar
                                visibility: 1, // Public
                                category: 'alarm',
                                // Additional properties for better visibility
                                showWhen: true,
                                when: Date.now(),
                                number: 1,
                                // Make it more prominent
                                priority: 'high',
                                // Ensure it shows even with DND
                                bypassDnd: true,
                                // Make it dismissible
                                ongoing: false,
                                autoCancel: true,
                                // Add swipe to dismiss
                                swipeDismiss: true,
                            },
                            ios: {
                                foregroundPresentationOptions: {
                                    alert: true,
                                    badge: true,
                                    sound: true, // Enable sound for iOS notifications
                                },
                            },
                        });

                        // Listen for notification dismissal - only for session start notification
                        const unsubscribe = notifee.onForegroundEvent(({ type, detail }) => {
                            if (type === EventType.DISMISSED &&
                                (detail.notification?.id === 'session_start_sound_control' ||
                                    detail.notification?.android?.channelId === 'session_start')) {
                                console.log('Session notification dismissed, stopping sound');
                                if (global.sessionStartSound && global.sessionStartSound.isPlaying()) {
                                    global.sessionStartSound.stop();
                                    global.sessionStartSound.release();
                                    global.sessionStartSound = null;
                                }
                                unsubscribe();
                            }
                        });

                        // Also listen for background dismissal
                        notifee.onBackgroundEvent(async ({ type, detail }) => {
                            console.log("🔔 ********** Background Event Received **********")
                            console.log("📨 detail : ", detail)
                            console.log("🔔 ********** Background Event Received **********")
                            if (type === EventType.DISMISSED) {
                                console.log('Session notification dismissed (background), stopping sound');
                                if (global.sessionStartSound && global.sessionStartSound.isPlaying()) {
                                    global.sessionStartSound.stop();
                                    global.sessionStartSound.release();
                                    global.sessionStartSound = null;
                                }
                            }
                        });

                    } catch (error) {
                        console.error('Error creating session notification:', error);
                    }
                };

                // Start playing sound immediately
                playSessionSound();

                // Create notification when sound starts
                createSessionNotification();

                // Stop sound after 30 seconds
                setTimeout(async () => {
                    if (global.sessionStartSound && global.sessionStartSound.isPlaying()) {
                        global.sessionStartSound.stop();
                        global.sessionStartSound.release();
                        global.sessionStartSound = null;

                        // Remove the notification when sound stops automatically
                        try {
                            await notifee.cancelNotification('session_start_sound_control');
                        } catch (error) {
                            console.log('Error removing session notification:', error);
                        }
                    }
                }, 30000);
            }
            else {
                // For other notification types in background, create a proper notification
                if (data?.type) {
                    await playNotificationSound(data.type);

                    // Create a notification for other types as well
                    try {
                        const channelId = await notifee.createChannel({
                            id: 'general_notifications',
                            name: 'General Notifications',
                            importance: 3, // Default importance
                            sound: 'notification.mp3',
                            vibration: true,
                        });

                        await notifee.displayNotification({
                            id: `notification_${Date.now()}`, // Unique ID
                            title: notification?.title || 'New Notification',
                            body: notification?.body || 'You have a new notification',
                            data: data,
                            android: {
                                channelId,
                                importance: 3,
                                ongoing: false,
                                autoCancel: true,
                                showTimestamp: true,
                                smallIcon: 'ic_launcher',
                                pressAction: {
                                    id: 'default',
                                },
                                visibility: 1, // Public
                            },
                            ios: {
                                foregroundPresentationOptions: {
                                    alert: true,
                                    badge: true,
                                    sound: true, // Enable sound for iOS notifications
                                },
                            },
                        });
                    } catch (error) {
                        console.error('Error creating general notification:', error);
                    }
                } else {
                    console.log("⚠️ No background notification type found, skipping sound and notification");
                }
            }
        });

        console.log('✅ Background message handler re-registered successfully');
    } catch (error) {
        console.error('❌ Error registering background message handler:', error);
    }
};

export const firebaseToken = async () => {
    return await messaging().getToken();
}

export const checkNotificationPermissionStatus = async () => {
    try {
        const settings = await notifee.getNotificationSettings();
        console.log('Notification settings:', settings);
        return settings.authorizationStatus === 1; // Authorized
    } catch (error) {
        console.error('Error checking notification permissions:', error);
        return false;
    }
}

export const getVOIPNOtificationToken = async () => {
    return new Promise((resolve, reject) => {
        let resolved = false;

        const onRegister = (token) => {
            if (!resolved) {
                resolved = true;
                cleanup();
                resolve(token);
            }
        };

        const onError = (err) => {
            console.log('error voip : ', err)
            if (!resolved) {
                resolved = true;
                cleanup();
                reject(err instanceof Error ? err : new Error(JSON.stringify(err)));
            }
        };

        function cleanup() {
            VoipPushNotification.removeEventListener('register', onRegister);
            VoipPushNotification.removeEventListener('didLoadWithEvents', onError);
        }

        VoipPushNotification.addEventListener('register', onRegister);
        VoipPushNotification.addEventListener('didLoadWithEvents', onError);

        try {
            VoipPushNotification.registerVoipToken();
        } catch (err) {
            onError(err);
        }

        // Optionally, add a timeout to avoid hanging forever
        setTimeout(() => {
            if (!resolved) {
                resolved = true;
                cleanup();
                reject(new Error('VOIP token registration timed out'));
            }
        }, 15000); // 15 seconds timeout
    });
}

export const removeFcmToken = async (token) => {
    await messaging().deleteToken(token);
}

// Helper function to play appropriate sound based on notification type
export const playNotificationSound = async (notificationType) => {
    try {
        let soundFile = 'notification.mp3'; // Default sound

        // Choose appropriate sound based on notification type
        if (notificationType === 'session_start') {
            soundFile = 'session_start.mp3'; // Use session_start.mp3
            console.log('🎵 Playing session_start sound for session_start');
        } else if (notificationType === 'incoming_call') {
            soundFile = 'notification.mp3';
            console.log('🎵 Playing incoming_call sound');
        } else {
            console.log('🎵 Playing default notification sound');
        }

        console.log(`🎵 Playing sound for ${notificationType}: ${soundFile}`);

        if (Platform.OS === 'ios') {
            console.log('📱 iOS: Using playSoundSimple');
            await playSoundSimple(soundFile);
        } else {
            console.log('🤖 Android: Using playSound');
            await playSound(soundFile);
        }
        console.log('✅ Notification sound played successfully');
    } catch (error) {
        console.error('❌ Failed to play notification sound:', error);
        // Fallback to default sound
        try {
            console.log('🔄 Trying fallback sound...');
            if (Platform.OS === 'ios') {
                await playSoundSimple('notification.mp3');
            } else {
                await playSound('notification.mp3');
            }
            console.log('✅ Fallback sound played successfully');
        } catch (fallbackError) {
            console.error('❌ Failed to play fallback sound:', fallbackError);
        }
    }
};


// Request permission for notifications
const requestUserPermission = async () => {
    try {
        // Request Firebase messaging permissions
        const authStatus = await messaging().requestPermission();
        const enabled = authStatus === messaging.AuthorizationStatus.AUTHORIZED || authStatus === messaging.AuthorizationStatus.PROVISIONAL;

        if (enabled) {
            console.log('Firebase notification permissions granted.');
        }

        // Also request notifee permissions (important for Android)
        try {
            const notifeeSettings = await notifee.requestPermission();
            console.log('Notifee permission settings:', notifeeSettings);

            if (notifeeSettings.authorizationStatus === 1) { // AUTHORIZED
                console.log('Notifee notification permissions granted.');
            } else {
                console.log('Notifee notification permissions not granted:', notifeeSettings.authorizationStatus);
            }
        } catch (notifeeErr) {
            console.error('Error requesting notifee permission:', notifeeErr);
        }
    } catch (err) {
        console.error('Error requesting notification permission:', err);
        setError(err);
    }
};

const handleNotificationTap = (remoteMessage) => {
    setTimeout(() => {
        navigate('app', {
            screen: 'notification'
        });
    }, 1000);
}

const useFirebaseMessaging = () => {
    const [fcmToken, setFcmToken] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        let unsubscribeOnMessage = null;
        let unsubscribeOnNotificationOpenedApp = null;

        const setupFirebase = async () => {
            try {
                // Check if Firebase is already initialized
                if (isFirebaseInitialized) {
                    console.log('🔄 Firebase already initialized, reinitializing...');
                    await reinitializeFirebaseMessaging();
                    return;
                }

                await requestUserPermission();

                // Ensure notification channels are created for Android
                await ensureNotificationChannels();

                // Listen to foreground messages
                unsubscribeOnMessage = messaging().onMessage(async remoteMessage => {
                    const { data, notification } = remoteMessage;
                    if (data?.type) {
                        await playNotificationSound(data.type);
                    }
                    if (data?.type == 'incoming_call') {
                        // Check if notification is within 60 seconds (not stale)
                        const notificationTime = data?.sentAt ? parseInt(data.sentAt) : Date.now();
                        const currentTime = Date.now();
                        const timeDifference = currentTime - notificationTime;
                        const isWithinTimeLimit = timeDifference <= 60000; // 60 seconds

                        if (!isWithinTimeLimit) {
                            return;
                        }

                        store.dispatch(updateIsCallRecieving({
                            isCallRecieving: true,
                            currentCallData: {
                                callUUID: data?.callId,
                                callerName: data?.callerName,
                                callerImage: data?.callerImage,
                                sessionId: data?.sessionId,
                                roomId: data?.roomId,
                                callMode: data?.callMode,
                                userId: data?.userId,
                                onJoinNavigate: (data?.onJoinNavigate === 'true') ? true : false,
                                callType: 'incoming',
                                callTimestamp: Date.now(), // Add unique timestamp
                            },
                            isCallOnGoing: null
                        }));
                        await Linking.openURL('vedicmeetconsultant://open');
                    } else if (data?.type == 'session_start') {
                        const playSessionSound = () => {
                            const sound = new Sound('session_start.mp3', Sound.MAIN_BUNDLE, error => {
                                if (error) {
                                    console.log('Failed to load session_start.mp3', error);
                                    return;
                                }

                                // Store sound reference globally
                                global.sessionStartSound = sound;

                                sound.setNumberOfLoops(-1);
                                sound.play(success => {
                                    if (!success) {
                                        console.log('Session sound playback failed');
                                    } else {
                                        console.log('Session sound started playing');
                                    }
                                });
                            });
                        };

                        // Create a notification for session start
                        const createSessionNotification = async () => {
                            try {
                                // Create channel for session notifications with proper Android configuration
                                const channelId = await notifee.createChannel({
                                    id: 'session_start',
                                    name: 'Session Start',
                                    importance: 4, // High importance
                                    sound: 'session_start.mp3', // Custom sound
                                    vibration: true,
                                    lights: true,
                                    visibility: 1, // Public visibility
                                });

                                // Display notification with enhanced Android configuration
                                await notifee.displayNotification({
                                    id: 'session_start_sound_control', // Unique ID for this specific notification
                                    title: notification?.title,
                                    body: notification?.body,
                                    data: data,
                                    android: {
                                        channelId,
                                        importance: 4,
                                        ongoing: false, // Allow dismissal
                                        autoCancel: true,
                                        showTimestamp: true,
                                        timestamp: Date.now(),
                                        smallIcon: 'ic_launcher', // Make sure this icon exists
                                        pressAction: {
                                            id: 'default',
                                        },
                                        actions: [
                                            {
                                                title: 'Dismiss',
                                                pressAction: {
                                                    id: 'dismiss',
                                                },
                                            },
                                        ],
                                        // Ensure notification appears in status bar
                                        visibility: 1, // Public
                                        category: 'alarm',
                                        // Additional properties for better visibility
                                        showWhen: true,
                                        when: Date.now(),
                                        number: 1,
                                        // Make it dismissible
                                        ongoing: false,
                                        autoCancel: true,
                                        // Add swipe to dismiss
                                        swipeDismiss: true,
                                    },
                                    ios: {
                                        foregroundPresentationOptions: {
                                            alert: true,
                                            badge: true,
                                            sound: false, // Don't play sound since we're already playing session sound
                                        },
                                    },
                                });

                                // Listen for notification dismissal and actions - only for session start notification
                                const unsubscribe = notifee.onForegroundEvent(async ({ type, detail }) => {
                                    console.log('Foreground event received:', { type, detail });

                                    if (type === EventType.DISMISSED &&
                                        (detail.notification?.id === 'session_start_sound_control' ||
                                            detail.notification?.android?.channelId === 'session_start')) {
                                        console.log('Session notification dismissed, stopping sound');
                                        if (global.sessionStartSound && global.sessionStartSound.isPlaying()) {
                                            global.sessionStartSound.stop();
                                            global.sessionStartSound.release();
                                            global.sessionStartSound = null;
                                        }
                                        unsubscribe();
                                    }

                                    // Handle dismiss action button
                                    if (type === EventType.ACTION_PRESS && detail.pressAction?.id === 'dismiss') {
                                        console.log('Dismiss button pressed, stopping sound');
                                        if (global.sessionStartSound && global.sessionStartSound.isPlaying()) {
                                            global.sessionStartSound.stop();
                                            global.sessionStartSound.release();
                                            global.sessionStartSound = null;
                                        }
                                        // Cancel the notification
                                        try {
                                            await notifee.cancelNotification('session_start_sound_control');
                                        } catch (error) {
                                            console.log('Error canceling notification:', error);
                                        }
                                    }
                                });

                                // Also listen for background dismissal
                                notifee.onBackgroundEvent(async ({ type, detail }) => {
                                    console.log("🔔 ********** Background Event Received **********")
                                    console.log("📨 detail : ", detail)
                                    console.log("🔔 ********** Background Event Received **********")
                                    if (type === EventType.DISMISSED) {
                                        console.log('Session notification dismissed (background), stopping sound');
                                        if (global.sessionStartSound && global.sessionStartSound.isPlaying()) {
                                            global.sessionStartSound.stop();
                                            global.sessionStartSound.release();
                                            global.sessionStartSound = null;
                                        }
                                    }

                                    // Handle dismiss action button in background
                                    if (type === EventType.ACTION_PRESS && detail.pressAction?.id === 'dismiss') {
                                        console.log('Dismiss button pressed (background), stopping sound');
                                        if (global.sessionStartSound && global.sessionStartSound.isPlaying()) {
                                            global.sessionStartSound.stop();
                                            global.sessionStartSound.release();
                                            global.sessionStartSound = null;
                                        }
                                        // Cancel the notification
                                        try {
                                            await notifee.cancelNotification('session_start_sound_control');
                                        } catch (error) {
                                            console.log('Error canceling notification:', error);
                                        }
                                    }
                                });

                            } catch (error) {
                                console.error('Error creating session notification:', error);
                            }
                        };

                        // Start playing sound immediately
                        playSessionSound();

                        // Create notification when sound starts
                        createSessionNotification();

                        // Stop sound after 30 seconds
                        setTimeout(async () => {
                            if (global.sessionStartSound && global.sessionStartSound.isPlaying()) {
                                global.sessionStartSound.stop();
                                global.sessionStartSound.release();
                                global.sessionStartSound = null;

                                // Remove the notification when sound stops automatically
                                try {
                                    await notifee.cancelNotification('session_start_sound_control');
                                } catch (error) {
                                    console.log('Error removing session notification:', error);
                                }
                            }
                        }, 30000);
                    } else {
                        try {
                            const channelId = await notifee.createChannel({
                                id: 'general_notifications',
                                name: 'General Notifications',
                                importance: 3, // Default importance
                                sound: 'notification.mp3',
                                vibration: true,
                            });
                            await notifee.displayNotification({
                                id: `notification_${Date.now()}`, // Unique ID
                                title: notification?.title || 'New Notification',
                                body: notification?.body || 'You have a new notification',
                                data: data,
                                android: {
                                    channelId,
                                    importance: 3,
                                    ongoing: false,
                                    autoCancel: true,
                                    showTimestamp: true,
                                    smallIcon: 'ic_launcher',
                                    pressAction: {
                                        id: 'default',
                                    },
                                    visibility: 1, // Public
                                },
                                ios: {
                                    foregroundPresentationOptions: {
                                        alert: true,
                                        badge: true,
                                        sound: true, // Enable sound for iOS notifications
                                    },
                                },
                            });
                        } catch (error) {
                            console.error('Error creating general notification:', error);
                        }
                    }
                });

                unsubscribeOnNotificationOpenedApp = messaging()
                    .onNotificationOpenedApp(remoteMessage => {
                        handleNotificationTap(remoteMessage);
                    });

                // Handle notification tap when app is completely closed
                const initialMessage = await messaging().getInitialNotification();
                if (initialMessage) {
                    handleNotificationTap(initialMessage);
                }

            } catch (err) {
                console.error('Error setting up Firebase Messaging:', err);
                setError(err);
            }
        };

        setupFirebase();

        // ✅ CORRECT CLEANUP FUNCTION
        return () => {
            if (unsubscribeOnMessage) unsubscribeOnMessage();
            if (unsubscribeOnNotificationOpenedApp) unsubscribeOnNotificationOpenedApp();
        };

    }, []);

    return { fcmToken, error };
};


export default useFirebaseMessaging;
