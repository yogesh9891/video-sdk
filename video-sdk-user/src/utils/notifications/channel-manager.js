/**
 * Unified Channel Manager
 * 
 * Centralized channel creation and management for all notification types.
 * Prevents duplicate channel creation and ensures consistent channel configuration.
 */

import { Platform } from 'react-native';
import notifee, { AndroidImportance } from '@notifee/react-native';

// Cache to track created channels
const createdChannels = new Set();

/**
 * Channel configurations
 */
const CHANNEL_CONFIGS = {
    // Default notification channel
    consultant_waitlist: {
        id: 'consultant_waitlist',
        name: 'Default Channel',
        sound: 'notification',
        importance: AndroidImportance.HIGH,
        vibration: true,
        vibrationPattern: [300, 500],
    },
    // Task notification channel
    task_notifications: {
        id: 'task_notifications',
        name: 'Task Notifications',
        sound: 'session_morning.mp3',
        importance: AndroidImportance.HIGH,
        vibration: true,
        vibrationPattern: [300, 500],
        category: 'alarm',
    },
    // Call notification channel
    call_notification: {
        id: 'call_notification',
        name: 'Call Notifications',
        importance: AndroidImportance.HIGH,
        visibility: AndroidImportance.PUBLIC,
        sound: 'default',
        vibration: true,
    },
    // Active call channel
    active_call: {
        id: 'active_call',
        name: 'Active Call',
        importance: AndroidImportance.HIGH,
        visibility: AndroidImportance.PUBLIC,
        sound: 'default',
        vibration: true,
    },
    // Simple notification channel
    simple_notification: {
        id: 'simple_notification',
        name: 'Simple Notifications',
        importance: AndroidImportance.HIGH,
    },
    // Test channel
    test_channel: {
        id: 'test_channel',
        name: 'Test Channel',
        importance: AndroidImportance.HIGH,
    },
    // iOS notifications channel
    ios_notifications: {
        id: 'ios_notifications',
        name: 'iOS Notifications',
        sound: 'notification.mp3',
    },
};

/**
 * Ensure a notification channel exists (Android only)
 * @param {string} channelId - Channel ID from CHANNEL_CONFIGS
 * @returns {Promise<string|null>} Channel ID or null if not Android
 */
export const ensureChannel = async (channelId) => {
    if (Platform.OS !== 'android') {
        return null;
    }

    // Return immediately if already created
    if (createdChannels.has(channelId)) {
        return channelId;
    }

    const config = CHANNEL_CONFIGS[channelId];
    if (!config) {
        console.warn(`Channel config not found for: ${channelId}`);
        return null;
    }

    try {
        await notifee.createChannel(config);
        createdChannels.add(channelId);
        console.log(`Channel created and cached: ${channelId}`);
        return channelId;
    } catch (error) {
        // Channel might already exist, that's okay
        if (error.message?.includes('already exists')) {
            createdChannels.add(channelId);
            return channelId;
        }
        console.error(`Error creating channel ${channelId}:`, error);
        return null;
    }
};

/**
 * Ensure multiple channels exist
 * @param {string[]} channelIds - Array of channel IDs
 * @returns {Promise<string[]>} Array of created channel IDs
 */
export const ensureChannels = async (channelIds) => {
    if (Platform.OS !== 'android') {
        return [];
    }

    const results = await Promise.all(
        channelIds.map(id => ensureChannel(id))
    );
    
    return results.filter(id => id !== null);
};

/**
 * Get channel configuration
 * @param {string} channelId - Channel ID
 * @returns {object|null} Channel configuration or null
 */
export const getChannelConfig = (channelId) => {
    return CHANNEL_CONFIGS[channelId] || null;
};

/**
 * Check if channel exists
 * @param {string} channelId - Channel ID
 * @returns {boolean} True if channel is cached as created
 */
export const isChannelCreated = (channelId) => {
    return createdChannels.has(channelId);
};

/**
 * Initialize all default channels
 * @returns {Promise<void>}
 */
export const initializeDefaultChannels = async () => {
    if (Platform.OS !== 'android') {
        return;
    }

    const defaultChannels = [
        'consultant_waitlist',
        'task_notifications',
        'call_notification',
    ];

    await ensureChannels(defaultChannels);
    console.log('Default notification channels initialized');
};

