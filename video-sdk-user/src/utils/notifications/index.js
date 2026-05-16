import { useEffect } from 'react';
import notifee, { AndroidColor, AndroidImportance, EventType, AuthorizationStatus } from '@notifee/react-native';

// Cache for notification channels
let callChannelCreated = false;

// Function to ensure call notification channel exists
const ensureCallChannel = async () => {
    if (!callChannelCreated) {
        try {
            await notifee.createChannel({
                id: 'call_notification',
                name: 'Call Notifications',
                importance: AndroidImportance.HIGH,
                visibility: AndroidImportance.PUBLIC,
                sound: 'default',
                vibration: true,
            });
            callChannelCreated = true;
            console.log('Call notification channel created and cached');
        } catch (error) {
            console.error('Error creating call notification channel:', error);
        }
    }
    return 'call_notification';
};

// Function to remove all notifications
export const removeAllNotifications = async () => {
    try {
        await notifee.cancelAllNotifications();
        console.log('All notifications removed.');
    } catch (error) {
        console.error('Error removing notifications:', error);
    }
};

// Function to remove notifications for a specific channel
export const removeChannelNotifications = async (channelId) => {
    try {
        await notifee.cancelNotification(channelId);
        console.log(`Notifications for channel ${channelId} removed.`);
    } catch (error) {
        console.error(`Error removing notifications for channel ${channelId}:`, error);
    }
};

// Simple test notification function
export const testNotification = async () => {
    console.log('testNotification called');
    try {
        // Create a channel for test notifications
        const channelId = await notifee.createChannel({
            id: 'test_channel',
            name: 'Test Channel',
            importance: AndroidImportance.HIGH,
        });

        console.log('Test channel created with ID:', channelId);

        // Display a simple test notification
        await notifee.displayNotification({
            id: 'test_notification',
            title: 'Test Notification',
            body: 'This is a test notification',
            android: {
                channelId,
                importance: AndroidImportance.HIGH,
                ongoing: false, // Allow dismissal for testing
            },
        });

        console.log('Test notification displayed successfully');
    } catch (error) {
        console.error('Error displaying test notification:', error);
        throw error;
    }
};

// Function to create persistent call notification
export const displayCallNotification = async (consultantName, consultantImage, callType = 'audio') => {
    console.log('displayCallNotification called with:', { consultantName, consultantImage, callType });

    try {
        // Create a channel for call notifications
        const channelId = await notifee.createChannel({
            id: 'active_call',
            name: 'Active Call',
            importance: AndroidImportance.HIGH,
            visibility: AndroidImportance.PUBLIC,
            sound: 'default',
            vibration: true,
        });

        console.log('Channel created with ID:', channelId);

        // Display the persistent notification
        await notifee.displayNotification({
            id: 'active_call_notification', // Fixed ID to update/remove later
            title: `Call in Progress`,
            body: `${consultantName} • ${callType.charAt(0).toUpperCase() + callType.slice(1)} Call`,
            android: {
                channelId,
                asForegroundService: false, // Changed to false to ensure it appears in status bar
                importance: AndroidImportance.HIGH,
                color: AndroidColor.RED,
                ongoing: true, // Makes it non-dismissible
                smallIcon: 'ic_launcher', // Make sure you have this icon in your resources
                largeIcon: consultantImage,
                pressAction: {
                    id: 'default',
                },
                // Additional properties for persistence and visibility
                autoCancel: false,
                onlyAlertOnce: false,
                priority: 'high',
                // Ensure it shows in notification bar
                showTimestamp: true,
                timestamp: Date.now(),
                // Make it more visible
                lights: [AndroidColor.RED, 300, 600],
                vibrationPattern: [300, 500],
                // Additional visibility properties
                visibility: AndroidImportance.PUBLIC,
                category: 'call',
            },
            ios: {
                foregroundPresentationOptions: {
                    badge: true,
                    sound: true,
                    banner: true,
                    list: true,
                },
                categoryId: 'active_call',
            }
        });

        console.log('Call notification displayed successfully');

        // Verify the notification was created
        const notifications = await notifee.getDisplayedNotifications();
        console.log('Current notifications:', notifications.map(n => ({ id: n.id, title: n.title })));

    } catch (error) {
        console.error('Error displaying call notification:', error);
        throw error;
    }
};

// Function to remove call notification
export const removeCallNotification = async () => {
    console.log('removeCallNotification called');
    try {
        await notifee.cancelNotification('active_call_notification');
        console.log('Call notification removed successfully');
    } catch (error) {
        console.error('Error removing call notification:', error);
        throw error;
    }
};

// Function to update call notification (e.g., for timer updates)
export const updateCallNotification = async (consultantName, consultantImage, callType = 'audio', remainingTime = null) => {
    try {
        const body = remainingTime
            ? `${consultantName} • ${callType.charAt(0).toUpperCase() + callType.slice(1)} Call • ${Math.floor(remainingTime / 60)}:${(remainingTime % 60).toString().padStart(2, '0')}`
            : `${consultantName} • ${callType.charAt(0).toUpperCase() + callType.slice(1)} Call`;

        await notifee.displayNotification({
            id: 'active_call_notification',
            title: `Call in Progress`,
            body,
            android: {
                channelId: 'active_call',
                asForegroundService: true,
                importance: AndroidImportance.HIGH,
                color: AndroidColor.RED,
                ongoing: true,
                smallIcon: 'ic_launcher',
                largeIcon: consultantImage,
                pressAction: {
                    id: 'default',
                },
            },
            ios: {
                foregroundPresentationOptions: {
                    badge: true,
                    sound: true,
                    banner: true,
                    list: true,
                },
                categoryId: 'active_call',
            }
        });

        console.log('Call notification updated successfully');
    } catch (error) {
        console.error('Error updating call notification:', error);
    }
};

export async function displayForegroundNotification() {
    // Create a channel (required for Android)
    const channelId = await notifee.createChannel({
        id: 'consultant_waitlist',
        name: 'Default Channel',
    });

    // Display the notification
    await notifee.displayNotification({
        title: 'Foreground Service',
        body: 'This notification is non-dismissible and tied to a foreground service.',
        android: {
            channelId: 'consultant_waitlist',
            asForegroundService: true,
            ongoing: true, // Makes the notification non-dismissible
            // Additional properties as needed
        },
    });
}

// Function to check if call notification is active
export const isCallNotificationActive = async () => {
    try {
        const notifications = await notifee.getDisplayedNotifications();
        const callNotification = notifications.find(n => n.id === 'active_call_notification');
        console.log('Call notification active check:', !!callNotification);
        return !!callNotification;
    } catch (error) {
        console.error('Error checking call notification status:', error);
        return false;
    }
};

// Function to request notification permissions
export const requestNotificationPermissions = async () => {
    try {
        const settings = await notifee.requestPermission();
        console.log('Notification permission settings:', settings);

        if (settings.authorizationStatus === AuthorizationStatus.AUTHORIZED) {
            return true;
        } else if (settings.authorizationStatus === AuthorizationStatus.DENIED) {
            console.log('Notification permissions denied');
            return false;
        }

        return false;
    } catch (error) {
        console.error('Error requesting notification permissions:', error);
        return false;
    }
};

// Function to check notification permissions
export const checkNotificationPermissions = async () => {
    try {
        const settings = await notifee.getNotificationSettings();
        console.log('Current notification settings:', settings);
        return settings.authorizationStatus === AuthorizationStatus.AUTHORIZED;
    } catch (error) {
        console.error('Error checking notification permissions:', error);
        return false;
    }
};

// Simple notification that should appear in notification bar
export const displaySimpleNotification = async (title, body) => {
    try {
        // Create a simple channel
        const channelId = await notifee.createChannel({
            id: 'simple_notification',
            name: 'Simple Notifications',
            importance: AndroidImportance.HIGH,
        });

        console.log('Simple channel created with ID:', channelId);

        // Display a simple notification
        await notifee.displayNotification({
            id: 'simple_notification_test',
            title: title,
            body: body,
            android: {
                channelId,
                importance: AndroidImportance.HIGH,
                ongoing: false, // Allow dismissal
                smallIcon: 'ic_launcher',
                showTimestamp: true,
                timestamp: Date.now(),
            },
        });

        console.log('Simple notification displayed successfully');
    } catch (error) {
        console.error('Error displaying simple notification:', error);
        throw error;
    }
};

// Alternative call notification that should definitely appear in status bar
export const displayCallNotificationAlternative = async (consultantName, consultantImage, callType = 'audio') => {
    console.log('displayCallNotificationAlternative called with:', { consultantName, consultantImage, callType });

    try {
        // Use cached channel for faster performance
        const channelId = await ensureCallChannel();

        console.log('Using cached channel ID:', channelId);

        // Display the notification with optimized configuration
        await notifee.displayNotification({
            id: 'call_notification_alt',
            title: `📞 Call in Progress`,
            body: `${consultantName} • ${callType.charAt(0).toUpperCase() + callType.slice(1)} Call`,
            android: {
                channelId,
                importance: AndroidImportance.HIGH,
                color: AndroidColor.RED,
                ongoing: true, // Makes it non-dismissible
                smallIcon: 'ic_launcher',
                largeIcon: consultantImage,
                pressAction: {
                    id: 'default',
                },
                actions: [
                    {
                        title: 'End Call',
                        pressAction: {
                            id: 'end_call',
                        },
                    },
                ],
                // Optimized properties for faster display
                showTimestamp: true,
                timestamp: Date.now(),
                visibility: AndroidImportance.PUBLIC,
                category: 'call',
                // Simplified properties for speed
                priority: 'high',
            },
            ios: {
                foregroundPresentationOptions: {
                    badge: true,
                    sound: true,
                    banner: true,
                    list: true,
                },
                categoryId: 'call_notification',
            }
        });

        console.log('Alternative call notification displayed successfully');

    } catch (error) {
        console.error('Error displaying alternative call notification:', error);
        throw error;
    }
};

export const displayCallNotificationForWaitlist = async (consultantName, consultantImage, callType = 'audio', timeRemaining = 0) => {
    console.log('displayCallNotificationForWaitlist called with:', { consultantName, consultantImage, callType, timeRemaining });

    try {
        // Use cached channel for faster performance
        const channelId = await ensureCallChannel();

        console.log('Using cached channel ID:', channelId);

        // Format timer display
        const formatTime = (seconds) => {
            if (seconds <= 0) return '';
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            return ` • ⏱️ ${mins}:${secs.toString().padStart(2, '0')}`;
        };

        const timerText = formatTime(timeRemaining);
        const body = `${consultantName} • ${callType.charAt(0).toUpperCase() + callType.slice(1)} Call${timerText}`;

        // Display the notification with optimized configuration
        await notifee.displayNotification({
            id: 'call_notification_waitlist',
            title: `⏳ You're in the waiting list`,
            body,
            android: {
                channelId,
                importance: AndroidImportance.HIGH,
                color: AndroidColor.RED,
                ongoing: true, // Makes it non-dismissible
                smallIcon: 'ic_launcher',
                largeIcon: consultantImage,
                // Optimized properties for faster display
                showTimestamp: true,
                timestamp: Date.now(),
                visibility: AndroidImportance.PUBLIC,
                category: 'call',
                // Simplified properties for speed
                priority: 'high',
            },
            ios: {
                foregroundPresentationOptions: {
                    badge: true,
                    sound: true,
                    banner: true,
                    list: true,
                },
                categoryId: 'call_notification',
            }
        });

        console.log('Waitlist call notification displayed successfully');

    } catch (error) {
        console.error('Error displaying waitlist call notification:', error);
        throw error;
    }
};



export const useNotifeeNotifications = () => {
    useEffect(() => {
        // Handle foreground notification actions
        const unsubscribeForeground = notifee.onForegroundEvent(({ type, detail }) => {
            if (type === EventType.ACTION_PRESS) {
                console.log('Foreground Action Pressed:', { type, detail });

                // Handle end call action
                // if (detail.pressAction?.id === 'end_call') {
                //     // Emit event to end call
                //     const { default: appEventEmitter, _EVENT_EMITTER_EVENTS } = require('../event-emitter');
                //     appEventEmitter.emit(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, {
                //         type: 'stop',
                //         value: true
                //     });
                // }
            }
        });

        // Handle background notification events
        notifee.onBackgroundEvent(async ({ type, detail }) => {
            console.log('Background Event Received:', { type, detail });

            // Handle end call action from background
            // if (type === EventType.ACTION_PRESS && detail.pressAction?.id === 'end_call') {
            //     const { default: appEventEmitter, _EVENT_EMITTER_EVENTS } = require('../event-emitter');
            //     appEventEmitter.emit(_EVENT_EMITTER_EVENTS.SESSION_CALL_ENDED, {
            //         type: 'stop',
            //         value: true
            //     });
            // }
        });

        // Clean up listeners on unmount
        return () => {
            unsubscribeForeground();
        };
    }, []);

    return {
        removeAllNotifications,
        removeChannelNotifications,
        displayCallNotification,
        removeCallNotification,
        updateCallNotification,
        isCallNotificationActive,
        testNotification,
        requestNotificationPermissions,
        checkNotificationPermissions,
        displaySimpleNotification,
        displayCallNotificationAlternative
    };
};
