/**
 * Unified Notification Service
 * 
 * Centralized notification service that consolidates all notification display functions.
 * Provides a single API for all notification types across the app.
 */

import { Platform } from 'react-native';
import notifee, { AndroidColor, AndroidImportance } from '@notifee/react-native';
import { ensureChannel } from './channel-manager';
import { displayAndroidNotification, displayDefaultNotification } from './notification-helpers';
import { playIOSNotificationSound, displayIOSNotification } from './ios-notification';
import { playSound } from '../functions/commons';

/**
 * Notification Types
 */
export const NOTIFICATION_TYPES = {
    TASK: 'task',
    CALL: 'call',
    INCOMING_CALL: 'incoming_call',
    DEFAULT: 'default',
    SIMPLE: 'simple',
};

/**
 * Unified notification display function
 * Handles all notification types with platform-specific logic
 * 
 * @param {object} options - Notification options
 * @param {string} options.type - Notification type (task, call, default, etc.)
 * @param {string} options.title - Notification title
 * @param {string} options.body - Notification body
 * @param {object} options.data - Notification data
 * @param {string} options.soundFile - Sound file name
 * @param {object} options.androidConfig - Additional Android-specific config
 * @param {object} options.iosConfig - Additional iOS-specific config
 */
export const displayNotification = async ({
    type = NOTIFICATION_TYPES.DEFAULT,
    title,
    body,
    data = {},
    soundFile = 'notification.mp3',
    androidConfig = {},
    iosConfig = {},
}) => {
    try {
        // Handle task notifications
        if (type === NOTIFICATION_TYPES.TASK) {
            await displayTaskNotification({ title, body, data });
            return;
        }

        // Handle call notifications
        if (type === NOTIFICATION_TYPES.CALL || type === NOTIFICATION_TYPES.INCOMING_CALL) {
            await displayCallNotificationUnified({ title, body, data, type });
            return;
        }

        // Handle default notifications
        await displayDefaultNotification(
            { title, body },
            data,
            soundFile
        );
    } catch (error) {
        console.error('Error displaying notification:', error);
    }
};

/**
 * Display task notification (unified)
 */
const displayTaskNotification = async ({ title, body, data }) => {
    const soundFile = 'session_morning.mp3';
    playSound(soundFile);

    if (Platform.OS === 'ios') {
        await playIOSNotificationSound(soundFile);
        await displayIOSNotification(title, body, data, soundFile);
    } else {
        await ensureChannel('task_notifications');
        await displayAndroidNotification(title, body, data, soundFile, 'alarm');
    }
};

/**
 * Unified call notification display
 * Consolidates all call notification variants
 */
export const displayCallNotificationUnified = async ({
    consultantName,
    consultantImage,
    callType = 'audio',
    title,
    body,
    data = {},
    notificationId = 'active_call_notification',
    showTimer = false,
    timeRemaining = 0,
    isWaitlist = false,
}) => {
    try {
        // Ensure call channel exists
        const channelId = await ensureChannel('call_notification');

        // Format body text
        let notificationBody = body;
        if (!notificationBody) {
            const callTypeFormatted = callType.charAt(0).toUpperCase() + callType.slice(1);
            if (isWaitlist) {
                const timerText = showTimer && timeRemaining > 0
                    ? ` • ⏱️ ${Math.floor(timeRemaining / 60)}:${(timeRemaining % 60).toString().padStart(2, '0')}`
                    : '';
                notificationBody = `${consultantName} • ${callTypeFormatted} Call${timerText}`;
            } else {
                notificationBody = `${consultantName} • ${callTypeFormatted} Call`;
            }
        }

        // Format title
        const notificationTitle = title || (isWaitlist 
            ? `⏳ You're in the waiting list`
            : `📞 Call in Progress`);

        // Android configuration
        const androidConfig = {
            channelId: channelId || 'call_notification',
            importance: AndroidImportance.HIGH,
            color: AndroidColor.RED,
            ongoing: true,
            smallIcon: 'ic_launcher',
            largeIcon: consultantImage,
            pressAction: {
                id: 'default',
            },
            showTimestamp: true,
            timestamp: Date.now(),
            visibility: AndroidImportance.PUBLIC,
            category: 'call',
            priority: 'high',
            ...(isWaitlist ? {} : {
                lights: [AndroidColor.RED, 300, 600],
                vibrationPattern: [300, 500],
            }),
        };

        // iOS configuration
        const iosConfig = {
            foregroundPresentationOptions: {
                badge: true,
                sound: true,
                banner: true,
                list: true,
            },
            categoryId: 'call_notification',
        };

        // Display notification
        await notifee.displayNotification({
            id: notificationId,
            title: notificationTitle,
            body: notificationBody,
            data: data || {},
            android: androidConfig,
            ios: iosConfig,
        });

        console.log('Call notification displayed:', notificationId);
    } catch (error) {
        console.error('Error displaying call notification:', error);
        throw error;
    }
};

/**
 * Remove call notification
 * @param {string} notificationId - Notification ID to remove
 */
export const removeCallNotification = async (notificationId = 'active_call_notification') => {
    try {
        await notifee.cancelNotification(notificationId);
        console.log('Call notification removed:', notificationId);
    } catch (error) {
        console.error('Error removing call notification:', error);
    }
};

/**
 * Update call notification (e.g., with timer)
 */
export const updateCallNotification = async ({
    consultantName,
    consultantImage,
    callType = 'audio',
    remainingTime = null,
    notificationId = 'active_call_notification',
}) => {
    await displayCallNotificationUnified({
        consultantName,
        consultantImage,
        callType,
        showTimer: remainingTime !== null,
        timeRemaining: remainingTime || 0,
        notificationId,
    });
};

/**
 * Display incoming call notification
 * Consolidates displayIncomingCallNotification from call-notifiication.js
 */
export const displayIncomingCallNotification = async ({
    callerName,
    callerPhoto,
    data = {},
}) => {
    try {
        const channelId = await ensureChannel('call_notification');

        await notifee.displayNotification({
            title: `${callerName} is calling...`,
            body: 'Tap to answer the call',
            data: data || {},
            android: {
                channelId: channelId || 'call_notification',
                importance: AndroidImportance.HIGH,
                fullScreenAction: {
                    id: 'default',
                },
                largeIcon: callerPhoto,
                pressAction: {
                    id: 'default',
                },
                actions: [
                    {
                        title: 'Answer',
                        pressAction: {
                            id: 'answer',
                        },
                    },
                    {
                        title: 'Discard',
                        pressAction: {
                            id: 'discard',
                        },
                    },
                ],
            },
        });
    } catch (error) {
        console.error('Error displaying incoming call notification:', error);
        throw error;
    }
};

/**
 * Display simple notification
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 */
export const displaySimpleNotification = async (title, body) => {
    try {
        const channelId = await ensureChannel('simple_notification');

        await notifee.displayNotification({
            id: 'simple_notification',
            title,
            body,
            android: {
                channelId: channelId || 'simple_notification',
                importance: AndroidImportance.HIGH,
                ongoing: false,
                smallIcon: 'ic_launcher',
                showTimestamp: true,
                timestamp: Date.now(),
            },
        });
    } catch (error) {
        console.error('Error displaying simple notification:', error);
        throw error;
    }
};

/**
 * Check if notification is active
 * @param {string} notificationId - Notification ID to check
 * @returns {Promise<boolean>} True if notification is active
 */
export const isNotificationActive = async (notificationId) => {
    try {
        const notifications = await notifee.getDisplayedNotifications();
        return notifications.some(n => n.id === notificationId);
    } catch (error) {
        console.error('Error checking notification status:', error);
        return false;
    }
};

/**
 * Remove all notifications
 */
export const removeAllNotifications = async () => {
    try {
        await notifee.cancelAllNotifications();
        console.log('All notifications removed');
    } catch (error) {
        console.error('Error removing all notifications:', error);
    }
};

/**
 * Remove notifications for a specific channel
 * @param {string} channelId - Channel ID
 */
export const removeChannelNotifications = async (channelId) => {
    try {
        await notifee.cancelNotification(channelId);
        console.log(`Notifications for channel ${channelId} removed`);
    } catch (error) {
        console.error(`Error removing notifications for channel ${channelId}:`, error);
    }
};

