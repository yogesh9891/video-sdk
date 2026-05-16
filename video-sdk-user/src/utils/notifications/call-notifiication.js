import notifee, { AndroidImportance } from '@notifee/react-native';

export async function displayIncomingCallNotification(callerName, callerPhoto) {
    // Ensure the channel is created
    await notifee.createChannel({
        id: 'call_notifications',
        name: 'Call Notifications',
        importance: AndroidImportance.HIGH,
        visibility: AndroidImportance.PUBLIC,
        // sound: 'ringtone', // Custom ringtone
    });

    // Display the notification
    await notifee.displayNotification({
        title: `${callerName} is calling...`,
        body: 'Tap to answer the call',
        android: {
            channelId: 'call_notifications',
            importance: AndroidImportance.HIGH,
            fullScreenAction: {
                id: 'default',
            },
            largeIcon: callerPhoto, // Display caller photo
            pressAction: {
                id: 'default',
            },
            actions: [
                {
                    title: 'Answer',
                    pressAction: {
                        id: 'answer',
                    },
                    // input: true, // Enables text input for quick reply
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
}
