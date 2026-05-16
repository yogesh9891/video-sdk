import React, { useEffect } from 'react';
import { AppRegistry, Image, InteractionManager, Linking, NativeModules, Platform, NativeEventEmitter, DeviceEventEmitter, AppState, BackHandler } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import { Provider } from 'react-redux';
import { updateIsCallRecieving } from './src/store/slices/app';
import { name as appName } from './app.json';
import { store } from './src/store/root';
import App from './App';
import Sound from 'react-native-sound';
import RNCallKeep from 'react-native-callkeep';
import VoipPushNotification from 'react-native-voip-push-notification';
import notifee, { EventType } from '@notifee/react-native';
import controller from './src/utils/controller/_index';
import AsyncStorage from '@react-native-async-storage/async-storage';
import appEventEmitter, { _EVENT_EMITTER_EVENTS } from './src/utils/event-emitter';
import { registerGlobals } from '@livekit/react-native';

// Polyfill for btoa (base64 encoding) - required for LiveKit in React Native
if (typeof global.btoa === 'undefined') {
  const base64js = require('base64-js');
  global.btoa = (str) => {
    try {
      const bytes = new Uint8Array(str.length);
      for (let i = 0; i < str.length; i++) {
        bytes[i] = str.charCodeAt(i);
      }
      return base64js.fromByteArray(bytes);
    } catch (e) {
      console.error('btoa polyfill error:', e);
      // Fallback using Buffer if available
      if (typeof Buffer !== 'undefined') {
        return Buffer.from(str, 'binary').toString('base64');
      }
      throw new Error('btoa polyfill failed: base64-js or Buffer not available');
    }
  };
}

// Polyfill for atob (base64 decoding) - required for LiveKit in React Native
if (typeof global.atob === 'undefined') {
  const base64js = require('base64-js');
  global.atob = (str) => {
    try {
      const bytes = base64js.toByteArray(str);
      let result = '';
      for (let i = 0; i < bytes.length; i++) {
        result += String.fromCharCode(bytes[i]);
      }
      return result;
    } catch (e) {
      console.error('atob polyfill error:', e);
      // Fallback using Buffer if available
      if (typeof Buffer !== 'undefined') {
        return Buffer.from(str, 'base64').toString('binary');
      }
      throw new Error('atob polyfill failed: base64-js or Buffer not available');
    }
  };
}

// Register WebRTC globals for React Native (required for LiveKit)
try {
  registerGlobals();
  console.log('LiveKit registerGlobals from @livekit/react-native called successfully.');
} catch (e) {
  console.warn('Failed to call LiveKit registerGlobals:', e.message);
}


// if (__DEV__) {
//     // console.log = () => { }; // Disable all console.log
//     console.warn = () => { };   // Disable all console.warn
//     console.error = () => { };  // Disable all console.error
// }

// Track current app state
let currentAppState = AppState.currentState;

// Function to get app state description
const getAppStateDescription = (state) => {
    switch (state) {
        case 'active':
            return 'opened';
        case 'background':
            return 'background';
        case 'inactive':
            return 'killed';
        default:
            return 'unknown';
    }
};

// Global function to stop session start sound
global.stopSessionStartSound = async () => {
    if (global.sessionStartSound && global.sessionStartSound.isPlaying()) {
        global.sessionStartSound.stop();
        global.sessionStartSound.release();
        global.sessionStartSound = null;
        try {
            await notifee.cancelNotification('session_start_sound_control');
        } catch (error) {
            console.log('Error removing session notification:', error);
        }
    }
};

const notifyServerCallRejected = async (callUUID) => {
    try {
        const appState = getAppStateDescription(currentAppState);
        const { success, message, data } = await controller.home.callsStatus({ type: 'cancel', appState });
        if (success) {
            console.log('Server notified successfully about call rejection');
        } else {
            console.log('Failed to notify server:', message);
        }
    } catch (error) {
        console.log('Error notifying server about call rejection:', error);
    }
};

// Function to handle when system call is answered by user
const notifyServerCallAnswered = async (callUUID) => {
    try {
        const appState = getAppStateDescription(currentAppState);
        const { success, message, data } = await controller.home.callsStatus({ type: 'voip_accepted', appState });
    } catch (error) {
        console.log('Error notifying server about call answer:', error);
    }
};



if (Platform.OS === 'ios') {

    if (!global.SystemCallListenersAdded) {
        console.log('Setting up system call rejection listeners');

        // Setup native call handling for locked state
        if (NativeModules.CallActionHandler) {
            NativeModules.CallActionHandler.setupNativeCallHandling();

            // Set auth token for native calls
            AsyncStorage.getItem('user:token').then(token => {
                if (token) {
                    NativeModules.CallActionHandler.setAuthToken(token);
                }
            });
        }

        // Listen for when user ends call from system UI (equivalent to CXEndCallAction)
        RNCallKeep.addEventListener('endCall', ({ callUUID }) => {
            console.log('System call rejected by user:', callUUID);
            notifyServerCallRejected(callUUID);
        });

        RNCallKeep.addEventListener('answerCall', ({ callUUID }) => {
            console.log('System call answered by user:', callUUID);
            notifyServerCallAnswered(callUUID);
        });


        global.SystemCallListenersAdded = true;
    }



    if (!global.VoipListenersAdded) {
        VoipPushNotification.addEventListener('notification', notification => {

            const _callData = {
                isCallRecieving: true,
                currentCallData: {
                    callUUID: notification?.callData?.callId,
                    callerName: notification?.callData?.callerName,
                    callerImage: notification?.callData?.callerImage,
                    sessionId: notification?.callData?.sessionId,
                    callMode: notification?.callData?.callMode,
                    userId: notification?.callData?.userId,
                    onJoinNavigate: (notification?.callData?.onJoinNavigate === 'true') ? true : false,
                    callType: 'incoming',
                    callTimestamp: Date.now(), // Add unique timestamp
                },
                isCallOnGoing: null
            };
            store.dispatch(updateIsCallRecieving(_callData));
        });
        global.VoipListenersAdded = true;
    }
    if (!global.BackgroundVoipListenersAdded) {
        VoipPushNotification.addEventListener('didLoadWithEvents', async (events) => {
            if (events && Array.isArray(events) && events.length > 0) {
                events.forEach(voipPushEvent => {
                    const { name, data } = voipPushEvent;
                    if (name === VoipPushNotification.RNVoipPushRemoteNotificationReceivedEvent) {
                        global.pendingVoipNotification = data?.callData;
                    }
                });
            }
        });
        global.BackgroundVoipListenersAdded = true;
    }
} else {
    if (!NativeModules.ReactNativeUtils) {
        global.RNUtils = true;
        console.error('ReactNativeUtils is not available! Make sure it is properly linked.');
    }
}

// Listen for app state changes
AppState.addEventListener('change', (nextAppState) => {
    currentAppState = nextAppState;
});


// Register the background message handler
messaging().setBackgroundMessageHandler(async remoteMessage => {
    try {
        const { data, notification } = remoteMessage;
        if (data?.type == 'incoming_call') {

            // Use server timestamp if available, otherwise use current time
            const notificationTime = data?.sentAt ? parseInt(data.sentAt) : Date.now();
            const currentTime = Date.now();
            const timeDifference = currentTime - notificationTime;
            const isWithinTimeLimit = timeDifference <= 60000;

            if (!isWithinTimeLimit) {
                return;
            }

            const _callData = {
                isCallRecieving: true,
                currentCallData: {
                    callUUID: data?.callId,
                    callerName: data?.callerName,
                    callerImage: data?.callerImage,
                    sessionId: data?.sessionId,
                    callMode: data?.callMode,
                    userId: data?.userId,
                    onJoinNavigate: (data?.onJoinNavigate === 'true') ? true : false,
                    callType: 'incoming',
                    callTimestamp: Date.now(), // Add unique timestamp
                },
                isCallOnGoing: null
            };
            store.dispatch(updateIsCallRecieving(_callData));

            if (Platform.OS === 'android') {
                NativeModules.ReactNativeUtils.openIncomingCall(JSON.stringify({
                    callId: data?.callId,
                    callerName: data?.callerName,
                    callerImage: data?.callerImage,
                    sessionId: data?.sessionId,
                    callMode: data?.callMode,
                }));
            }

            setTimeout(async () => {
                store.dispatch(updateIsCallRecieving({
                    isCallRecieving: false,
                    currentCallData: null,
                    isCallOnGoing: null
                }));
            }, 60000);
        } else if (data?.type == 'session_start') {
            // Create a notification for session start
            const createSessionNotification = async () => {
                try {
                    // Create channel for session notifications
                    const channelId = await notifee.createChannel({
                        id: 'session_start',
                        name: 'Session Start',
                        importance: 4, // High importance
                    });

                    // Display notification
                    await notifee.displayNotification({
                        id: 'session_start_sound_control', // Unique ID for this specific notification
                        title: notification?.title,
                        body: notification?.body,
                        android: {
                            channelId,
                            importance: 4,
                            ongoing: false, // Allow dismissal
                            autoCancel: true,
                            showTimestamp: true,
                        },
                        ios: {
                            foregroundPresentationOptions: {
                                alert: true,
                                badge: true,
                                sound: 'session_start.mp3', // Use custom sound file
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
                        if (type === EventType.DISMISSED) {
                            console.log('Session notification dismissed (background), stopping sound');
                            if (sound && sound.isPlaying()) {
                                sound.stop();
                                sound.release();
                            }
                        }
                    });

                } catch (error) {
                    console.error('Error creating session notification:', error);
                }
            };

            const sound = new Sound('session_start.mp3', Sound.MAIN_BUNDLE, error => {
                if (error) {
                    console.log('Failed to load the sound', error);
                    return;
                }

                // Store sound reference globally for background event handler
                global.sessionStartSound = sound;

                sound.setNumberOfLoops(-1);
                sound.play(success => {
                    if (!success) {
                        console.log('Sound playback failed');
                    }
                });

                // Create notification when sound starts
                createSessionNotification();

                // Stop sound after 30 seconds
                setTimeout(async () => {
                    if (sound && sound.isPlaying()) {
                        sound.stop();
                        sound.release();
                        global.sessionStartSound = null;

                        // Remove the notification when sound stops automatically
                        try {
                            await notifee.cancelNotification('session_start_sound_control');
                        } catch (error) {
                            console.log('Error removing session notification:', error);
                        }
                    }
                }, 30000);
            });
        } else if (data?.type == 'online_status') {
            // Create a notification for session start
            const createOnlineStatusNotification = async () => {
                try {
                    // Create channel for session notifications
                    const channelId = await notifee.createChannel({
                        id: 'session_start',
                        name: 'Session Start',
                        importance: 4, // High importance
                    });

                    // Display notification
                    await notifee.displayNotification({
                        id: 'session_start_sound_control', // Unique ID for this specific notification
                        title: notification?.title,
                        body: notification?.body,
                        android: {
                            channelId,
                            importance: 4,
                            ongoing: false, // Allow dismissal
                            autoCancel: true,
                            showTimestamp: true,
                        },
                        ios: {
                            foregroundPresentationOptions: {
                                alert: true,
                                badge: true,
                                sound: 'online_status.mp3', // Use custom sound file
                            },
                        },
                    });

                    // Listen for notification dismissal - only for session start notification
                    const unsubscribe = notifee.onForegroundEvent(({ type, detail }) => {
                        if (type === EventType.DISMISSED &&
                            (detail.notification?.id === 'session_start_sound_control' || detail.notification?.android?.channelId === 'session_start')) {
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
                        if (type === EventType.DISMISSED) {
                            console.log('Session notification dismissed (background), stopping sound');
                            if (sound && sound.isPlaying()) {
                                sound.stop();
                                sound.release();
                            }
                        }
                    });

                } catch (error) {
                    console.error('Error creating session notification:', error);
                }
            };

            const sound = new Sound('online_status.mp3', Sound.MAIN_BUNDLE, error => {
                if (error) {
                    console.log('Failed to load the sound', error);
                    return;
                }

                // Store sound reference globally for background event handler
                global.sessionStartSound = sound;
                sound.play(success => {
                    if (!success) {
                        console.log('Sound playback failed');
                    }
                });

                // Create notification when sound starts
                createOnlineStatusNotification();

                // Stop sound after 30 seconds
                setTimeout(async () => {
                    if (sound && sound.isPlaying()) {
                        sound.stop();
                        sound.release();
                        global.sessionStartSound = null;

                        // Remove the notification when sound stops automatically
                        try {
                            await notifee.cancelNotification('session_start_sound_control');
                        } catch (error) {
                            console.log('Error removing session notification:', error);
                        }
                    }
                }, 5000);
            });
        }
        // else if (data?.type == "end_call") {
        //     // Use DeviceEventEmitter for background compatibility (works across JS contexts)
        //     DeviceEventEmitter.emit(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, {
        //         type: 'stop',
        //         value: true
        //     });
        //     // Also emit on appEventEmitter for foreground compatibility
        //     appEventEmitter.emit(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, {
        //         type: 'stop',
        //         value: true
        //     });
        // }
    } catch (error) {
        console.error('Error opening incoming call:', error);
    }
});

// Register WebRTC globals for React Native (required for LiveKit)
// Call this after all modules are loaded to avoid prototype errors


const GlobApp = () => {

    return (
        <Provider store={store}>
            <App />
        </Provider>
    )
}

AppRegistry.registerComponent(appName, () => GlobApp);