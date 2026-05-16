import { useEffect, useState } from 'react';
import { displayCallNotificationAlternative, removeCallNotification } from '../utils/notifications';
import notifee from '@notifee/react-native';

export const useNotifierWhileSession = (
    currentChannel,
    consultantDetails,
    isNotificationActive,
    setIsNotificationActive
) => {
    // Show notification when call starts (audio/video)
    useEffect(() => {
        if (consultantDetails && consultantDetails.accountName && !isNotificationActive) {
            setIsNotificationActive(true);
            setTimeout(async () => {
                try {
                    const settings = await notifee.getNotificationSettings();
                    if (settings.authorizationStatus !== 'AUTHORIZED') {
                        await notifee.requestPermission();
                    }
                    await displayCallNotificationAlternative(
                        consultantDetails.accountName,
                        consultantDetails.profileImage,
                        currentChannel
                    );
                } catch (error) {
                    console.error('Error showing call notification:', error);
                    setIsNotificationActive(false);
                }
            }, 100);
        }
    }, [currentChannel, consultantDetails?.accountName, isNotificationActive, setIsNotificationActive]);

    useEffect(() => {
        return () => {
            if (isNotificationActive) {
                removeCallNotification().then(() => { }).catch((error) => { });
            }
        };
    }, [isNotificationActive]);
};

export default useNotifierWhileSession;
