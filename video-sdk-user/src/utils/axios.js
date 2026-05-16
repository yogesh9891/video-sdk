import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, API_URL } from './constant';
import { Platform, Dimensions } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import { showToast } from './commons';

// Create axios instance
const axiosInstance = axios.create({
    baseURL: API_URL,
    // timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Cache device info to avoid repeated calls
let cachedDeviceInfo = null;
let deviceInfoPromise = null;

// Get device info (cached)
const getDeviceInfo = async () => {
    if (cachedDeviceInfo) {
        return cachedDeviceInfo;
    }
    
    if (deviceInfoPromise) {
        return deviceInfoPromise;
    }
    
    deviceInfoPromise = (async () => {
        try {
            const screenData = Dimensions.get('window');
            const deviceId = await DeviceInfo.getUniqueId();
            
            cachedDeviceInfo = {
                device_id: deviceId,
                device_type: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'unknown',
                device_model: DeviceInfo.getModel(),
                device_manufacturer: Platform.OS === 'ios' ? 'Apple' : await DeviceInfo.getManufacturer().catch(() => 'Unknown'),
                os_version: DeviceInfo.getSystemVersion(),
                app_version: DeviceInfo.getVersion(),
                app_build: DeviceInfo.getBuildNumber(),
                device_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                screen_resolution: {
                    width: screenData.width,
                    height: screenData.height
                }
            };
            
            return cachedDeviceInfo;
        } catch (error) {
            console.debug('Error getting device info:', error);
            return {
                device_id: 'unknown',
                device_type: Platform.OS === 'ios' ? 'ios' : 'android'
            };
        } finally {
            deviceInfoPromise = null;
        }
    })();
    
    return deviceInfoPromise;
};

// Request interceptor
axiosInstance.interceptors.request.use(
    async (config) => {
        try {
            // Get token from AsyncStorage
            const token = await AsyncStorage.getItem(STORAGE_KEYS.userToken);

            // If token exists, add it to headers
            if (token) {
                config.headers['vm-user-auth'] = token;
            }

            config.headers['platform-type'] = Platform.OS === 'android' ? 'android' : 'ios';
            config.headers['vm-user-type'] = 'user';

            // Add device info to headers for backend install tracking
            // Try to get cached device info first (non-blocking)
            try {
                const deviceInfo = cachedDeviceInfo || await getDeviceInfo();
                if (deviceInfo && deviceInfo.device_id && deviceInfo.device_id !== 'unknown') {
                    config.headers['x-device-id'] = deviceInfo.device_id;
                    config.headers['x-device-type'] = deviceInfo.device_type || '';
                    config.headers['x-device-model'] = deviceInfo.device_model || '';
                    config.headers['x-os-version'] = deviceInfo.os_version || '';
                    config.headers['x-app-version'] = deviceInfo.app_version || '';
                    config.headers['x-app-build'] = deviceInfo.app_build || '';
                    config.headers['x-device-language'] = deviceInfo.device_language || '';
                    config.headers['x-device-timezone'] = deviceInfo.device_timezone || '';

                    // Also add device info to request body if it's a POST/PUT request
                    if ((config.method === 'post' || config.method === 'put' || config.method === 'patch') && config.data) {
                        if (typeof config.data === 'object' && !Array.isArray(config.data)) {
                            config.data.device_info = deviceInfo;
                            config.data.device_id = deviceInfo.device_id;
                        }
                    }
                }
            } catch (error) {
                // Silently fail - device info is optional, don't block request
                console.debug('Error adding device info to request:', error);
            }

            return config;
        } catch (error) {
            return config;
        }
    },
    (error) => {
        console.log('error : ', error);
        return ({
            success: false,
            message: error.message || 'Request failed',
            data: {}
        });
    }
);

// Response interceptor
axiosInstance.interceptors.response.use(
    (response) => {
        // Any status code within the range of 2xx
        return response.data;
    },
    async (error) => {
        console.log('error : ', error);

        // Handle 401 (Unauthorized) errors
        if (error.response && error.response.status === 401) {
            try {
                // Clear token from AsyncStorage
                await AsyncStorage.removeItem(STORAGE_KEYS.userToken);
                // You might want to redirect to login screen here
                // navigate('Login');
            } catch (e) {
                console.error('Error removing token:', e);
            }
        }

        let errorMessage = 'Something went wrong';

        // Handle other errors
        if (error.response) {
            errorMessage = error.response.data?.message || 'Server error';
        } else if (error.request) {
            errorMessage = 'Your internet connection is not working';
        } else {
            errorMessage = error.message;
        }

        // Use cross-platform toast instead of Android-only ToastAndroid
        showToast(errorMessage);
        return ({
            success: false,
            message: errorMessage,
            data: {}
        });
    }
);

export default axiosInstance;
