import { CommonActions } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { removeValueFromAsyncStorage } from './functions/commons';
import { STORAGE_KEYS } from './constant';
import NAVIGATION_KEYS from '../navigation/NavigationKeys';
import { updateToken } from '../redux/features/AuthSlice';
import { store } from '../store/root';
import messaging from '@react-native-firebase/messaging';

export function showToast(message) {
    Toast.show({
        type: 'info',
        text1: message,
        position: 'bottom',
        visibilityTime: 2000,
    });
}

export function inAppNotify({
    type = 'success',
    title = 'Hello',
    message = 'This is some something 👋',
    position = 'top'
}) {
    Toast.show({
        type: type,
        text1: title,
        ...(message && { text2: message }),
        position: position,
        topOffset: 100,
        bottomOffset: 100,
        leftOffset: 100,
        rightOffset: 100,
        text1Style: {
            fontSize: 16,
            fontWeight: 'bold',
            color: '#000000'
        },
        text2Style: {
            fontSize: 14,
            color: '#000000'
        },
        visibilityTime: 3000,
        autoHide: true
    });
}

export const signOut = async ({ navigation }) => {
    try {
        await removeValueFromAsyncStorage('UserAlreadySignin');
        await removeValueFromAsyncStorage('UserToken');
        await removeValueFromAsyncStorage('UserData');
        await removeValueFromAsyncStorage(STORAGE_KEYS.userToken);
        console.log("Storage removal completed");

        console.log("Attempting to dispatch updateToken...");
        try {
            if (store && typeof store.dispatch === 'function') {
                store.dispatch(updateToken(null));
                console.log("Token update dispatched");
            } else {
                console.log("Store or dispatch not available, skipping token update");
            }
        } catch (dispatchError) {
            console.error("Error dispatching token update:", dispatchError);
        }

        // Handle socket if it exists in global scope
        if (global.socket) {
            console.log("Socket i am herre 1");
            global.socket.off(); // Remove all listeners
            console.log("Socket i am herre 2");
            global.socket.disconnect(); // Disconnect the socket
            console.log("Socket i am herre 3");
            global.socket.auth = null;
        } else {
            console.log("No socket instance found");
        }

        console.log("About to navigate to splash screen...");
        setTimeout(() => {
            navigation.dispatch(
                CommonActions.reset({
                    index: 0,
                    routes: [{ name: NAVIGATION_KEYS.SPLASH }],
                })
            );
            console.log("Navigation completed");
        }, 300);
    } catch (error) {
        console.error("Error in signOut:", error);
        console.error("Error stack:", error.stack);
    }
};

export const removeFcmToken = async (token) => {
    await messaging().deleteToken(token);
}
export const dateFormatter = {
    formatOne: (dateStr) => {
        const date = new Date(dateStr);

        // Convert to India Standard Time (UTC+5:30)
        date.setMinutes(date.getMinutes() + date.getTimezoneOffset() + 330);

        // Extract the date components
        const day = date.getDate();
        const month = date.getMonth() + 1; // Months are zero-indexed
        const year = date.getFullYear() % 100; // Get last two digits of the year

        // Extract the time components
        let hours = date.getHours();
        const minutes = date.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';

        // Convert hours from 24-hour to 12-hour format
        hours = hours % 12;
        hours = hours ? hours : 12; // Convert '0' to '12'

        // Format minutes to be two digits
        const minutesFormatted = minutes < 10 ? `0${minutes}` : minutes;

        // Combine the components into the desired format
        return `${hours}:${minutesFormatted} ${ampm}, ${day}/${month}/${year}`;
    }
}

export function addMinutesToTime(time, minsToAdd) {
    const [hours, minutes] = time.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes + minsToAdd, 0, 0);
    const toHours = date.getHours().toString().padStart(2, '0');
    const toMinutes = date.getMinutes().toString().padStart(2, '0');
    return `${toHours}:${toMinutes}`;
}
