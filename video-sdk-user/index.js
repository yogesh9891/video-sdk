import React, { useEffect } from 'react';
import { AppRegistry, DeviceEventEmitter, Linking, NativeModules, Platform, AppState } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import RNCallKeep from 'react-native-callkeep';
import { Provider } from 'react-redux';
import { registerGlobals } from '@livekit/react-native';

// Initialize AppStateMonitor service for call state management
import appStateMonitor from './src/services/AppStateMonitor';

import { updateIsCallRecieving } from './src/store/slices/app';
import { name as appName } from './app.json';
import { store } from './src/store/root';
import * as Clarity from '@microsoft/react-native-clarity';
import App from './App';
import { _EVENT_EMITTER_EVENTS } from './src/utils/event-emitter';
import controller from './src/utils/controller/_index';
import Sound from 'react-native-sound';
import { playSound } from './src/utils/functions/commons';

if (__DEV__) {
    // console.log = () => { }; // Disable all console.log
    console.warn = () => { };   // Disable all console.warn
    console.error = () => { };  // Disable all console.error
}

Clarity.initialize('p5i91djuq8', {
    logLevel: Clarity.LogLevel.Verbose
});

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

// Function to handle when system call is cut by user (equivalent to your Swift CXEndCallAction)
const notifyServerCallRejected = async (callUUID) => {
    try {
        const appState = getAppStateDescription(currentAppState);
        const { success, message, data } = await controller.home.callStatus({ type: 'cancel', appState });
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
        const { success, message, data } = await controller.home.callStatus({ type: 'voip_accepted', appState });
    } catch (error) {
        console.log('Error notifying server about call answer:', error);
    }
};

// Setup RNCallKeep event listeners after native module is ready
// Defer setup to ensure native module is fully initialized
const setupCallKeepListeners = () => {
    if (Platform.OS === 'ios' && !global.SystemCallListenersAdded) {
        try {
            // Check if RNCallKeep is available and has addEventListener method
            if (RNCallKeep && typeof RNCallKeep.addEventListener === 'function') {
                // Listen for when user ends call from system UI (equivalent to CXEndCallAction)
                RNCallKeep.addEventListener('endCall', ({ callUUID }) => {
                    notifyServerCallRejected(callUUID);
                });

                RNCallKeep.addEventListener('answerCall', ({ callUUID }) => {
                    notifyServerCallAnswered(callUUID);
                });

                global.SystemCallListenersAdded = true;
                console.log('RNCallKeep event listeners set up successfully');
            } else {
                console.warn('RNCallKeep.addEventListener is not available');
            }
        } catch (error) {
            console.error('Error setting up RNCallKeep event listeners:', error);
        }
    }
};

// Defer setup to next tick to ensure native modules are ready
if (Platform.OS === 'ios') {
    // Use setTimeout to defer until after native modules are initialized
    setTimeout(() => {
        setupCallKeepListeners();
    }, 0);
}

// Listen for app state changes
AppState.addEventListener('change', (nextAppState) => {
    currentAppState = nextAppState;
    
    // Reset call notification flag when app becomes active
    // This ensures incoming calls work after app is opened
    if (nextAppState === 'active' && Platform.OS === 'android') {
        try {
            console.log('[APP_STATE] App became active, resetting call notification flag');
            NativeModules.ReactNativeUtils.resetCallNotificationFlag();
            console.log('[APP_STATE] Successfully reset call notification flag');
        } catch (error) {
            console.log('[APP_STATE] Error resetting call notification flag:', error);
            console.log('[APP_STATE] Error stack:', error?.stack);
        }
    }
    console.log('[APP_STATE] App state changed from', currentAppState, 'to', nextAppState);
});

// Register the background message handler
// NOTE: This will be overridden by the handler in firebase.js if that hook is used
// The handler in firebase.js should handle all message types including incoming_call
console.log('[INDEX] Registering background message handler (may be overridden by firebase.js)');
messaging().setBackgroundMessageHandler(async remoteMessage => {
    try {
        console.log('[BACKGROUND_HANDLER] Message received:', JSON.stringify(remoteMessage));
        const { data, notification } = remoteMessage;
        console.log('[BACKGROUND_HANDLER] Data type:', data?.type);
        console.log('[BACKGROUND_HANDLER] Current app state:', currentAppState);
        
        playSound('incoming_call.mp3');
        if (data?.type == 'incoming_call') {
            console.log('[BACKGROUND_HANDLER] Processing incoming call:', data?.callId);
            console.log('[BACKGROUND_HANDLER] Caller name:', data?.callerName);
            
            store.dispatch(updateIsCallRecieving({
                isCallRecieving: true,
                currentCallData: {
                    callUUID: data?.callId,
                    callerName: data?.callerName,
                    callerImage: data?.callerImage,
                    sessionId: data?.sessionId,
                    callMode: data?.callMode,
                    callType: 'incoming',
                    autoAccept: (data?.autoAccept == 'true') ? true : false
                }
            }));
            
            const callDataString = JSON.stringify({
                callId: data?.callId,
                callerName: data?.callerName,
                callerImage: data?.callerImage,
                sessionId: data?.sessionId,
                callMode: data?.callMode,
            });
            console.log('[BACKGROUND_HANDLER] Calling openIncomingCall with data:', callDataString);
            
            NativeModules.ReactNativeUtils.openIncomingCall(callDataString).then((result) => {
                console.log('[BACKGROUND_HANDLER] openIncomingCall result:', JSON.stringify(result));
                if (result?.success === false) {
                    console.log('[BACKGROUND_HANDLER] Failed to open incoming call:', result?.message);
                } else {
                    console.log('[BACKGROUND_HANDLER] Successfully opened incoming call');
                }
            }).catch((error) => {
                console.log('[BACKGROUND_HANDLER] Error opening incoming call:', error);
                console.log('[BACKGROUND_HANDLER] Error stack:', error?.stack);
            });
            setTimeout(async () => {
                console.log('[BACKGROUND_HANDLER] Resetting call receiving state after 60s');
                store.dispatch(updateIsCallRecieving({
                    isCallRecieving: false,
                    currentCallData: null
                }));
            }, 60000);
        } else if (data?.type === 'task') {
            const sound = new Sound('session_morning.mp3', Sound.MAIN_BUNDLE, error => {
                if (error) return;
                sound.setNumberOfLoops(Platform.OS === 'android' ? 2 : 2);
                sound.play(success => {
                    if (!success) {
                        console.log('Sound playback failed');
                    }
                });

                // Stop sound after 30 seconds
                setTimeout(async () => {
                    if (sound && sound.isPlaying()) {
                        sound.stop();
                        sound.release();
                    }
                }, 30000);
            });
        }
    } catch (error) {
        console.log('error --> ', error);
    }
});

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
// Call this after all modules are loaded to avoid prototype errors
try {
  registerGlobals();
  console.log('LiveKit registerGlobals from @livekit/react-native called successfully.');
} catch (e) {
  console.warn('Failed to call LiveKit registerGlobals:', e.message);
}

const GlobApp = () => {

    return (
        <Provider store={store}>
            <App />
        </Provider>
    )
}

AppRegistry.registerComponent(appName, () => {
    return GlobApp;
});