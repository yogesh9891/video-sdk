import AsyncStorage from '@react-native-async-storage/async-storage';

class CacheManager {
    static async setCache(key, value, expirationHours = null) {
        try {
            const item = {
                value,
                timestamp: new Date().getTime(),
                expirationHours
            };

            await AsyncStorage.setItem(key, JSON.stringify(item));
            return true;
        } catch (error) {
            console.error('Error setting cache:', error);
            return false;
        }
    }

    static async getCache(key) {
        try {
            const data = await AsyncStorage.getItem(key);
            if (!data) return null;

            const item = JSON.parse(data);

            // Check if the item has expiration
            if (item.expirationHours) {
                const now = new Date().getTime();
                const hours = (now - item.timestamp) / (1000 * 60 * 60);

                // If expired, remove the item and return null
                if (hours >= item.expirationHours) {
                    await AsyncStorage.removeItem(key);
                    return null;
                }
            }

            return item.value;
        } catch (error) {
            console.error('Error getting cache:', error);
            return null;
        }
    }

    static async removeCache(key) {
        try {
            await AsyncStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Error removing cache:', error);
            return false;
        }
    }

    static async clearCache() {
        try {
            await AsyncStorage.clear();
            return true;
        } catch (error) {
            console.error('Error clearing cache:', error);
            return false;
        }
    }
}

export default CacheManager;
