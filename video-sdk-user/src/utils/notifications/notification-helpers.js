/**
 * Unified Notification Helpers
 * 
 * Extracted helper functions to reduce duplication in firebase.js
 * Provides unified notification handling for both iOS and Android platforms
 */

import { Platform } from 'react-native';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { playSound } from '../functions/commons';
import { playIOSNotificationSound, displayIOSNotification } from './ios-notification';
import { ensureChannel } from './channel-manager';

/**
 * Display Android notifications with sound
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 * @param {object} data - Notification data
 * @param {string} soundFile - Sound file name
 * @param {string} notificationType - Type of notification ('default' or 'alarm')
 */
export const displayAndroidNotification = async (title, body, data = {}, soundFile = 'notification.mp3', notificationType = 'default') => {
    if (Platform.OS === 'android') {
        try {
            const channelId = data?.type === 'task' ? 'task_notifications' : 'consultant_waitlist';
            const androidSoundFile = soundFile.replace('.mp3', '');

            const androidConfig = {
                channelId,
                importance: AndroidImportance.HIGH,
                pressAction: {
                    id: 'default',
                },
                vibrationPattern: [300, 500],
                showTimestamp: true,
                timestamp: Date.now(),
            };

            if (data?.type === 'task') {
                androidConfig.sound = 'session_morning'; // Try without extension
                console.log('Setting sound for task notification:', androidConfig.sound);
            }

            // Add alarm-specific configuration
            if (notificationType === 'alarm') {
                androidConfig.category = 'alarm';
                androidConfig.ongoing = false; // Allow swipe to dismiss
                androidConfig.autoCancel = true; // Allow auto-dismiss on swipe
                androidConfig.actions = [
                    {
                        title: 'Dismiss',
                        pressAction: {
                            id: 'dismiss',
                        },
                    },
                    {
                        title: 'Stop Sound',
                        pressAction: {
                            id: 'stop_sound',
                        },
                    },
                ];
            }

            await notifee.displayNotification({
                title,
                body,
                data: data || {}, // Include notification data for tap handling (must be an object)
                android: androidConfig,
            });
            console.log('Android notification displayed successfully with channel:', channelId, 'sound file passed:', soundFile, 'type:', notificationType);

            // Debug: Check if the channel was created properly
            try {
                const channels = await notifee.getChannels();
                const taskChannel = channels.find(ch => ch.id === 'task_notifications');
                console.log('Task channel details:', taskChannel);
            } catch (error) {
                console.error('Error checking channels:', error);
            }
        } catch (error) {
            console.error('Error displaying Android notification:', error);
        }
    }
};

/**
 * Ensure task notification channel exists (Android only)
 * Uses unified channel manager
 * @returns {Promise<string>} Channel ID
 */
export const ensureTaskChannel = async () => {
    return await ensureChannel('task_notifications');
};

/**
 * Handle task notification - unified for both platforms
 * @param {object} notification - Notification object
 * @param {object} data - Notification data
 */
export const handleTaskNotification = async (notification, data) => {
    const title = notification?.title || 'New Task';
    const body = notification?.body || 'You have a new task';
    const soundFile = 'session_morning.mp3';
    
    // Play sound
    playSound(soundFile);
    
    if (Platform.OS === 'ios') {
        await playIOSNotificationSound(soundFile);
        await displayIOSNotification(title, body, data, soundFile);
    } else {
        // Ensure task channel exists for Android
        await ensureTaskChannel();
        
        // Display Android notification with alarm type
        await displayAndroidNotification(title, body, data, soundFile, 'alarm');
    }
};

/**
 * Handle incoming call notification
 * @param {object} data - Notification data with call information
 * @param {function} updateIsCallRecieving - Redux action creator
 * @param {function} dispatch - Redux dispatch function
 * @param {function} openApp - Function to open app (Linking.openURL)
 */
export const handleIncomingCall = (data, updateIsCallRecieving, dispatch, openApp) => {
    dispatch(updateIsCallRecieving({
        isCallRecieving: true,
        currentCallData: {
            callUUID: data?.callId,
            callerName: data?.callerName,
            callerImage: data?.callerImage,
            sessionId: data?.sessionId,
            callMode: data?.callMode,
            callType: 'incoming',
            autoAccept: (data?.autoAccept === 'true' || data?.autoAccept === true)
        }
    }));
    openApp('vedicmeet://open');
};

/**
 * Display default notification - unified for both platforms
 * @param {object} notification - Notification object
 * @param {object} data - Notification data
 * @param {string} soundFile - Sound file to play (default: 'notification.mp3')
 */
export const displayDefaultNotification = async (notification, data, soundFile = 'notification.mp3') => {
    const title = notification?.title || 'New Message';
    const body = notification?.body || 'You have a new message';
    
    if (Platform.OS === 'ios') {
        await playIOSNotificationSound(soundFile);
        await displayIOSNotification(title, body, data);
    } else {
        playSound(soundFile);
        await displayAndroidNotification(title, body, data, soundFile);
    }
};

/**
 * Parse notification params safely
 * @param {string|object} params - Params to parse
 * @returns {object} Parsed params object
 */
export const parseNotificationParams = (params) => {
    if (!params) return {};
    
    try {
        return typeof params === 'string' ? JSON.parse(params) : params;
    } catch (error) {
        console.error('Error parsing notification params:', error);
        return {};
    }
};

/**
 * Navigate to screen from notification
 * @param {string} screen - Screen name to navigate to
 * @param {object|string} params - Navigation params
 * @param {function} navigate - Navigation function
 */
export const navigateFromNotification = (screen, params, navigate) => {
    if (!screen) return;
    
    const navigationParams = parseNotificationParams(params);
    
    // Delay to ensure app is initialized
    setTimeout(() => {
        navigate('app', {
            screen,
            params: navigationParams
        });
    }, 1000);
};

