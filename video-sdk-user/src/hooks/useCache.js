import AsyncStorage from '@react-native-async-storage/async-storage';

const useCache = () => {
  const set = async (key, ttl, data) => {
    try {
      const timestamp = Date.now();
      const cacheData = {
        timestamp,
        ttl: ttl === -1 ? -1 : ttl * 60 * 1000, // -1 means permanent, otherwise convert minutes to milliseconds
      };
      await AsyncStorage.multiSet([
        [key, JSON.stringify(data)],
        [`${key}_meta`, JSON.stringify(cacheData)]
      ]);
    } catch (error) {
      console.error('Error setting cache:', error);
    }
  };

  const get = async (key) => {
    try {
      const [value, meta] = await AsyncStorage.multiGet([key, `${key}_meta`]);
      if (!value[1] || !meta[1]) return null;

      const { timestamp, ttl } = JSON.parse(meta[1]);
      const now = Date.now();

      // Check if data is expired (skip check if ttl is -1 for permanent storage)
      if (ttl !== -1 && now - timestamp > ttl) {
        // Remove expired data
        await AsyncStorage.multiRemove([key, `${key}_meta`]);
        return null;
      }

      return JSON.parse(value[1]);
    } catch (error) {
      console.error('Error getting cache:', error);
      return null;
    }
  };

  const del = async (key) => {
    try {
      await AsyncStorage.multiRemove([key, `${key}_meta`]);
    } catch (error) {
      console.error('Error deleting cache:', error);
    }
  };

  return [get, set, del];
};

export default useCache;
