import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Custom hook that combines useState with AsyncStorage for persistent storage
 * @param {string|number|object} initialState - Initial state value
 * @param {string} storageKey - Key to store the value in AsyncStorage
 * @returns {[any, function]} - Returns state and setState function
 */
const useStateStorage = (initialState, storageKey) => {
    // Initialize state with the initial value
    const [state, setState] = useState(initialState);

    // Load data from storage when component mounts
    useEffect(() => {
        const loadData = async () => {
            try {
                const storedValue = await AsyncStorage.getItem(storageKey);
                if (storedValue !== null) {
                    // Parse the stored value if it's a stringified object
                    const parsedValue = JSON.parse(storedValue);
                    setState(parsedValue);
                }
            } catch (error) {
                console.error('Error loading data from storage:', error);
            }
        };

        loadData();
    }, [storageKey]);

    // Custom setState function that also updates AsyncStorage
    const setStateWithStorage = async (newValue) => {
        try {
            // Handle both function updates and direct value updates
            const valueToStore = typeof newValue === 'function' ? newValue(state) : newValue;

            // Update state
            setState(valueToStore);

            // Store in AsyncStorage
            const valueToStoreString = JSON.stringify(valueToStore);
            await AsyncStorage.setItem(storageKey, valueToStoreString);
        } catch (error) {
            console.error('Error saving data to storage:', error);
        }
    };

    return [state, setStateWithStorage];
};

export default useStateStorage;


export const useLocalStorage = () => {
    // Getter: returns a promise that resolves to the parsed value (or null if not found)
    const getter = async (key) => {
        try {
            const value = await AsyncStorage.getItem(key);
            if (value === null) return null;
            try {
                return JSON.parse(value);
            } catch {
                return value;
            }
        } catch (error) {
            console.error('Error getting value from AsyncStorage:', error);
            return null;
        }
    };

    // Setter: accepts key and value, stores value (stringified if object/array)
    const setter = async (key, value) => {
        try {
            let valueToStore;
            if (typeof value === 'string') {
                valueToStore = value;
            } else {
                valueToStore = JSON.stringify(value);
            }
            await AsyncStorage.setItem(key, valueToStore);
        } catch (error) {
            console.error('Error setting value in AsyncStorage:', error);
        }
    };

    // Return as [getter, setter] for usage: const [getter, setter] = useLocalStorage();
    return [
        getter,
        async (keyOrValue, maybeValue) => {
            // Support both setter(value) and setter(key, value)
            if (maybeValue === undefined) {
                // Only one argument: treat as setter('key', value) is required
                throw new Error('useLocalStorage setter requires both key and value');
            }
            return setter(keyOrValue, maybeValue);
        }
    ];
};