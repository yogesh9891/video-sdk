import { Platform } from "react-native";
import {
    check,
    request,
    PERMISSIONS,
    RESULTS,
    openSettings,
} from "react-native-permissions";
import { showLog } from "../utils/functions/commons";

export const checkCameraPermission = async () => {
    try {
        if (Platform.OS === 'ios') {
            const result = await check(PERMISSIONS.IOS.CAMERA);
            switch (result) {
                case RESULTS.UNAVAILABLE:
                    showLog("Check");
                    return false;
                case RESULTS.DENIED:
                    showLog("Check");
                    return false;
                case RESULTS.GRANTED:
                    showLog("Check");
                    return true;
                case RESULTS.BLOCKED:
                    showLog("Check");
                    return false;
            }
        } else {
            const result = await check(PERMISSIONS.ANDROID.CAMERA);
            switch (result) {
                case RESULTS.UNAVAILABLE:
                    showLog("Check");
                    return false;
                case RESULTS.DENIED:
                    showLog("Check");
                    return false;
                case RESULTS.GRANTED:
                    showLog("Check");
                    return true;
                case RESULTS.BLOCKED:
                    showLog("Check");
                    return false;
            }
        }
    } catch (error) {
        showLog(error);
        return false;
    }
};

export const checkMicrophonePermission = async () => {
    try {
        if (Platform.OS === 'ios') {
            const result = await check(PERMISSIONS.IOS.MICROPHONE);
            switch (result) {
                case RESULTS.UNAVAILABLE:
                    return false;
                case RESULTS.DENIED:
                    return false;
                case RESULTS.GRANTED:
                    return true;
                case RESULTS.BLOCKED:
                    return false;
            }
        } else {
            const result = await check(PERMISSIONS.ANDROID.RECORD_AUDIO);
            switch (result) {
                case RESULTS.UNAVAILABLE:
                    showLog("Check 1");
                    return false;
                case RESULTS.DENIED:
                    showLog("Check 2");
                    return false;
                case RESULTS.GRANTED:
                    showLog("Check 3");
                    return true;
                case RESULTS.BLOCKED:
                    showLog("Check 4");
                    return false;
            }
        }
    } catch (error) {
        showLog(error);
        return false;
    }
};
