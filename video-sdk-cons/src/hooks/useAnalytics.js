
import { useEffect } from 'react';
import analytics from '@react-native-firebase/analytics';
import { useNavigation, useRoute } from '@react-navigation/native';

export const useAnalytics = (screenName, additionalParams = {}) => {
  const navigation = useNavigation();
  const route = useRoute();

  useEffect(() => {
    // Track screen view function
    const trackScreenView = async () => {
      try {
        await analytics().logScreenView({
          screen_name: screenName || route.name,
          screen_class: screenName || route.name,
          ...additionalParams,
        });
      } catch (error) {
        console.error("Error logging screen view:", error);
      }
    };

    // Track screen view on mount
    trackScreenView();

    // Track screen view on navigation focus
    const unsubscribe = navigation.addListener('focus', trackScreenView);

    // Cleanup listener on unmount
    return unsubscribe;
  }, [navigation, route, screenName, additionalParams]);

  // Function to log specific events
  const logEvent = async (eventName, params = {}) => {
    try {
      await analytics().logEvent(eventName, params);
    } catch (error) {
      console.error("Error logging event:", error);
    }
  };

  // Return logEvent function for custom events
  return { logEvent };
}; 