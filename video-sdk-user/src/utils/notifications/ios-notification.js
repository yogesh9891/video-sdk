import notifee from '@notifee/react-native';
import { Platform } from 'react-native';
import Sound from 'react-native-sound';

// Enable playback in silence mode for iOS
if (Platform.OS === 'ios') {
    Sound.setCategory('Playback');
}

export const createIOSNotificationChannel = async () => {
    if (Platform.OS === 'ios') {
        try {
            await notifee.createChannel({
                id: 'ios_notifications',
                name: 'iOS Notifications',
                sound: 'notification.mp3',
            });
            console.log('iOS notification channel created');
        } catch (error) {
            console.error('Error creating iOS notification channel:', error);
        }
    }
};

export const playIOSNotificationSound = async (soundFile = 'notification.mp3') => {
    if (Platform.OS === 'ios') {
        try {
            // Try multiple approaches for iOS sound loading
            const soundPaths = [
                soundFile.replace('.mp3', ''), // Without extension
                soundFile, // With extension
                'notification', // Just filename
            ];

            for (const path of soundPaths) {
                const sound = new Sound(path, Sound.MAIN_BUNDLE, (error) => {
                    if (error) {
                        console.log(`Failed to load sound with path: ${path}`, error);
                        return;
                    }
                    
                    console.log(`Successfully loaded sound with path: ${path}`);
                    sound.setVolume(1.0);
                    sound.play((success) => {
                        if (success) {
                            console.log('iOS notification sound played successfully');
                        } else {
                            console.log('iOS notification sound playback failed');
                        }
                        sound.release();
                    });
                });
            }
        } catch (error) {
            console.error('Error playing iOS notification sound:', error);
        }
    }
};

export const displayIOSNotification = async (title, body, data = {}, soundFile = 'notification.mp3') => {
    if (Platform.OS === 'ios') {
        try {
            await notifee.displayNotification({
                title,
                body,
                data,
                ios: {
                    foregroundPresentationOptions: {
                        badge: true,
                        sound: true,
                        banner: true,
                        list: true,
                    },
                    sound: soundFile,
                    categoryId: 'ios_notifications',
                },
            });
            console.log('iOS notification displayed successfully');
        } catch (error) {
            console.error('Error displaying iOS notification:', error);
        }
    }
}; 