import { Platform, Linking } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from './axios';

const REFERRER_STORAGE_KEY = 'install_referrer_data';
const REFERRER_SENT_KEY = 'referrer_sent_to_backend';

/**
 * Get Android Install Referrer using native module
 * Uses native Android InstallReferrer API directly
 */
const getAndroidReferrer = async () => {
    try {
        if (Platform.OS !== 'android') {
            return null;
        }

        // Use native InstallReferrer module
        const { NativeModules } = require('react-native');
        const { InstallReferrer } = NativeModules;
        
        if (InstallReferrer && InstallReferrer.getReferrer) {
            try {
                // Call native module - it returns a Promise
                const referrer = await InstallReferrer.getReferrer();
                
                if (referrer && referrer.length > 0) {
                    console.log('📱 Android referrer from native module:', referrer);
                    return referrer;
                } else {
                    console.log('📱 No referrer from native module, trying fallback');
                    // Fallback: Check if referrer was stored from deep link
                    const storedReferrer = await AsyncStorage.getItem(REFERRER_STORAGE_KEY);
                    if (storedReferrer) {
                        try {
                            const parsed = JSON.parse(storedReferrer);
                            return parsed.referrer_string || storedReferrer;
                        } catch {
                            return storedReferrer;
                        }
                    }
                    return null;
                }
            } catch (error) {
                console.log('📱 Error calling native module, trying fallback:', error.message);
                // Fallback: Check if referrer was stored from deep link
                const storedReferrer = await AsyncStorage.getItem(REFERRER_STORAGE_KEY);
                if (storedReferrer) {
                    try {
                        const parsed = JSON.parse(storedReferrer);
                        return parsed.referrer_string || storedReferrer;
                    } catch {
                        return storedReferrer;
                    }
                }
                return null;
            }
        } else {
            console.log('📱 InstallReferrer native module not available, trying fallback');
            // Fallback: Check if referrer was stored from deep link
            const storedReferrer = await AsyncStorage.getItem(REFERRER_STORAGE_KEY);
            if (storedReferrer) {
                try {
                    const parsed = JSON.parse(storedReferrer);
                    return parsed.referrer_string || storedReferrer;
                } catch {
                    return storedReferrer;
                }
            }
            return null;
        }
    } catch (error) {
        console.log('Error getting Android referrer:', error);
        // Fallback: Check if referrer was stored from deep link
        try {
            const storedReferrer = await AsyncStorage.getItem(REFERRER_STORAGE_KEY);
            if (storedReferrer) {
                try {
                    const parsed = JSON.parse(storedReferrer);
                    return parsed.referrer_string || storedReferrer;
                } catch {
                    return storedReferrer;
                }
            }
        } catch (e) {
            // Ignore
        }
        return null;
    }
};

/**
 * Get iOS Campaign Data
 * iOS doesn't have a direct referrer API, but we can check:
 * 1. Initial URL from App Store campaign
 * 2. Stored campaign data from deep link
 */
const getIOSCampaign = async () => {
    try {
        if (Platform.OS !== 'ios') {
            return null;
        }

        // Check initial URL (from App Store campaign or deep link)
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) {
            // Parse URL for campaign parameters
            try {
                // Try to parse as URL first
                let params = {};
                if (initialUrl.includes('?')) {
                    const parts = initialUrl.split('?');
                    if (parts.length > 1) {
                        params = parseQueryString(parts[1]);
                    }
                } else {
                    // Try URL constructor as fallback (may not work in all React Native versions)
                    try {
                        const url = new URL(initialUrl);
                        if (url.search) {
                            params = parseQueryString(url.search);
                        }
                    } catch (e) {
                        // URL constructor not available, use manual parsing
                    }
                }
            
                // Check for campaign parameters
                if (params.ct || params.source || params.utm_source) {
                    return {
                        campaign: params.ct || null,
                        source: params.source || null,
                        utm_source: params.utm_source || null,
                        utm_medium: params.utm_medium || null,
                        utm_campaign: params.utm_campaign || null,
                        utm_term: params.utm_term || null,
                        utm_content: params.utm_content || null,
                        click_id: params.click_id || null
                    };
                }
            } catch (urlError) {
                // Not a valid URL, might be a custom scheme
                if (initialUrl.includes('?')) {
                    const parts = initialUrl.split('?');
                    if (parts.length > 1) {
                        const params = parseQueryString(parts[1]);
                        return {
                            campaign: params.ct || null,
                            source: params.source || null,
                            utm_source: params.utm_source || null,
                            utm_medium: params.utm_medium || null,
                            utm_campaign: params.utm_campaign || null,
                            utm_term: params.utm_term || null,
                            utm_content: params.utm_content || null,
                            click_id: params.click_id || null
                        };
                    }
                }
            }
        }

        // Check stored campaign data
        const storedCampaign = await AsyncStorage.getItem(REFERRER_STORAGE_KEY);
        if (storedCampaign) {
            return JSON.parse(storedCampaign);
        }

        return null;
    } catch (error) {
        console.log('Error getting iOS campaign:', error);
        return null;
    }
};

/**
 * Parse query string manually (React Native compatible)
 * Replaces URLSearchParams which is not fully supported
 */
const parseQueryString = (queryString) => {
    const params = {};
    if (!queryString) return params;
    
    try {
        // Remove leading ? if present
        const cleanQuery = queryString.startsWith('?') ? queryString.substring(1) : queryString;
        
        // Split by &
        const pairs = cleanQuery.split('&');
        
        for (const pair of pairs) {
            const [key, value] = pair.split('=');
            if (key) {
                // Decode both key and value
                const decodedKey = decodeURIComponent(key.trim());
                const decodedValue = value ? decodeURIComponent(value.trim()) : '';
                params[decodedKey] = decodedValue;
            }
        }
    } catch (error) {
        console.log('Error parsing query string:', error);
    }
    
    return params;
};

/**
 * Parse referrer string (Android) into object
 */
const parseReferrerString = (referrerString) => {
    if (!referrerString) return null;

    try {
        // Use manual parsing instead of URLSearchParams (not fully supported in React Native)
        const params = parseQueryString(referrerString);

        return {
            source: params.source || null,
            utm_source: params.utm_source || null,
            utm_medium: params.utm_medium || null,
            utm_campaign: params.utm_campaign || null,
            utm_term: params.utm_term || null,
            utm_content: params.utm_content || null,
            click_id: params.click_id || null,
            device_uuid: params.device_uuid || null,
            referrer_string: referrerString
        };
    } catch (error) {
        console.log('Error parsing referrer string:', error);
        return null;
    }
};

/**
 * Get referrer/campaign data for current platform
 */
export const getReferrerData = async () => {
    try {
        if (Platform.OS === 'android') {
            const referrerString = await getAndroidReferrer();
            if (referrerString) {
                const parsed = parseReferrerString(referrerString);
                if (parsed) {
                    return {
                        ...parsed,
                        platform: 'android',
                        source_type: 'play_store_referrer',
                        referrer_string: referrerString
                    };
                }
            }
        } else if (Platform.OS === 'ios') {
            const campaignData = await getIOSCampaign();
            if (campaignData) {
                return {
                    ...campaignData,
                    platform: 'ios',
                    source_type: 'app_store_campaign'
                };
            }
        }

        return null;
    } catch (error) {
        console.log('Error getting referrer data:', error);
        return null;
    }
};

/**
 * Store referrer data (for deferred deep links)
 */
export const storeReferrerData = async (referrerData) => {
    try {
        if (referrerData) {
            console.log('Storing referrer data:', referrerData);
            await AsyncStorage.setItem(REFERRER_STORAGE_KEY, JSON.stringify(referrerData));
        }
    } catch (error) {
        console.log('Error storing referrer data:', error);
    }
};

/**
 * Send referrer data to backend
 */
export const sendReferrerToBackend = async (userId = null) => {
    try {
        // Check if we already sent referrer (only send once)
        const alreadySent = await AsyncStorage.getItem(REFERRER_SENT_KEY);
        if (alreadySent === 'true') {
            console.log('Referrer already sent to backend');
            return null;
        }

        const referrerData = await getReferrerData();
        
        if (!referrerData) {
            console.log('No referrer data available');
            return null;
        }

        // Get device UUID
        const deviceUUID = await DeviceInfo.getUniqueId();

        // Prepare payload
        const payload = {
            platform: Platform.OS,
            deviceUUID: deviceUUID,
            ...referrerData
        };

        // If user is logged in, include userId
        if (userId) {
            payload.userId = userId;
        }

        console.log('📤 Sending referrer to backend:', payload);

        // Send to backend
        const response = await axiosInstance.post('/track/referrer', payload);

        if (response.success) {
            // Mark as sent
            await AsyncStorage.setItem(REFERRER_SENT_KEY, 'true');
            console.log('Referrer data sent to backend successfully');
            return response;
        }

        return null;
    } catch (error) {
        console.log('Error sending referrer to backend:', error);
        // Don't mark as sent on error, so we can retry
        return null;
    }
};

/**
 * Check if referrer was already sent
 */
export const hasReferrerBeenSent = async () => {
    try {
        const sent = await AsyncStorage.getItem(REFERRER_SENT_KEY);
        return sent === 'true';
    } catch (error) {
        return false;
    }
};

/**
 * Reset referrer sent flag (for testing)
 */
export const resetReferrerSentFlag = async () => {
    try {
        await AsyncStorage.removeItem(REFERRER_SENT_KEY);
    } catch (error) {
        console.log('Error resetting referrer flag:', error);
    }
};

/**
 * Initialize referrer tracking on app launch
 * Should be called early in app lifecycle (in App.js or splash screen)
 */
export const initializeReferrerTracking = async () => {
    try {
        console.log('🔄 Initializing referrer tracking...');

        // Get referrer data
        const referrerData = await getReferrerData();
        
        if (referrerData) {
            console.log(referrerData?.click_id, '📱 Referrer data founddd:', referrerData,);
            await AsyncStorage.setItem('referrer_click_id', `${referrerData?.click_id}`);
            // Store for later use (in case user not logged in yet)
            await storeReferrerData(referrerData);
            
            // Try to send to backend (will be sent when user logs in if not logged in now)
            // We'll call sendReferrerToBackend after user login
            return referrerData;
        } else {
            console.log('📱 No referrer data found');
            return null;
        }
    } catch (error) {
        console.log('Error initializing referrer tracking:', error);
        return null;
    }
};

