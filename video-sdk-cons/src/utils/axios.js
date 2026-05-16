import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, API_URL } from './constants';
import { ToastAndroid, Platform } from 'react-native';
import { showToast } from './functions/commons';

// Create axios instance
const axiosInstance = axios.create({
    baseURL: API_URL,
    timeout: 30000, // Increased timeout to 30 seconds
    headers: {
        'Content-Type': 'application/json'
    }
});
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

            config.headers['vm-user-type'] = 'cons';
            config.headers['platform-type'] = Platform.OS == 'android' ? 'android' : 'ios';

            return config;
        } catch (error) {
            console.error('Request interceptor error:', error);
            return Promise.reject(error);
        }
    },
    (error) => {
        console.error('Request interceptor error:', error);
        return Promise.reject(error);
    }
);

// Response interceptor
axiosInstance.interceptors.response.use(
    (response) => {
        return response.data;
    },
    async (error) => {
        console.log('Response error details:', {
            message: error.message,
            code: error.code,
            status: error.response?.status,
            url: error.config?.url,
            method: error.config?.method,
            headers: error.config?.headers
        });

        // Handle 401 (Unauthorized) errors
        if (error.response && error.response.status === 401) {
            try {
                await AsyncStorage.removeItem(STORAGE_KEYS.userToken);
            } catch (e) {
                console.error('Error removing token:', e);
            }
        }

        let errorMessage = 'Something went wrong';

        if (error.message === 'Network Error') {
            // Check if running on Android emulator
            if (Platform.OS === 'android') {
                const isEmulator = await checkIfEmulator();
                if (isEmulator) {
                    errorMessage = 'Please check if the API server is running and accessible at 10.0.2.2:8000';
                } else {
                    errorMessage = 'Please check your internet connection and ensure the API server is running';
                }
            } else {
                errorMessage = 'Please check your internet connection and ensure the API server is running';
            }
        } else if (error.response) {
            errorMessage = error.response.data?.message || `Server error (${error.response.status})`;
        } else if (error.request) {
            errorMessage = 'Unable to reach the server. Please check your internet';
        }

        showToast(errorMessage);
        return Promise.reject({
            success: false,
            message: errorMessage,
            data: {}
        });
    }
);

// Helper function to check if running on emulator
const checkIfEmulator = async () => {
    try {
        const response = await fetch('http://10.0.2.2:8000/api/health');
        return true;
    } catch (error) {
        return false;
    }
};

export default axiosInstance;
