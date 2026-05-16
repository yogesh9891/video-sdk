import { useEffect } from 'react';
import notifee, { AndroidColor, AndroidImportance, EventType } from '@notifee/react-native';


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


// async function createChannel() {
//     const channelId = await notifee.createChannel({
//         id: 'prize',
//         name: 'Prize Notifications',
//     });
//     return channelId;
// }

// // Display notification
// async function onDisplayNotification() {
//     try {
//         const channelId = await createChannel();

//         await notifee.displayNotification({
//             title: '⭐ Claim Your Prize ⭐',
//             body: 'Tap to claim your time limited prize! Hurry! ✨',
//             subtitle: 'Prizes',
//             android: {
//                 channelId,
//                 showChronometer: true,
//                 chronometerDirection: 'down',
//                 timestamp: Date.now() + 300000, // 5 minutes
//                 ongoing: true,
//             },
//         });
//     } catch (error) {
//         console.log(error);
//     }
// }

export const useNotifeeNotifications = () => {
    useEffect(() => {
        // Handle foreground notification actions
        const unsubscribeForeground = notifee.onForegroundEvent(({ type, detail }) => {
            if (type === EventType.ACTION_PRESS) {
                console.log('Foreground Action Pressed:', { type, detail });
            }
        });

        // Handle background notification events
        notifee.onBackgroundEvent(async ({ type, detail }) => {
            console.log('Background Event Received:', { type, detail });
            
            // Handle session sound notification dismissal - only for session start notification
            if (type === EventType.DISMISSED && 
                (detail.notification?.id === 'session_start_sound_control' || 
                 detail.notification?.android?.channelId === 'session_start')) {
                console.log('Session notification dismissed in background, stopping sound');
                // Stop the session sound if it's playing
                // This will be handled by the global sound reference
                if (global.sessionStartSound && global.sessionStartSound.isPlaying()) {
                    global.sessionStartSound.stop();
                    global.sessionStartSound.release();
                    global.sessionStartSound = null;
                }
            }
        });

        // Clean up listeners on unmount
        return () => {
            unsubscribeForeground();
        };
    }, []);

    return { removeAllNotifications, removeChannelNotifications };
};
