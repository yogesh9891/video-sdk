import { useCallback, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { Settings, AppEventsLogger, AppLink } from 'react-native-fbsdk-next';

// Global event throttling map (shared with useUnifiedAnalytics)
const eventThrottleMap = new Map();
const EVENT_THROTTLE_MS = 5000; // Throttle same event to max once per 5 seconds

let isInitialized = false; // Track initialization status
const FB_DEDUP_STORAGE_KEY = '@fb_event_dedup_keys'; // AsyncStorage key for FB event deduplication
const FB_PURCHASE_COMPLETED_KEY = '@fb_purchase_completed'; // Marks that FB events should no longer fire after first successful purchase

const useFacebookEvents = (screenName) => {
  const user = useSelector((state) => state.user?.user);
  const fbPurchaseCompletedRef = useRef(false);

  // Load FB purchase completed flag FIRST (before any events can fire)
  useEffect(() => {
    const loadFbPurchaseFlag = async () => {
      try {
        const value = await AsyncStorage.getItem(FB_PURCHASE_COMPLETED_KEY);
        if (value === 'true') {
          fbPurchaseCompletedRef.current = true;
          console.log('[Facebook] ✅ Purchase completed flag loaded from storage - blocking InitiateCheckout, AddToCart, Checkout, Checkout Failure, and Purchase events');
        } else {
          fbPurchaseCompletedRef.current = false;
          console.log('[Facebook] Purchase completed flag not found - all events allowed');
        }
      } catch (e) {
        console.error('[Facebook] Error loading purchase flag:', e);
        fbPurchaseCompletedRef.current = false;
        // ignore
      }
    };
    // Load flag immediately and FIRST - highest priority
    loadFbPurchaseFlag();
  }, []);

  // Mark that a successful purchase has happened - after this, FB events should not fire again
  const markFbPurchaseCompleted = useCallback(async () => {
    console.log('[Facebook] 🔄 markFbPurchaseCompleted called - checking current state...');
    console.log('[Facebook] Current flag value:', fbPurchaseCompletedRef.current);
    
    if (fbPurchaseCompletedRef.current) {
      console.log('[Facebook] ⚠️ Purchase already marked as completed - skipping');
      return;
    }
    
    // Set flag synchronously first to prevent race conditions
    console.log('[Facebook] 🔄 Setting flag to true...');
    fbPurchaseCompletedRef.current = true;
    console.log('[Facebook] ✅ Purchase marked as completed - blocking InitiateCheckout, AddToCart, Checkout, Checkout Failure, and Purchase events');
    console.log('[Facebook] Flag value after setting:', fbPurchaseCompletedRef.current);
    
    try {
      console.log('[Facebook] 🔄 Saving flag to AsyncStorage...');
      await AsyncStorage.setItem(FB_PURCHASE_COMPLETED_KEY, 'true');
      console.log('[Facebook] ✅ Purchase completion flag saved to AsyncStorage');
      
      // Verify it was saved
      console.log('[Facebook] 🔄 Verifying flag in storage...');
      const verify = await AsyncStorage.getItem(FB_PURCHASE_COMPLETED_KEY);
      console.log('[Facebook] Verification result:', verify);
      
      if (verify === 'true') {
        console.log('[Facebook] ✅ Purchase flag verified in storage - blocking will work on next app start');
      } else {
        console.error('[Facebook] ❌ Purchase flag NOT verified in storage! Value:', verify);
      }
    } catch (e) {
      console.error('[Facebook] ❌ Error saving purchase completion flag:', e);
      console.error('[Facebook] Error details:', JSON.stringify(e));
      // ignore persistence errors
    }
    
    console.log('[Facebook] ✅ markFbPurchaseCompleted completed');
  }, []);

  // Helper function to ensure external_id is included in parameters
  const addExternalId = useCallback((parameters = {}) => {
    const externalId = parameters.external_id || user?.userId || user?.details?.phone || null;
    return {
      ...parameters,
      ...(externalId && { external_id: externalId })
    };
  }, [user]);

  // Log a simple event (with throttling and purchase blocking)
  const logEvent = useCallback((eventName, parameters = {}, valueToSum) => {
    // List of events that should be blocked after first purchase
    // Includes: InitiateCheckout, AddToCart, Checkout, Checkout Failure, Purchase, In-App Purchase
    const blockedEventsAfterPurchase = [
      'InitiateCheckout', 
      'AddToCart', 
      'Checkout', 
      'Checkout Failure',
      'Purchase', 
      'In-App Purchase'
    ];
    const isPurchaseCompleted = fbPurchaseCompletedRef.current;
    const shouldBlockEvent = isPurchaseCompleted && blockedEventsAfterPurchase.includes(eventName);
    
    console.log(`[Facebook] 🔍 Event check - Event: ${eventName}, PurchaseCompleted: ${isPurchaseCompleted}, ShouldBlock: ${shouldBlockEvent}`);
    
    if (shouldBlockEvent) {
      // Block InitiateCheckout, AddToCart, Checkout, Checkout Failure, and Purchase after first purchase
      console.log(`[Facebook] 🚫 Event '${eventName}' BLOCKED - first purchase already completed`);
      return;
    }

    // Ensure external_id is always included for Facebook events
    const paramsWithExternalId = addExternalId(parameters);
    
    // Throttle events to prevent API spam
    const eventKey = `${eventName}_${valueToSum || 'no_value'}_${JSON.stringify(paramsWithExternalId)}`;
    const now = Date.now();
    const lastEventTime = eventThrottleMap.get(eventKey) || 0;
    
    if (now - lastEventTime >= EVENT_THROTTLE_MS) {
      console.log("eventName===>", eventName);
      console.log("parameters===>", paramsWithExternalId);
      console.log("valueToSum===>", valueToSum);
      console.log(`[Facebook] ✅ Logging event: ${eventName} with external_id: ${paramsWithExternalId.external_id || 'NOT FOUND'}`);
      
      // Only pass valueToSum if it's provided and greater than 0
      if (valueToSum !== undefined && valueToSum > 0) {
        AppEventsLogger.logEvent(eventName, valueToSum, paramsWithExternalId);
      } else {
        AppEventsLogger.logEvent(eventName, paramsWithExternalId);
      }
      eventThrottleMap.set(eventKey, now);
    }
  }, [addExternalId]);

  // Log a purchase event (with purchase blocking and external_id)
  const logPurchase = useCallback(async (purchaseAmount, currency, parameters = {}) => {
    console.log("purchaseAmount===>", purchaseAmount);
    console.log("currency===>", currency);
    console.log("parameters===>", parameters);
    
    // Check if purchase is already completed
    if (fbPurchaseCompletedRef.current) {
      console.log("[Facebook] 🚫 Purchase event BLOCKED - first purchase already completed");
      return;
    }

    // Ensure external_id is always included for purchase events
    const externalId = parameters.external_id || user?.userId || user?.details?.phone || null;
    const purchaseParams = {
      ...parameters,
      ...(externalId && { external_id: externalId })
    };
    
    console.log('[Facebook] 🔍 External ID check - parameters.external_id:', parameters.external_id);
    console.log('[Facebook] 🔍 External ID check - user?.userId:', user?.userId);
    console.log('[Facebook] 🔍 External ID check - user?.details?.phone:', user?.details?.phone);
    console.log('[Facebook] 🔍 Final externalId:', externalId);
    console.log('[Facebook] 🔍 Purchase params with external_id:', JSON.stringify(purchaseParams));
    console.log("external_id value in purchase:", purchaseParams.external_id || 'NOT FOUND');
    
    try {
      AppEventsLogger.logPurchase(purchaseAmount, currency, purchaseParams);
      console.log('[Facebook] ✅ Purchase logged successfully');
      
      // Mark purchase as completed IMMEDIATELY after logging to prevent subsequent events
      console.log('[Facebook] 🔄 Calling markFbPurchaseCompleted...');
      await markFbPurchaseCompleted();
      console.log('[Facebook] ✅ markFbPurchaseCompleted returned');
    } catch (error) {
      console.error('[Facebook] ❌ Error logging purchase:', error);
    }
  }, [user, markFbPurchaseCompleted]);

  // Log custom events with parameters (with throttling and purchase blocking)
  const logCustomEvent = useCallback((eventName, parameters = {}) => {
    // List of events that should be blocked after first purchase
    // Includes: InitiateCheckout, AddToCart, Checkout, Checkout Failure, Purchase, In-App Purchase
    const blockedEventsAfterPurchase = [
      'InitiateCheckout', 
      'AddToCart', 
      'Checkout', 
      'Checkout Failure',
      'Purchase', 
      'In-App Purchase'
    ];
    const isPurchaseCompleted = fbPurchaseCompletedRef.current;
    const shouldBlockEvent = isPurchaseCompleted && blockedEventsAfterPurchase.includes(eventName);
    
    console.log(`[Facebook] 🔍 Event check - Event: ${eventName}, PurchaseCompleted: ${isPurchaseCompleted}, ShouldBlock: ${shouldBlockEvent}`);
    
    if (shouldBlockEvent) {
      // Block InitiateCheckout, AddToCart, Checkout, Checkout Failure, and Purchase after first purchase
      console.log(`[Facebook] 🚫 Event '${eventName}' BLOCKED - first purchase already completed`);
      return;
    }

    // Ensure external_id is always included for Facebook events
    const paramsWithExternalId = addExternalId(parameters);
    
    // Throttle events to prevent API spam
    const eventKey = `${eventName}_${JSON.stringify(paramsWithExternalId)}`;
    const now = Date.now();
    const lastEventTime = eventThrottleMap.get(eventKey) || 0;
    
    if (now - lastEventTime >= EVENT_THROTTLE_MS) {
      console.log("eventName===>", eventName);
      console.log("parameters===>", paramsWithExternalId);
      console.log(`[Facebook] ✅ Logging event: ${eventName} with external_id: ${paramsWithExternalId.external_id || 'NOT FOUND'}`);
      AppEventsLogger.logEvent(eventName, paramsWithExternalId);
      eventThrottleMap.set(eventKey, now);
    }
  }, [addExternalId]);

  const logConsultationSessionEnd = useCallback((event, parameters = {}) => {
    console.log("event===>", event);
    console.log("parameters===>", parameters);
    let eventName = 'StartTrial';
    let params = {
      currency: "INR",
      source: 'app',
      platform: Platform.OS,
      registration_method: "phone_otp",
      timestamp: new Date().toISOString(),
    }
    let valueToSum = 0; // Default valueToSum
    
    if (parameters?.isFreeConsultation) {
      eventName = 'StartTrial';
      params.trial_period = '5_minutes';
    } else {
      eventName = 'PaidConsultation';
    }
    if (parameters?.session_id) {
      params.session_id = parameters?.session_id;
    }
    if (parameters?.user_id) {
      params.user_id = parameters?.user_id;
    }
    if (parameters?.mode) {
      params.mode = parameters?.mode;
    }
    if (parameters?.amount) {
      params.value = parameters?.amount;
      // Extract amount for valueToSum (convert to number if needed)
      valueToSum = typeof parameters.amount === 'number' ? parameters.amount : parseFloat(parameters.amount) || 0;
    }
    if (parameters?.currency) {
      params.currency = parameters?.currency;
    }
    if (parameters?.source) {
      params.source = parameters?.source;
    }
    
    // Ensure external_id is always included for Facebook events
    const externalId = params.user_id || user?.userId || user?.details?.phone || null;
    if (externalId) {
      params.external_id = externalId;
    }
    
    // Throttle consultation session end events
    const eventKey = `${eventName}_${parameters?.session_id || 'unknown'}`;
    const now = Date.now();
    const lastEventTime = eventThrottleMap.get(eventKey) || 0;
    
    if (now - lastEventTime >= EVENT_THROTTLE_MS) {
      console.log(eventName, "params===>", params);
      console.log("valueToSum===>", valueToSum);
      console.log(`[Facebook] ✅ Logging consultation event: ${eventName} with external_id: ${params.external_id || 'NOT FOUND'}`);
      
      // Pass valueToSum if amount is provided and greater than 0
      if (valueToSum > 0) {
        AppEventsLogger.logEvent(eventName, valueToSum, params);
      } else {
        AppEventsLogger.logEvent(eventName, params);
      }
      eventThrottleMap.set(eventKey, now);
    }
  }, [user]);

  // Log a screen visit event
  const logScreenVisit = useCallback(
    (screen) => {
      if (screen) {
        // AppEventsLogger.logEvent('ScreenVisit', { screenName: screen });
      }
    },
    [],
  );

  // Note: Facebook SDK is already initialized in:
  // 1. Native Android (MainApplication.kt)
  // 2. Native iOS (AppDelegate.mm)
  // 3. useUnifiedAnalytics hook (initializeAllSDKs)
  // No need to initialize again here to prevent API spam
  // useEffect(() => {
  //   if (!isInitialized) {
  //     Settings.initializeSDK();
  //     isInitialized = true;
  //   }
  // }, []);

  // Log screen visit if screenName is passed
  useEffect(() => {
    if (screenName) {
      logScreenVisit(screenName);
    }
  }, [screenName, logScreenVisit]);

  return {
    logEvent,
    logPurchase,
    logCustomEvent,
    logScreenVisit,
    logConsultationSessionEnd,
    markFbPurchaseCompleted // Expose for manual marking if needed
  };
};

export default useFacebookEvents;



/*
  // Automatically log a "ScreenVisit" event for "HomeScreen"
  useFacebookEvents('HomeScreen');

  
const CustomEventScreen = () => {
  const { logEvent, logPurchase } = useFacebookEvents();

  return (
    <View style={styles.container}>
      <Button
        title="Log Custom Event"
        onPress={() => logEvent('CustomEvent', { action: 'ClickedButton' })}
      />
      <Button
        title="Log Event with Price"
        onPress={() => logEvent('Purchase', { item: 'Subscription' }, 99.99)}
      />
      <Button
        title="Log Purchase"
        onPress={() => logPurchase(4.99, 'USD', { item: 'Subscription' })}
      />
    </View>
  );
};

// Usage examples:
// logEvent('EventName', { param1: 'value1' }) - without price
// logEvent('EventName', { param1: 'value1' }, 99.99) - with price as valueToSum
// logEvent('Purchase', { item: 'Product' }, 199.99) - purchase event with price


*/