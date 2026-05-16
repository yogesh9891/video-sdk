import { useEffect } from 'react';
import analytics from '@react-native-firebase/analytics';
import { useNavigation, useRoute } from '@react-navigation/native';

export const useAnalytics = (screenName, additionalParams = {}, isActive = true) => {
  let navigation, route;

  try {
    navigation = useNavigation();
    route = useRoute();
  } catch (error) {
    console.warn("useAnalytics called outside of a navigator context");
    return { logEvent: () => { }, logPurchaseForGoogle: () => { } };
  }

  useEffect(() => {
    // Only track screen view if the component is active
    if (!isActive) {
      return;
    }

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

    trackScreenView();
    const unsubscribe = navigation.addListener('focus', trackScreenView);

    return unsubscribe;
  }, [navigation, route, screenName, additionalParams, isActive]);

  const logEvent = async (eventName, params = {}) => {
    try {
      await analytics().logEvent(eventName, params);
      console.log("eventName=============", eventName, params)
    } catch (error) {
      console.error("Error logging event:", error);
    }
  };

  const logPurchaseForGoogle = async (purchaseAmount, currency, parameters) => {
    try {
      await analytics().logEvent('purchase', { purchaseAmount, currency, parameters });
    } catch (error) {
      console.error("Error logging purchase:", error);
    }
  };

  return { logEvent, logPurchaseForGoogle };
};