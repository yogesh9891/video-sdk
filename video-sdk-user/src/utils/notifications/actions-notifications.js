// import React from 'react';
import { View, Button, StyleSheet, Alert } from 'react-native';
import notifee, { AndroidAction, AndroidImportance, EventType } from '@notifee/react-native';
import React from 'react';

const NotificationActions = () => {
    // Function to display the notification
    const displayNotification = async () => {
        try {
            // Request permissions (important for iOS)
            await notifee.requestPermission();

            // Create a channel for Android
            const channelId = await notifee.createChannel({
                id: 'default',
                name: 'Default Channel',
            });

            // Display a notification with actions
            await notifee.displayNotification({
                title: 'New Message from John',
                body: 'Hey! Are you available for a call?',
                android: {
                    channelId,
                    actions: [
                        {
                            title: 'Reply',
                            pressAction: {
                                id: 'reply',
                            },
                            input: true, // Enables text input for quick reply
                        },
                        {
                            title: 'Mark as Read',
                            pressAction: {
                                id: 'mark-as-read',
                            },
                        },
                    ],
                },
            });
        } catch (error) {
            Alert.alert('Error', error.message);
        }
    };

    return (
        <View style={styles.container}>
            <Button title="Show Notification" onPress={displayNotification} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default NotificationActions;
