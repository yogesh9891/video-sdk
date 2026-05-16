import { NativeModules, Platform, AppState } from 'react-native';
import Permissions, { PERMISSIONS, RESULTS } from 'react-native-permissions';



const _default_permissions = Platform.select({
    ios: [
        PERMISSIONS.IOS.CAMERA,
        PERMISSIONS.IOS.MICROPHONE,
        PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
    ],
    android: [
        // PERMISSIONS.ANDROID.NOTIFICATIONS,
        PERMISSIONS.ANDROID.CAMERA,
        PERMISSIONS.ANDROID.RECORD_AUDIO,
        PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
        PERMISSIONS.ANDROID.READ_CONTACTS
    ]
});

export const requestPermissions = async (permissions = _default_permissions) => {
    if (!permissions || !Array.isArray(permissions)) {
        console.warn('No permissions provided or invalid permissions array');
        return {};
    }

    const results = {};

    // Handle iOS notifications separately
    try {
        const notificationStatus = await Permissions.requestNotifications(['alert', 'sound', 'badge']);
        results['notifications'] = notificationStatus;
    } catch (error) {
        console.error('Error requesting notification permission:', error);
        results['notifications'] = 'ERROR';
    }

    // Handle other permissions
    for (const permission of permissions) {
        if (!permission) {
            console.warn('Skipping null or undefined permission');
            continue;
        }

        try {
            const status = await Permissions.check(permission);
            if (status !== RESULTS.GRANTED) {
                results[permission] = await Permissions.request(permission);
            } else {
                results[permission] = status;
            }
        } catch (error) {
            console.error(`Error requesting permission ${permission}:`, error);
            results[permission] = 'ERROR';
        }
    }

    return results;
};

export const requestAudioPermissions = async () => {
    try {
        let audioPermission;
        if (Platform.OS === 'android') {
            audioPermission = PERMISSIONS.ANDROID.RECORD_AUDIO;
        } else if (Platform.OS === 'ios') {
            audioPermission = PERMISSIONS.IOS.MICROPHONE;
        } else {
            return false;
        }

        const status = await Permissions.check(audioPermission);

        if (status !== RESULTS.GRANTED) {
            const result = await Permissions.request(audioPermission);
            return result === RESULTS.GRANTED;
        }

        return true;
    } catch (error) {
        console.error('Error requesting audio permissions:', error);
        return false;
    }
};
export const checkBatteryOptimizationPermission = async () => {
    try {
        if (Platform.OS === 'ios') {
            return false;
        }

        const batteryStatus = await NativeModules.ReactNativeUtils.isBatteryOptimizationBlocking();
        if (batteryStatus.isBlocking) {
            return new Promise((resolve) => {
                let appStateListener = null;

                // Function to check status after user returns
                const checkStatusAfterReturn = async () => {
                    try {
                        const newBatteryStatus = await NativeModules.ReactNativeUtils.isBatteryOptimizationBlocking();
                        resolve(newBatteryStatus.isBlocking);
                        if (appStateListener) {
                            AppState.removeEventListener('change', appStateListener);
                        }
                    } catch (error) {
                        resolve(true);
                    }
                };

                appStateListener = (nextAppState) => {
                    if (nextAppState === 'active') {
                        setTimeout(checkStatusAfterReturn, 500);
                    }
                };

                AppState.addEventListener('change', appStateListener);
                NativeModules.ReactNativeUtils.requestBatteryOptimizationBypass()
                    .then(() => { })
                    .catch((error) => { resolve(true); });
            });
        }

        return batteryStatus.isBlocking;
    } catch (error) {
        return false; // Return false on error as fallback
    }
}