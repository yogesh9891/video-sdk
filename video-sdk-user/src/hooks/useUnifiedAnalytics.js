import { useCallback, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import analytics from '@react-native-firebase/analytics';
import { AppEventsLogger, Settings } from 'react-native-fbsdk-next';
import DeviceInfo from 'react-native-device-info';
import { Platform, Dimensions, AppState } from 'react-native';
import { getStoredTrackingParams } from '../utils/urlTracking';
import axiosInstance from '../utils/axios';
import { STORAGE_KEYS } from '../utils/constant';
import { getValueFromAsyncStorage, removeValueFromAsyncStorage } from '../utils/functions/commons';

// Global singleton to track SDK initialization (prevents multiple initializations)
let globalSDKInitialized = false;
let globalSDKInitializing = false;
let lastAppActivationTime = 0;
let hasActivatedAppFired = false; // Track if ActivatedApp has fired for this session
const APP_ACTIVATION_THROTTLE_MS = 60000; // Only allow ActivatedApp event once per minute

// Reset ActivatedApp flag on each app start (module reload)
// This ensures it fires on every app open
if (typeof global !== 'undefined' && !global.__fbActivatedAppReset) {
  hasActivatedAppFired = false;
  global.__fbActivatedAppReset = true;
}

// Global event throttling map
const eventThrottleMap = new Map();
const EVENT_THROTTLE_MS = 5000; // Throttle same event to max once per 5 seconds
const FB_PURCHASE_COMPLETED_KEY = '@fb_purchase_completed'; // Marks that FB events should no longer fire after first successful purchase
const EVENT_MAPPINGS = {
  app_install: {
    firebase: 'App Install (Custom)',
    meta: 'App Install',
    clevertap: 'App Install',
    backend: 'app_install'
  },
  app_launch: {
    firebase: 'app_activated',
    meta: 'AppLaunch',
    clevertap: 'App_Launched',
    backend: 'app_launched'
  },
  app_uninstall: {
    firebase: 'App Uninstall (Custom)',
    meta: 'App Uninstall (Custom)',
    clevertap: 'App Uninstall',
    backend: 'app_uninstall'
  },
  signup: {
    firebase: 'Signup',
    meta: 'CompleteRegistration',
    clevertap: 'Signup',
    backend: 'signup'
  },
  logged_in: {
    firebase: 'user_logged_in',
    meta: 'user_logged_in',
    clevertap: 'Logged In',
    backend: 'user_logged_in'
  },
  free_consultation: {
    firebase: 'FreeConsultation',
    meta: 'StartTrial',
    clevertap: 'Free Consultation',
    backend: 'free_consultation'
  },
  purchase: {
    firebase: 'Purchase',
    meta: 'In-App Purchase',
    clevertap: 'Wallet Recharge',
    backend: 'purchase'
  },
  checkout_initiate: {
    firebase: 'InitiateCheckout',
    meta: 'InitiateCheckout',
    clevertap: 'Checkout Initiate',
    backend: 'checkout_initiate'
  },
  paid_consultation: {
    firebase: 'PaidConsultation',
    meta: 'Paid Consultation',
    clevertap: 'Purchase Revenue',
    backend: 'paid_consultation'
  },
  ftp: {
    firebase: 'FTP (First time Purchaser)',
    meta: 'FTP (First time Purchaser)',
    clevertap: 'FTP (First time Purchaser)',
    backend: 'ftp'
  },
  add_to_cart: {
    firebase: 'AddToCart',
    meta: 'AddToCart',
    clevertap: 'AddToCart',
    backend: 'add_to_cart'
  }
};

/**
 * Helper function to log Facebook events with proper valueToSum extraction
 * Extracts 'value' or 'amount' from parameters and passes it as valueToSum
 * @param {string} eventName - Name of the event
 * @param {Object} parameters - Event parameters (may contain 'value' or 'amount')
 */
const logFacebookEvent = (eventName, parameters = {}) => {
  // Extract value from parameters (check both 'value' and 'amount' keys)
  let valueToSum = parameters.value !== undefined ? parameters.value : 
                   parameters.amount !== undefined ? parameters.amount : 
                   undefined;
  
  // Convert to number if it's a string
  if (valueToSum !== undefined) {
    valueToSum = typeof valueToSum === 'number' ? valueToSum : parseFloat(valueToSum);
    // If conversion failed or value is 0 or negative, don't pass valueToSum
    if (isNaN(valueToSum) || valueToSum <= 0) {
      valueToSum = undefined;
    }
  }
  
  // Log event with valueToSum if available, otherwise without it
  // Keep value/amount in parameters as well for Facebook's parameter tracking
  if (valueToSum !== undefined && valueToSum > 0) {
    console.log(`[Facebook] Logging event: ${eventName} with valueToSum: ${valueToSum}`);
    AppEventsLogger.logEvent(eventName, valueToSum, parameters);
  } else {
    AppEventsLogger.logEvent(eventName, parameters);
  }
};

/**
 * Unified Analytics Hook
 * Integrates CleverTap, Firebase Analytics, and Meta Ads (Facebook)
 * Automatically includes URL tracking parameters in all events
 */
const useUnifiedAnalytics = () => {
  const trackingParamsRef = useRef(null);
  const deviceInfoRef = useRef(null);
  const user = useSelector((state) => state.user?.user);
  const fbPurchaseCompletedRef = useRef(false);

  // Load FB purchase completed flag FIRST (before tracking params) to ensure it's ready
  // This is critical - flag must be loaded before any events can fire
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

  // Load tracking parameters on mount
  useEffect(() => {
    const loadTrackingParams = async () => {
      const params = await getStoredTrackingParams();
      trackingParamsRef.current = params;
    };
    loadTrackingParams();
  }, []);

  // Load device information immediately (synchronously for basic fields)
  const loadDeviceInfoSync = useCallback(() => {
    try {
      const screenData = Dimensions.get('window');
      // Load basic device info synchronously first
      const basicDeviceInfo = {
        device_id: DeviceInfo.getUniqueIdSync(),
        device_type: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'unknown',
        device_model: DeviceInfo.getModelSync(),
        device_manufacturer: Platform.OS === 'ios' ? 'Apple' : 'Unknown', // Will be updated async
        os_version: DeviceInfo.getSystemVersion(),
        app_version: DeviceInfo.getVersion(),
        app_build: DeviceInfo.getBuildNumberSync(),
        device_language: DeviceInfo.getDeviceLocaleSync(),
        device_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        screen_resolution: {
          width: screenData.width,
          height: screenData.height
        },
        is_jailbroken: false, // Will be updated async
        carrier: null, // Will be updated async
        network_type: null // Will be updated if network info is available
      };
      deviceInfoRef.current = basicDeviceInfo;
      return basicDeviceInfo;
    } catch (error) {
      // Set minimal device info on error
      const minimalDeviceInfo = {
        device_id: DeviceInfo.getUniqueIdSync(),
        device_type: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'unknown',
        device_model: DeviceInfo.getModel(),
        os_version: DeviceInfo.getSystemVersion(),
        app_version: DeviceInfo.getVersion()
      };
      deviceInfoRef.current = minimalDeviceInfo;
      return minimalDeviceInfo;
    }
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

  // Load device information on mount and enhance with async fields
  useEffect(() => {
    // Load basic info immediately
    loadDeviceInfoSync();

    // Enhance with async fields
    const enhanceDeviceInfo = async () => {
      try {
        if (!deviceInfoRef.current) {
          loadDeviceInfoSync();
        }

        const currentInfo = deviceInfoRef.current || {};

        // Load async fields
        const [manufacturer, isJailbroken, carrier] = await Promise.all([
          Platform.OS === 'ios' ? Promise.resolve('Apple') : DeviceInfo.getManufacturer().catch(() => 'Unknown'),
          DeviceInfo.isJailBroken().catch(() => false),
          DeviceInfo.getCarrier().catch(() => null)
        ]);

        // Update device info with async fields
        deviceInfoRef.current = {
          ...currentInfo,
          device_manufacturer: manufacturer,
          is_jailbroken: isJailbroken || false,
          carrier: carrier
        };
      } catch (error) {
        // console.error('[Analytics] Error enhancing device info:', error);
      }
    };

    enhanceDeviceInfo();
  }, [loadDeviceInfoSync]);

  // Initialize batching system on mount (only once)
  useEffect(() => {
    // Prevent multiple initializations
    if (isInitializedRef.current) {
      return;
    }
    isInitializedRef.current = true;

    // Load queued events from storage (async, don't wait)
    loadQueuedEvents();

    // Start batch timer after a delay to prevent immediate firing on app launch
    // This gives time for events to accumulate before first batch
    const timerStartDelay = setTimeout(() => {
      startBatchTimer();
    }, 10000); // Start timer after 10 seconds

    // Handle app state changes - only set up once
    if (!appStateSubscriptionRef.current) {
      let currentAppState = AppState.currentState;
      let isFlushing = false; // Prevent multiple simultaneous flushes

      appStateSubscriptionRef.current = AppState.addEventListener('change', (nextAppState) => {
        // Only process state changes, not initial state
        if (currentAppState === nextAppState) {
          return;
        }

        if (nextAppState === 'background' || nextAppState === 'inactive') {
          // App going to background - flush queue (only once)
          if (!isFlushing) {
            isFlushing = true;
            // console.log('[Analytics] App going to background, flushing queue');
            flushQueue().finally(() => {
              isFlushing = false;
            });
            stopBatchTimer();
          }
        } else if (nextAppState === 'active' && currentAppState !== 'active') {
          // App coming to foreground - restart timer after delay
          // console.log('[Analytics] App coming to foreground');
          setTimeout(() => {
            startBatchTimer();
          }, 5000); // Start timer after 5 seconds when coming to foreground
        }

        currentAppState = nextAppState;
      });
    }

    // Cleanup on unmount
    return () => {
      clearTimeout(timerStartDelay);
      if (appStateSubscriptionRef.current) {
        appStateSubscriptionRef.current.remove();
        appStateSubscriptionRef.current = null;
      }
      stopBatchTimer();
      // Flush queue on unmount (only if not already processing)
      if (!isProcessingRef.current) {
        flushQueue();
      }
      isInitializedRef.current = false;
      isEventsLoadedRef.current = false; // Reset for next mount
    };
  }, []); // Empty dependency array - only run once on mount

  const initializeAllSDKs = useCallback(() => {
    // Prevent multiple simultaneous initializations
    if (globalSDKInitializing) {
      return;
    }

    globalSDKInitializing = true;
    
    // Reset ActivatedApp flag on each initialization (ensures it fires on app open)
    // This allows ActivatedApp to fire even if SDK was already initialized
    const shouldFireActivatedApp = !hasActivatedAppFired;

    try {
      // Only initialize if not already initialized
      if (!globalSDKInitialized) {
        // Note: Native Android/iOS already initializes Facebook SDK in MainApplication/AppDelegate
        // Only initialize React Native SDK if not already done natively
        try {
          const sdkVersion = Settings.getSDKVersion();
          if (!sdkVersion) {
            // Only initialize if SDK version is not available (not initialized)
            Settings.initializeSDK();
          }
        } catch (e) {
          // If getSDKVersion fails, try to initialize
          try {
            Settings.initializeSDK();
          } catch (initError) {
            // SDK might already be initialized natively, ignore
          }
        }

        // Enable automatic event logging (only set once)
        Settings.setAutoLogAppEventsEnabled(true);
        Settings.setAdvertiserIDCollectionEnabled(true);
        Settings.setAdvertiserTrackingEnabled(true);
        
        globalSDKInitialized = true;
      }

      // Log ActivatedApp event on app open (always fire, regardless of purchase status)
      // This event should always fire on app activation, not blocked by purchase flag
      const now = Date.now();
      // Always fire on first initialization or if enough time has passed
      if (shouldFireActivatedApp || (now - lastAppActivationTime >= APP_ACTIVATION_THROTTLE_MS)) {
        try {
          if (shouldFireActivatedApp) {
            console.log('[Facebook] Logging ActivatedApp event (first open of session)');
          } else {
            console.log('[Facebook] Logging ActivatedApp event (throttled - 60s passed)');
          }
          AppEventsLogger.logEvent(AppEventsLogger.AppEvents.ActivatedApp);
          lastAppActivationTime = now;
          hasActivatedAppFired = true;
        } catch (e) {
          console.error('[Facebook] Error logging ActivatedApp event:', e);
          // Ignore errors - might already be activated natively
        }
      } else {
        const secondsSinceLastFire = Math.floor((now - lastAppActivationTime) / 1000);
        console.log(`[Facebook] ActivatedApp event throttled - only ${secondsSinceLastFire}s since last fire (need 60s)`);
      }
    } catch (error) {
      // console.error('Error initializing all SDKs:', error);
    } finally {
      globalSDKInitializing = false;
    }
  }, []);
  /**
   * Merge tracking parameters with event parameters
   * Always includes external_id for Facebook events
   */
  const mergeTrackingParams = useCallback((params = {}) => {
    const tracking = trackingParamsRef.current || {};
    
    // Always get external_id - prioritize from params, then user state
    const externalId = params.external_id || user?.userId || user?.details?.phone || params.userId || params.user_id || null;
    
    return {
      ...params,
      // Include source if available
      ...(user?.details?.phone && { Identity: user?.details?.phone, phone: user?.details?.phone }),
      // External ID for Meta events - ALWAYS include if available (critical for Facebook tracking)
      ...(externalId && { external_id: externalId }),
      ...(tracking.source && { source: tracking.source }),
      // Include UTM parameters if available
      ...(tracking.utm_source && { utm_source: tracking.utm_source }),
      ...(tracking.utm_medium && { utm_medium: tracking.utm_medium }),
      ...(tracking.utm_campaign && { utm_campaign: tracking.utm_campaign }),
      ...(tracking.utm_term && { utm_term: tracking.utm_term }),
      ...(tracking.utm_content && { utm_content: tracking.utm_content }),


      timestamp: new Date().toISOString(),
      platform: Platform.OS,

    };
  }, [user]);

  /**
   * Log event to all analytics platforms
   * @param {string} eventName - Name of the event
   * @param {Object} params - Event parameters
   */
  const logEvent = useCallback(async (eventName, params = {}) => {

    try {
    console.log("params===>",params);
    console.log("eventName===>",eventName);
    const mergedParams = mergeTrackingParams(params);
    const platformStatuses = {
      clevertap: { success: false, error: null },
      firebase: { success: false, error: null },
      meta: { success: false, error: null },
      backend: { success: false, error: null }
    };


    // Firebase Analytics
    try {
      if (eventName === 'InitiateCheckout') {
        await analytics().logBeginCheckout({
          currency: "INR",                     // REQUIRED if value is used
          value: Number(mergedParams?.amount), // must be a number, not string
          items: [
            {
              item_id: 'recharge',
              item_name: 'Recharge',
              price: Number(mergedParams?.amount), // recommended
              quantity: 1,                          // recommended
            },
          ],
        });
      } else {
        await analytics().logEvent(eventName, mergedParams);
      }
      platformStatuses.firebase.success = true;
      // console.log(`[Analytics] Firebase: Event logged successfully: ${eventName}`);
    } catch (error) {
      platformStatuses.firebase.error = error.message;
      // console.error(`[Analytics] Firebase: Failed to log event ${eventName}:`, error.message);
    }

    // Meta Ads (Facebook) - with throttling and purchase blocking
    // Only block InitiateCheckout, AddToCart, Checkout, Checkout Failure, and Purchase events after first purchase
    // All other events should continue to work
    try {
      // List of events that should be blocked after first purchase
      const blockedEventsAfterPurchase = ['InitiateCheckout', 'AddToCart', 'Checkout', 'Checkout Failure', 'Purchase', 'In-App Purchase'];
      const isPurchaseCompleted = fbPurchaseCompletedRef.current;
      const shouldBlockEvent = isPurchaseCompleted && blockedEventsAfterPurchase.includes(eventName);
      
      console.log(`[Facebook] 🔍 Event check - Event: ${eventName}, PurchaseCompleted: ${isPurchaseCompleted}, ShouldBlock: ${shouldBlockEvent}`);
      
      if (shouldBlockEvent) {
        // Block InitiateCheckout, AddToCart, Checkout, and Purchase after first purchase
        console.log(`[Facebook] 🚫 Event '${eventName}' BLOCKED - first purchase already completed`);
        platformStatuses.meta.success = true;
      } else {
        // Allow all other events or allow these events if purchase not completed yet
        // Ensure external_id is always included for Facebook events
        const externalId = mergedParams.external_id || user?.userId || user?.details?.phone || null;
        const paramsWithExternalId = {
          ...mergedParams,
          ...(externalId && { external_id: externalId })
        };
        
        // Throttle events to prevent API spam
        const eventKey = `${eventName}_${JSON.stringify(paramsWithExternalId)}`;
        const now = Date.now();
        const lastEventTime = eventThrottleMap.get(eventKey) || 0;
        
        if (now - lastEventTime >= EVENT_THROTTLE_MS) {
          const metaSafeParams = sanitizeForClientSDK(paramsWithExternalId);
          console.log(`[Facebook] ✅ Logging event: ${eventName} with external_id: ${metaSafeParams.external_id || 'NOT FOUND'}`);
          logFacebookEvent(eventName, metaSafeParams);
          eventThrottleMap.set(eventKey, now);
          platformStatuses.meta.success = true;
          // console.log(`[Analytics] Meta: Event logged successfully: ${eventName}`);
        } else {
          // Event throttled - skip logging
          platformStatuses.meta.success = true; // Mark as success to avoid retries
          // console.log(`[Analytics] Meta: Event throttled: ${eventName}`);
        }
      }
    } catch (error) {
      platformStatuses.meta.error = error.message;
      // console.error(`[Analytics] Meta: Failed to log event ${eventName}:`, error.message);
    }

    // Log to backend API with platform statuses
    try {
      platformStatuses.backend.success = true;

      await logEventToBackend(eventName, mergedParams, platformStatuses);
    } catch (error) {
      platformStatuses.backend.error = error.message;
      // console.error(`[Analytics] Backend: Failed to log event ${eventName}:`, error.message);
    }

    // Summary log
  } catch (error) {
    console.log("error===>",error);
  }
    // console.log(`[Analytics] Event ${eventName}: ${successCount}/${totalPlatforms} platforms succeeded`, platformStatuses);
  }, [mergeTrackingParams, logEventToBackend, user]);

  /**
   * Log screen view to all analytics platforms
   * @param {string} screenName - Name of the screen
   * @param {Object} params - Additional parameters
   */
  const logScreenView = useCallback(async (screenName, params = {}) => {
    const mergedParams = mergeTrackingParams({
      screen_name: screenName,
      screen_class: screenName,
      ...params
    });
    const platformStatuses = {
      clevertap: { success: false, error: null },
      firebase: { success: false, error: null },
      meta: { success: false, error: null },
      backend: { success: false, error: null }
    };


    // Firebase Analytics
    try {
      await analytics().logScreenView({
        screen_name: screenName,
        screen_class: screenName,
        ...mergedParams
      });
      platformStatuses.firebase.success = true;
      // console.log(`[Analytics] Firebase: Screen view logged successfully: ${screenName}`);
    } catch (error) {
      platformStatuses.firebase.error = error.message;
      // console.error(`[Analytics] Firebase: Failed to log screen view ${screenName}:`, error.message);
    }

    // Meta Ads (Facebook) - Screen view as custom event
    try {
      // AppEventsLogger.logEvent('ScreenView', {
      //   screen_name: screenName,
      //   ...mergedParams
      // });
      platformStatuses.meta.success = true;
      // console.log(`[Analytics] Meta: Screen view logged successfully: ${screenName}`);
    } catch (error) {
      platformStatuses.meta.error = error.message;
      // console.error(`[Analytics] Meta: Failed to log screen view ${screenName}:`, error.message);
    }

    // Log to backend API with platform statuses
    try {
      platformStatuses.backend.success = true;

      await logEventToBackend('screen_view', {
        screen_name: screenName,
        ...mergedParams
      }, platformStatuses);
    } catch (error) {
      platformStatuses.backend.error = error.message;
      // console.error(`[Analytics] Backend: Failed to log screen view ${screenName}:`, error.message);
    }

    // Summary log
    const successCount = Object.values(platformStatuses).filter(p => p.success).length;
    const totalPlatforms = Object.keys(platformStatuses).length;
    // console.log(`[Analytics] Screen view ${screenName}: ${successCount}/${totalPlatforms} platforms succeeded`, platformStatuses);
  }, [mergeTrackingParams]);

  /**
   * Log purchase event to all analytics platforms
   * @param {number} purchaseAmount - Purchase amount
   * @param {string} currency - Currency code (e.g., 'USD', 'INR')
   * @param {Object} params - Additional parameters
   */
  const logPurchase = useCallback(async (purchaseAmount, currency = 'INR', params = {}) => {
    const mergedParams = mergeTrackingParams({
      value: purchaseAmount,
      currency: currency,
      ...params
    });
    const platformStatuses = {
      clevertap: { success: false, error: null },
      firebase: { success: false, error: null },
      meta: { success: false, error: null },
      backend: { success: false, error: null }
    };

    // Firebase Analytics
    try {
      await analytics().logEvent('purchase', {
        value: purchaseAmount,
        currency: currency,
        ...mergedParams
      });
      platformStatuses.firebase.success = true;
      // console.log(`[Analytics] Firebase: Purchase logged successfully: ${purchaseAmount} ${currency}`);
    } catch (error) {
      platformStatuses.firebase.error = error.message;
      // console.error(`[Analytics] Firebase: Failed to log purchase:`, error.message);
    }

    // Meta Ads (Facebook) - Purchase events (only for first successful purchase)
    try {
      if (!fbPurchaseCompletedRef.current) {
        // Ensure external_id is included in purchase event
        // Get external_id from user state if not in mergedParams
        const externalId = mergedParams.external_id || user?.userId || user?.details?.phone;
        console.log('[Facebook] 🔍 External ID check - mergedParams.external_id:', mergedParams.external_id);
        console.log('[Facebook] 🔍 External ID check - user?.userId:', user?.userId);
        console.log('[Facebook] 🔍 External ID check - user?.details?.phone:', user?.details?.phone);
        console.log('[Facebook] 🔍 Final externalId:', externalId);
        
        const purchaseParams = {
          ...mergedParams,
          // ALWAYS include external_id - don't make it conditional
          external_id: externalId || mergedParams.external_id || user?.userId || user?.details?.phone || null,
        };
        
        console.log('[Facebook] 🔍 Purchase params before sanitize:', JSON.stringify(purchaseParams));
        const metaSafeParams = sanitizeForClientSDK(purchaseParams);
        console.log('[Facebook] 🔍 Purchase params after sanitize:', JSON.stringify(metaSafeParams));
        console.log("metaSafeParams with external_id=>>logPurchase>>>>>>>>>>>>>>>>>", metaSafeParams);
        console.log("external_id value in purchase:", metaSafeParams.external_id || 'NOT FOUND');
        
        AppEventsLogger.logPurchase(purchaseAmount, currency, metaSafeParams);
        platformStatuses.meta.success = true;
        
        // Mark purchase as completed IMMEDIATELY after logging to prevent subsequent events
        console.log('[Facebook] 🔄 Calling markFbPurchaseCompleted...');
        await markFbPurchaseCompleted();
        console.log('[Facebook] ✅ markFbPurchaseCompleted returned');
        // console.log(`[Analytics] Meta: Purchase logged successfully: ${purchaseAmount} ${currency}`);
      } else {
        // Purchase already completed - skip Facebook event
        console.log("[Facebook] Purchase event skipped - first purchase already completed");
        platformStatuses.meta.success = true;
      }
    } catch (error) {
      platformStatuses.meta.error = error.message;
      // console.error(`[Analytics] Meta: Failed to log purchase:`, error.message);
    }

    // Log to backend API with platform statuses
    try {
      platformStatuses.backend.success = true;

      await logEventToBackend('purchase', {
        purchase_amount: purchaseAmount,
        currency: currency,
        ...mergedParams
      }, platformStatuses);
    } catch (error) {
      platformStatuses.backend.error = error.message;
      // console.error(`[Analytics] Backend: Failed to log purchase:`, error.message);
    }

    // Summary log
    const successCount = Object.values(platformStatuses).filter(p => p.success).length;
    const totalPlatforms = Object.keys(platformStatuses).length;
    // console.log(`[Analytics] Purchase ${purchaseAmount} ${currency}: ${successCount}/${totalPlatforms} platforms succeeded`, platformStatuses);

    // Note: markFbPurchaseCompleted() is already called immediately after logging purchase event above
    // to prevent any subsequent Facebook events from firing
  }, [mergeTrackingParams, logEventToBackend, markFbPurchaseCompleted]);

  /**
   * Set user properties across all platforms
   * @param {Object} userProperties - User properties object
   */
  const setUserProperties = useCallback(async (userProperties) => {
    const mergedParams = mergeTrackingParams(userProperties);

    try {
      // Firebase Analytics
      Object.keys(mergedParams).forEach(key => {
        analytics().setUserProperty(key, String(mergedParams[key]));
      });

      // Meta Ads (Facebook) - Set user properties as custom event (throttled)
      const eventKey = `UserPropertiesUpdated_${JSON.stringify(mergedParams)}`;
      const now = Date.now();
      const lastEventTime = eventThrottleMap.get(eventKey) || 0;
      
      if (now - lastEventTime >= EVENT_THROTTLE_MS) {
        const metaSafeParams = sanitizeForClientSDK(mergedParams);
        logFacebookEvent('UserPropertiesUpdated', metaSafeParams);
        eventThrottleMap.set(eventKey, now);
      }

      // Log to backend API
      const platformStatuses = {
        clevertap: { success: true, error: null },
        firebase: { success: true, error: null },
        meta: { success: true, error: null },
        backend: { success: false, error: null }
      };

      try {
        platformStatuses.backend.success = true;

        await logEventToBackend('user_properties_updated', mergedParams, platformStatuses);
      } catch (error) {
        platformStatuses.backend.error = error.message;
      }

      // console.log(`[Analytics] User properties set:`, mergedParams, platformStatuses);
    } catch (error) {
      // console.error(`[Analytics] Error setting user properties:`, error);
    }
  }, [mergeTrackingParams, logEventToBackend]);

  /**
   * Identify user across all platforms
   * @param {string} userId - User ID
   * @param {Object} userProperties - User properties
   */
  const identifyUser = useCallback(async (userId, userProperties = {}) => {
    const mergedParams = mergeTrackingParams(userProperties);

    try {
      // Firebase Analytics
      await analytics().setUserId(userId);
      Object.keys(mergedParams).forEach(key => {
        analytics().setUserProperty(key, String(mergedParams[key]));
      });

      // Meta Ads (Facebook) - User identification (throttled)
      const eventKey = `UserIdentified_${userId}`;
      const now = Date.now();
      const lastEventTime = eventThrottleMap.get(eventKey) || 0;
      
      if (now - lastEventTime >= EVENT_THROTTLE_MS) {
        const metaSafeParams = sanitizeForClientSDK({
          user_id: userId,
          ...mergedParams
        });
        logFacebookEvent('UserIdentified', metaSafeParams);
        eventThrottleMap.set(eventKey, now);
      }

      // Log to backend API
      const platformStatuses = {
        clevertap: { success: true, error: null },
        firebase: { success: true, error: null },
        meta: { success: true, error: null },
        backend: { success: false, error: null }
      };

      try {
        platformStatuses.backend.success = true;

        await logEventToBackend('user_identified', {
          user_id: userId,
          ...mergedParams
        }, platformStatuses);
      } catch (error) {
        platformStatuses.backend.error = error.message;
      }

      // console.log(`[Analytics] User identified: ${userId}`, mergedParams, platformStatuses);
    } catch (error) {
      // console.error(`[Analytics] Error identifying user:`, error);
    }
  }, [mergeTrackingParams, logEventToBackend]);

  /**
   * Get user ID from Redux store or AsyncStorage
   */
  const getUserId = useCallback(async () => {
    try {
      // Try to get from Redux store first
      if (user?.details?.phone || user?.userId) {
        return user.details?.phone || user.userId;
      }

      // Fallback to AsyncStorage
      const token = await AsyncStorage.getItem(STORAGE_KEYS.userToken);
      if (token) {
        // If we have a token, we might be able to extract user info
        // For now, return null and let backend handle it
        return null;
      }

      return null;
    } catch (error) {
      // console.warn('[Analytics] Error getting user ID:', error);
      return null;
    }
  }, [user]);

  /**
   * Get device information (cached or load if not available)
   */
  const getDeviceInfo = useCallback(() => {
    // If device info is not loaded, load it synchronously
    if (!deviceInfoRef.current) {
      // console.warn('[Analytics] Device info not loaded, loading now...');
      return loadDeviceInfoSync();
    }
    return deviceInfoRef.current;
  }, [loadDeviceInfoSync]);

  // Event batching queue
  const eventQueueRef = useRef([]);
  const batchTimerRef = useRef(null);
  const isProcessingRef = useRef(false);
  const isInitializedRef = useRef(false);
  const isEventsLoadedRef = useRef(false);
  const lastBatchTimeRef = useRef(0);
  const appStateSubscriptionRef = useRef(null);
  const BATCH_SIZE = 10; // Send batch when queue reaches this size
  const BATCH_INTERVAL = 30000; // Send batch every 30 seconds
  const MIN_BATCH_INTERVAL = 5000; // Minimum 5 seconds between batches to prevent rapid calls
  const QUEUE_STORAGE_KEY = '@analytics_event_queue'; // AsyncStorage key for offline queue
  const pendingBatchTimeoutRef = useRef(null); // Track pending batch timeout

  /**
   * Save event queue to AsyncStorage
   */
  const saveQueueToStorage = useCallback(async (queue) => {
    try {
      if (queue.length > 0) {
        await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
      } else {
        await AsyncStorage.removeItem(QUEUE_STORAGE_KEY);
      }
    } catch (error) {
      // console.error('[Analytics] Error saving queue to storage:', error);
    }
  }, []);

  const logRegistrationEvent = async (params) => {

    const response = await axiosInstance.post('/analytics/log-registration', params);
    return response;
  }
  const logSingleEvent = async (params) => {
    const response = await axiosInstance.post('/analytics/log-event', params);
    return response;
  }
  /**
   * 
   * Process and send batch of events to backend
   */
  const processBatch = useCallback(async () => {
    // Prevent concurrent processing
    if (isProcessingRef.current) {
      // console.log('[Analytics] Batch already processing, skipping...');
      return;
    }

    if (eventQueueRef.current.length === 0) {
      return;
    }

    // Debounce: Prevent rapid batch processing (minimum 5 seconds between batches)
    const now = Date.now();
    const timeSinceLastBatch = now - lastBatchTimeRef.current;
    if (timeSinceLastBatch < MIN_BATCH_INTERVAL && lastBatchTimeRef.current > 0) {
      // console.log(`[Analytics] Batch debounced (${timeSinceLastBatch}ms since last batch, min ${MIN_BATCH_INTERVAL}ms). Queue size: ${eventQueueRef.current.length}`);
      // Schedule processing after debounce period to allow more events to accumulate
      const waitTime = MIN_BATCH_INTERVAL - timeSinceLastBatch;
      setTimeout(() => {
        if (eventQueueRef.current.length > 0 && !isProcessingRef.current) {
          // console.log(`[Analytics] Processing delayed batch after debounce. Queue size: ${eventQueueRef.current.length}`);
          processBatch();
        }
      }, waitTime);
      return;
    }

    // Clear any pending batch timeout since we're processing now
    if (pendingBatchTimeoutRef.current) {
      clearTimeout(pendingBatchTimeoutRef.current);
      pendingBatchTimeoutRef.current = null;
    }

    isProcessingRef.current = true;
    lastBatchTimeRef.current = now;
    const batch = [...eventQueueRef.current];
    eventQueueRef.current = []; // Clear queue immediately
    await saveQueueToStorage([]); // Clear storage

    try {
      // Get user ID and device info once for the batch
      const userId = await getUserId();
      const deviceInfo = getDeviceInfo();
      const clickId =  await AsyncStorage.getItem('referrer_click_id');

      // Prepare batch payload
      // Use the current user ID and device info, but preserve each event's original timestamp
      const batchPayload = {
        events: batch.map(event => ({
          event_name: event.eventName,
          event_params: event.params,
          userId: userId || event.params.user_id || null,
          timestamp: event.timestamp, // Preserve original event timestamp (when user action occurred)
          platform: 'mobile',
          platform_statuses: event.platformStatuses || {},
          device_info: deviceInfo,
          refer_id: clickId || null
        })),
        batch_size: batch.length,
        batch_timestamp: new Date().toISOString() // This is just metadata about when batch was sent
      };

      // Log timestamps to verify they're different
      const timestamps = batch.map(e => e.timestamp);
      // console.log(`[Analytics] Sending batch of ${batch.length} events to backend`);
      // console.log(`[Analytics] Event timestamps:`, timestamps);

      // Send batch to backend
      const response = await axiosInstance.post('/analytics/log-events-batch', batchPayload);

      if (response?.success) {
        // console.log(`[Analytics] Backend: Batch of ${batch.length} events logged successfully`);
      } else {
        // console.warn(`[Analytics] Backend: Batch logging returned non-success`, response);
        // Re-queue events if batch failed
        eventQueueRef.current = [...batch, ...eventQueueRef.current];
        await saveQueueToStorage(eventQueueRef.current);
      }
    } catch (error) {
      // console.warn(`[Analytics] Backend batch logging failed:`, error.message);
      // Re-queue events if batch failed
      eventQueueRef.current = [...batch, ...eventQueueRef.current];
      await saveQueueToStorage(eventQueueRef.current);
    } finally {
      isProcessingRef.current = false;
    }
  }, [getUserId, getDeviceInfo, saveQueueToStorage]);

  /**
   * Load queued events from AsyncStorage on mount
   */
  const loadQueuedEvents = useCallback(async () => {
    // Prevent loading multiple times
    if (isEventsLoadedRef.current) {
      return;
    }
    isEventsLoadedRef.current = true;

    try {
      const storedQueue = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
      if (storedQueue) {
        const parsedQueue = JSON.parse(storedQueue);
        if (Array.isArray(parsedQueue) && parsedQueue.length > 0) {
          eventQueueRef.current = parsedQueue;
          // console.log(`[Analytics] Loaded ${parsedQueue.length} queued events from storage`);
          // Don't process immediately - let the timer handle it or wait for new events
          // This prevents multiple batch calls on app launch
        }
      }
    } catch (error) {
      // console.error('[Analytics] Error loading queued events:', error);
      isEventsLoadedRef.current = false; // Reset on error to allow retry
    }
  }, []);

  /**
   * Queue event for batch processing
   */
  const queueEvent = useCallback(async (eventName, params = {}, platformStatuses = {}) => {
    const event = {
      eventName,
      params,
      platformStatuses,
      timestamp: new Date().toISOString()
    };

    eventQueueRef.current.push(event);
    await saveQueueToStorage(eventQueueRef.current);

    // Only send immediately if batch size reached AND enough time has passed since last batch
    if (eventQueueRef.current.length >= BATCH_SIZE) {
      const now = Date.now();
      const timeSinceLastBatch = now - lastBatchTimeRef.current;

      // Clear any pending batch timeout
      if (pendingBatchTimeoutRef.current) {
        clearTimeout(pendingBatchTimeoutRef.current);
        pendingBatchTimeoutRef.current = null;
      }

      if (timeSinceLastBatch >= MIN_BATCH_INTERVAL || lastBatchTimeRef.current === 0) {
        // console.log(`[Analytics] Batch size reached (${BATCH_SIZE}), processing batch immediately`);
        // Use setTimeout to allow debounce check in processBatch
        pendingBatchTimeoutRef.current = setTimeout(() => {
          pendingBatchTimeoutRef.current = null;
          processBatch();
        }, 100);
      } else {
        // Wait for debounce period before sending
        const waitTime = MIN_BATCH_INTERVAL - timeSinceLastBatch;
        // console.log(`[Analytics] Batch size reached but debouncing for ${waitTime}ms. Current queue: ${eventQueueRef.current.length}`);
        pendingBatchTimeoutRef.current = setTimeout(() => {
          pendingBatchTimeoutRef.current = null;
          if (eventQueueRef.current.length > 0 && !isProcessingRef.current) {
            // console.log(`[Analytics] Processing debounced batch. Queue size: ${eventQueueRef.current.length}`);
            processBatch();
          }
        }, waitTime);
      }
    }
  }, [processBatch, saveQueueToStorage]);

  const sanitizeForClientSDK = (params) => {
    try { 
      const safeParams = {};
      Object.keys(params).forEach((key) => {
        const value = params[key];

        // Skip null, undefined, or empty values - BUT preserve external_id even if empty
        if ((value === null || value === undefined || value === '') && key !== 'external_id') {
          return;
        }

        // Hash phone & email to avoid Meta sanitization rejection
        if (key === "phone" || key === "email" || key === "user_id" || key === "phone_number" || key === 'Identity') {
          try {
            // const stringValue = value.toString();
            // // Use CryptoJS.SHA256 to hash the value
            // const hashedValue = CryptoJS.SHA256(stringValue).toString();
            // safeParams[key + "_hashed"] = hashedValue;
            // console.log(`[Analytics] Hashed ${key}: ${stringValue.substring(0, 3)}*** -> ${hashedValue.substring(0, 10)}...`);
          } catch (hashError) {
            console.error(`[Analytics] Error hashing ${key}:`, hashError);
            // Skip hashing if it fails, but don't include the original value
          }
        } else if (key === "value") {
          safeParams[key] = Number(value);
        }
        // Ignore IP addresses — Meta drops them
        else if (key === "ipAddress") {
          // skip
        }
        // Explicitly preserve external_id for Facebook events - CRITICAL
        // external_id should always be included if it exists, even if empty string
        else if (key === "external_id") {
          if (value !== null && value !== undefined) {
            safeParams[key] = value;
            console.log('[Facebook] ✅ external_id preserved in sanitize:', value);
          } else {
            console.log('[Facebook] ⚠️ external_id is null/undefined, skipping');
          }
        }
        else {
          safeParams[key] = value;
        }
      });
      // Ensure FB-friendly event_time (Unix seconds) is present
      if (!safeParams.event_time) {
        let sourceTimestamp = params.timestamp || params.event_time;
        let eventTimeSeconds = null;
        if (typeof sourceTimestamp === 'number') {
          // If already numeric, assume seconds or ms and normalize to seconds
          eventTimeSeconds = sourceTimestamp > 1e12
            ? Math.floor(sourceTimestamp / 1000)
            : Math.floor(sourceTimestamp);
        } else if (typeof sourceTimestamp === 'string') {
          const d = new Date(sourceTimestamp);
          if (!isNaN(d.getTime())) {
            eventTimeSeconds = Math.floor(d.getTime() / 1000);
          }
        }
        if (!eventTimeSeconds) {
          eventTimeSeconds = Math.floor(Date.now() / 1000);
        }
        safeParams.event_time = eventTimeSeconds;
      }
      // Ensure event_id is present for FB events using order / session identifiers
      if (!safeParams.event_id) {
        if (safeParams.orderId) {
          safeParams.event_id = safeParams.orderId;
        } else if (safeParams.order_id) {
          safeParams.event_id = safeParams.order_id;
        } else if (safeParams.session_id) {
          safeParams.event_id = safeParams.session_id;
        }
      }
      console.log("sanitizeForClientSDK result===>", safeParams);
      return safeParams;
    } catch (error) {
      console.log("error===>",error);
      return params;
    }
  }

  /**
   * Start batch timer
   */
  const startBatchTimer = useCallback(() => {
    // Don't start timer if already running
    if (batchTimerRef.current) {
      return;
    }

    // Clear any existing timer first (safety check)
    if (batchTimerRef.current) {
      clearInterval(batchTimerRef.current);
    }

    // Start timer
    batchTimerRef.current = setInterval(() => {
      if (eventQueueRef.current.length > 0) {
        // console.log(`[Analytics] Batch interval reached, processing ${eventQueueRef.current.length} events`);
        processBatch();
      }
    }, BATCH_INTERVAL);
  }, [processBatch]);

  /**
   * Stop batch timer
   */
  const stopBatchTimer = useCallback(() => {
    if (batchTimerRef.current) {
      clearInterval(batchTimerRef.current);
      batchTimerRef.current = null;
    }
  }, []);

  /**
   * Force flush queue (send all pending events immediately)
   */
  const flushQueue = useCallback(async () => {
    // Prevent multiple simultaneous flushes
    if (isProcessingRef.current) {
      // console.log('[Analytics] Already processing, skipping flush...');
      return;
    }

    if (eventQueueRef.current.length > 0) {
      // console.log(`[Analytics] Flushing queue with ${eventQueueRef.current.length} events`);
      await processBatch();
    }
  }, [processBatch]);

  /**
   * Log event to backend API
   * @param {string} eventName - Event name
   * @param {Object} params - Event parameters
   * @param {Object} platformStatuses - Status of each analytics platform
   */
  const logEventToBackend = useCallback(async (eventName, params = {}, platformStatuses = {}) => {
    // Queue event instead of sending immediately
    // This batches events and reduces API calls
    await queueEvent(eventName, params, platformStatuses);

    // Log for debugging (optional - can be removed in production)
    // console.log(`[Analytics] Queued event: ${eventName} (Queue size: ${eventQueueRef.current.length})`);
  }, [queueEvent]);

  /**
   * Log event with platform-specific names
   * @param {string} eventKey - Key from EVENT_MAPPINGS
   * @param {Object} params - Event parameters
   */
  const logEventWithPlatformMapping = useCallback(async (eventKey, params = {}) => {
    const eventMapping = EVENT_MAPPINGS[eventKey];
    console.log("eventMapping=>>logEventWithPlatformMapping>>>>>>>>>>>>>>>>>", eventMapping);
    if (!eventMapping) {
      // console.warn(`[Analytics] Event mapping not found for: ${eventKey}`);
      return;
    }
    let completeRegistration = await getValueFromAsyncStorage('completeRegistration');
    if (completeRegistration) {
      completeRegistration = JSON.parse(completeRegistration);
    console.log("CompleteRegistrationCompleteRegistrationCompleteRegistrationCompleteRegistrationCompleteRegistration======>", completeRegistration);

      // Throttle CompleteRegistration event
      const eventKey = `CompleteRegistration_${JSON.stringify(completeRegistration)}`;
      const now = Date.now();
      const lastEventTime = eventThrottleMap.get(eventKey) || 0;
      
      if (now - lastEventTime >= EVENT_THROTTLE_MS) {
        const metaSafeParams = sanitizeForClientSDK(completeRegistration);
        console.log("metaSafeParams======>", metaSafeParams);
        logFacebookEvent('CompleteRegistration', metaSafeParams);
        eventThrottleMap.set(eventKey, now);
        await removeValueFromAsyncStorage('completeRegistration');
      }
    } 

    let consultationSessionEnd = await getValueFromAsyncStorage('consultation_session_end');
    if (consultationSessionEnd) {
      consultationSessionEnd = JSON.parse(consultationSessionEnd);
      
      let params = {
       
        currency: "INR",
        source: 'app',
        platform: Platform.OS,
        registration_method: "phone_otp",
        timestamp: new Date().toISOString(),
      }
      if (consultationSessionEnd?.user_id) {
        params.user_id = consultationSessionEnd?.user_id;
      }
      if (consultationSessionEnd?.mode) {
        params.mode = consultationSessionEnd?.mode;
      }
      if (consultationSessionEnd?.session_id) {
        params.order_id = consultationSessionEnd?.session_id;
      }
      
      let eventName = 'free_consultation';
      if (consultationSessionEnd?.isFreeConsultation) {
        params.trial_period = '5_minutes';
        params.value = 0;
        params.fb_currency = "INR";
        eventName = 'free_consultation';
      } else {
        eventName = 'paid_consultation';
        if (consultationSessionEnd?.amount) {
          params.amount = consultationSessionEnd?.amount;
        }
        if (consultationSessionEnd?.currency) {
          params.currency = consultationSessionEnd?.currency;
        }
      
      }
      // Throttle consultation session end events
      const eventKey = `${eventName}_${consultationSessionEnd?.session_id || 'unknown'}`;
      const now = Date.now();
      const lastEventTime = eventThrottleMap.get(eventKey) || 0;
      
      if (now - lastEventTime >= EVENT_THROTTLE_MS) {
        const metaSafeParams = sanitizeForClientSDK(params);  
        console.log("metaSafeParams======>", metaSafeParams);
        logFacebookEvent(eventName, metaSafeParams);
        eventThrottleMap.set(eventKey, now);
        console.log("Consultation Session End======>", consultationSessionEnd);
        await removeValueFromAsyncStorage('consultation_session_end');
      }
    }
   
    
    // AppEventsLogger.logEvent('StartTrial', {
    //   user_id: "VM251116052", // Unique user reference (no direct PII)
    //   registration_method: "phone_otp", // Recommended
    
    //   // Recommended Meta Standard Params
    //   value: 0,
    //   fb_currency: "INR",
    
    //   // Trial Metadata
    //   trial_period: "5_minutes", // "3_days" / "1_month" etc.
    
    //   // Custom Metadata Allowed (No PII)
    //   source: "app",
    //   platform: "android",
    //   timestamp: new Date().toISOString(),
    // });
    
  
    // AppEventsLogger.logEvent('PaidConsultation', {
    //   user_id: "8700328993",
    //   user_userId: "VM251116051",
    //   name: "user",
    //   phone: "8700328993",
      
    //   consultation_id: "CONS12345",
    //   consultant_id: "ASTRO987",
    //   consultation_type: "chat", // chat | call | live
    //   amount: 499,
    //   currency: "INR",
      
    //   source: "direct",
    //   platform: "android",
    //   timestamp: new Date().toISOString(),
    // });
    

    const mergedParams = mergeTrackingParams(params);
    const platformStatuses = {
      clevertap: { success: false, error: null },
      firebase: { success: false, error: null },
      meta: { success: false, error: null },
      backend: { success: false, error: null }
    };

    // Firebase Analytics
    try {
      if (eventMapping.firebase === 'checkout_initiate') {
        await analytics().logBeginCheckout({
          currency: "INR",
          value: Number(mergedParams?.amount),
          items: [
            {
              item_id: 'recharge',
              item_name: 'Recharge',
              price: Number(mergedParams?.amount),
              quantity: 1,
            },
          ],
        });
      } else {
        await analytics().logEvent(eventMapping.firebase, mergedParams);
      }
      platformStatuses.firebase.success = true;
      // console.log(`[Analytics] Firebase: Event logged successfully: ${eventMapping.firebase}`);
    } catch (error) {
      platformStatuses.firebase.error = error.message;
      // console.error(`[Analytics] Firebase: Failed to log event ${eventMapping.firebase}:`, error.message);
    }

    // Meta Ads (Facebook) - with throttling and purchase blocking
    // Only block InitiateCheckout, AddToCart, Checkout, Checkout Failure, and Purchase events after first purchase
    // All other events should continue to work
    try {
      // List of events that should be blocked after first purchase
      const blockedEventsAfterPurchase = ['InitiateCheckout', 'AddToCart', 'Checkout', 'Checkout Failure', 'Purchase', 'In-App Purchase'];
      const isPurchaseCompleted = fbPurchaseCompletedRef.current;
      const shouldBlockEvent = isPurchaseCompleted && blockedEventsAfterPurchase.includes(eventMapping.meta);
      
      console.log(`[Facebook] 🔍 Event check - Event: ${eventMapping.meta}, PurchaseCompleted: ${isPurchaseCompleted}, ShouldBlock: ${shouldBlockEvent}`);
      
      if (shouldBlockEvent) {
        // Block InitiateCheckout, AddToCart, Checkout, and Purchase after first purchase
        console.log(`[Facebook] 🚫 Event '${eventMapping.meta}' BLOCKED - first purchase already completed`);
        platformStatuses.meta.success = true;
      } else {
        // Allow all other events or allow these events if purchase not completed yet
        // Ensure external_id is always included for Facebook events
        const externalId = mergedParams.external_id || user?.userId || user?.details?.phone || null;
        const paramsWithExternalId = {
          ...mergedParams,
          ...(externalId && { external_id: externalId })
        };
        
        // Throttle events to prevent API spam
        const metaEventKey = `${eventMapping.meta}_${JSON.stringify(paramsWithExternalId)}`;
        const now = Date.now();
        const lastEventTime = eventThrottleMap.get(metaEventKey) || 0;
        
        if (now - lastEventTime >= EVENT_THROTTLE_MS) {
          const metaSafeParams = sanitizeForClientSDK(paramsWithExternalId);
          console.log(`[Facebook] ✅ Logging event: ${eventMapping.meta} with external_id: ${metaSafeParams.external_id || 'NOT FOUND'}`);
          logFacebookEvent(eventMapping.meta, metaSafeParams);
          eventThrottleMap.set(metaEventKey, now);
          platformStatuses.meta.success = true;
          // console.log(`[Analytics] Meta: Event logged successfully: ${eventMapping.meta}`);
        } else {
          // Event throttled - skip logging
          platformStatuses.meta.success = true; // Mark as success to avoid retries
          // console.log(`[Analytics] Meta: Event throttled: ${eventMapping.meta}`);
        }
      }
    } catch (error) {
      platformStatuses.meta.error = error.message;
      // console.error(`[Analytics] Meta: Failed to log event ${eventMapping.meta}:`, error.message);
    }

    // Log to backend API with platform statuses
    try {
      platformStatuses.backend.success = true;
      await logEventToBackend(eventMapping.backend, mergedParams, platformStatuses);
    } catch (error) {
      platformStatuses.backend.error = error.message;
      // console.error(`[Analytics] Backend: Failed to log event ${eventMapping.backend}:`, error.message);
    }

    // Summary log
    const successCount = Object.values(platformStatuses).filter(p => p.success).length;
    const totalPlatforms = Object.keys(platformStatuses).length;
    // console.log(`[Analytics] Event ${eventKey}: ${successCount}/${totalPlatforms} platforms succeeded`, platformStatuses);
  }, [mergeTrackingParams, logEventToBackend, user]);

  /**
   * Specific event functions - Call these at specific times in your app
   */

  // App Install - Call when app is first installed
  const logAppInstall = useCallback(async (params = {}) => {
    await logEventWithPlatformMapping('app_install', params);
  }, [logEventWithPlatformMapping]);

  // App Launch - Call when app is launched/opened
  const logAppLaunch = useCallback(async (params = {}) => {
    // AppEventsLogger.logEvent('fb_mobile_activate_app', {
    //   fb_mobile_launch_source: 'install',
    //   first_install: true,
    //   install_timestamp: new Date().toISOString()
    // });
    await logEventWithPlatformMapping('app_launch', params);
  }, [logEventWithPlatformMapping]);

  // App Uninstall - Call when app is uninstalled (if detectable)
  const logAppUninstall = useCallback(async (params = {}) => {
    await logEventWithPlatformMapping('app_uninstall', params);
  }, [logEventWithPlatformMapping]);

  // Signup - Call when user signs up
  const logSignup = async (params = {}) => {
    await logEventWithPlatformMapping('signup', params);
    let response = await logRegistrationEvent(params);
    if (response?.success) {
      return response;
    } else {
      // console.warn(`[Analytics] Backend: Signup logging returned non-success`, response);
      return null;
    }
  }

  const logSessionEnded = async (sessionIdDetails) => {
    try {
    if (!sessionIdDetails?.session_id) {
      // console.warn(`[Analytics] Session ID is required`);
      return;
    }
    let eventType = 'free_consultation';
    if (sessionIdDetails?.isFreeConsultation) {
      eventType = 'free_consultation';
      console.log("eventType=>>logFreeConsultation>>>>>>>>>>>>>>>>>", {
        registration_method: "phone_otp", // Recommended
        value: 0,
        fb_currency: "INR",
        // Trial Metadata
        trial_period: "5_minutes", // "3_days" / "1_month" etc.
        source: "app",
        platform: Platform.OS,
        timestamp: new Date().toISOString(),

    });
      try {
      await logFreeConsultation({
          registration_method: "phone_otp", // Recommended
          value: 0,
          fb_currency: "INR",
          // Trial Metadata
          trial_period: "5_minutes", // "3_days" / "1_month" etc.
          source: "app",
          platform: Platform.OS,
          timestamp: new Date().toISOString(),

      });
    } catch (error) {
      console.error("error=>>logFreeConsultation>>>>>>>>>>>>>>>>>", error);
    }
      } else {
      eventType = 'paid_consultation';
      await logPaidConsultation({
        currency: "INR",
        source: "direct",
        platform: Platform.OS,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.log("error=>>logSessionEnded>>>>>>>>>>>>>>>>>", error);
  }
  }
  // Free Consultation - Call when user starts a free consultation
  const logFreeConsultation = useCallback(async (params = {}) => {
    console.log("params=>>logFreeConsultation>>>>>>>>>>>>>>>>>", params);
    await logEventWithPlatformMapping('free_consultation', params);
  }, [logEventWithPlatformMapping]);

  // Purchase - Call when user makes a purchase/wallet recharge
  const logPurchaseEvent = useCallback(async (purchaseAmount, currency = 'INR', params = {}) => {
   
    const mergedParams = mergeTrackingParams({
      value: purchaseAmount,
      currency: currency,
      ...params
    });
    const eventMapping = EVENT_MAPPINGS.purchase;
    const platformStatuses = {
      clevertap: { success: false, error: null },
      firebase: { success: false, error: null },
      meta: { success: false, error: null },
      backend: { success: false, error: null }
    };

    // Firebase Analytics
    try {
      // await analytics().logPurchase(eventMapping.firebase, {
      //   value: purchaseAmount,
      //   currency: currency,
      //   ...mergedParams
      // });
      console.log("mergedParams=>>logPurchaseEvent>>>>>>>>>>>>>>>>>", mergedParams);
      await analytics().logPurchase({
        value: purchaseAmount,
        currency: 'INR',
        transaction_id: mergedParams?.orderId,
        items: [
          {
            item_id: 'recharge',
            item_name: 'Recharge',
          },
        ],
      });
      platformStatuses.firebase.success = true;
      // console.log(`[Analytics] Firebase: Purchase logged successfully: ${purchaseAmount} ${currency}`);
    } catch (error) {
      platformStatuses.firebase.error = error.message;
      console.log("error=>>logPurchaseEvent>>>>>>>>>>>>>>>>>", error);
      // console.error(`[Analytics] Firebase: Failed to log purchase:`, error.message);
    }

    // Meta Ads (Facebook) - Purchase events (only for first successful purchase)
    try {
      console.log("mergedParams=>>logPurchaseEvent>>>>>>>>>>>>>>>>>", mergedParams);
      if (!fbPurchaseCompletedRef.current) {
        // Ensure external_id is included in purchase event
        // Get external_id from user state if not in mergedParams
        const externalId = mergedParams.external_id || user?.userId || user?.details?.phone;
        console.log('[Facebook] 🔍 External ID check - mergedParams.external_id:', mergedParams.external_id);
        console.log('[Facebook] 🔍 External ID check - user?.userId:', user?.userId);
        console.log('[Facebook] 🔍 External ID check - user?.details?.phone:', user?.details?.phone);
        console.log('[Facebook] 🔍 Final externalId:', externalId);
        
        const purchaseParams = {
          ...mergedParams,
          // ALWAYS include external_id - don't make it conditional
          external_id: externalId || mergedParams.external_id || user?.userId || user?.details?.phone || null,
        };
        
        console.log('[Facebook] 🔍 Purchase params before sanitize:', JSON.stringify(purchaseParams));
        const metaSafeParams = sanitizeForClientSDK(purchaseParams);
        console.log('[Facebook] 🔍 Purchase params after sanitize:', JSON.stringify(metaSafeParams));
        console.log("metaSafeParams with external_id=>>logPurchaseEvent>>>>>>>>>>>>>>>>>", metaSafeParams);
        console.log("external_id value in purchase:", metaSafeParams.external_id || 'NOT FOUND');
        
        AppEventsLogger.logPurchase(purchaseAmount, currency, metaSafeParams);
        platformStatuses.meta.success = true;
        
        // Mark purchase as completed IMMEDIATELY after logging to prevent subsequent events
        console.log('[Facebook] 🔄 Calling markFbPurchaseCompleted...');
        await markFbPurchaseCompleted();
        console.log('[Facebook] ✅ markFbPurchaseCompleted returned');
        // console.log(`[Analytics] Meta: Purchase logged successfully: ${purchaseAmount} ${currency}`);
      } else {
        // Purchase already completed - skip Facebook event
        console.log("[Facebook] Purchase event skipped - first purchase already completed");
        platformStatuses.meta.success = true;
      }
    } catch (error) {
      platformStatuses.meta.error = error.message;
      console.log("error=>>logPurchaseEvent>>>>>>>>>>>>>>>>>", error);
      // console.error(`[Analytics] Meta: Failed to log purchase:`, error.message);
    }

    // Log to backend API
    try {
      platformStatuses.backend.success = true;
      await logEventToBackend(eventMapping.backend, {
        purchase_amount: purchaseAmount,
        currency: currency,
        ...mergedParams
      }, platformStatuses);
    } catch (error) {
      platformStatuses.backend.error = error.message;
      //  console.error(`[Analytics] Backend: Failed to log purchase:`, error.message);
    }

    const successCount = Object.values(platformStatuses).filter(p => p.success).length;
    const totalPlatforms = Object.keys(platformStatuses).length;
    // console.log(`[Analytics] Purchase ${purchaseAmount} ${currency}: ${successCount}/${totalPlatforms} platforms succeeded`, platformStatuses);

    // Note: markFbPurchaseCompleted() is already called immediately after logging purchase event above
    // to prevent any subsequent Facebook events from firing
  }, [mergeTrackingParams, logEventToBackend, markFbPurchaseCompleted]);

  // Checkout Initiate - Call when user initiates checkout
  const logCheckoutInitiate = useCallback(async (params = {}) => {
    await logEventWithPlatformMapping('checkout_initiate', params);
  }, [logEventWithPlatformMapping]);

  // Paid Consultation - Call when user purchases a paid consultation
  const logPaidConsultation = useCallback(async (purchaseAmount, currency = 'INR', params = {}) => {
    const mergedParams = mergeTrackingParams({
      value: purchaseAmount,
      currency: currency,
      ...params
    });
    const eventMapping = EVENT_MAPPINGS.paid_consultation;
    const platformStatuses = {
      clevertap: { success: false, error: null },
      firebase: { success: false, error: null },
      meta: { success: false, error: null },
      backend: { success: false, error: null }
    };

    // Firebase Analytics
    try {
      await analytics().logEvent(eventMapping.firebase, {
        value: purchaseAmount,
        currency: currency,
        ...mergedParams
      });
      platformStatuses.firebase.success = true;
      // console.log(`[Analytics] Firebase: Paid Consultation logged successfully: ${purchaseAmount} ${currency}`);
    } catch (error) {
      platformStatuses.firebase.error = error.message;
      // console.error(`[Analytics] Firebase: Failed to log paid consultation:`, error.message);
    }

    // Meta Ads (Facebook) - Purchase events (only for first successful purchase)
    try {
      if (!fbPurchaseCompletedRef.current) {
        // Ensure external_id is included in purchase event
        // Get external_id from user state if not in mergedParams
        const externalId = mergedParams.external_id || user?.userId || user?.details?.phone;
        const purchaseParams = {
          ...mergedParams,
          // Always include external_id if available
          ...(externalId && { external_id: externalId }),
        };
        const metaSafeParams = sanitizeForClientSDK(purchaseParams);
        console.log("metaSafeParams with external_id=>>logPaidConsultation>>>>>>>>>>>>>>>>>", metaSafeParams);
        console.log("external_id value in paid consultation:", externalId);
        AppEventsLogger.logPurchase(purchaseAmount, currency, metaSafeParams);
        platformStatuses.meta.success = true;
        // Mark purchase as completed IMMEDIATELY after logging to prevent subsequent events
        await markFbPurchaseCompleted();
        // console.log(`[Analytics] Meta: Paid Consultation logged successfully: ${purchaseAmount} ${currency}`);
      } else {
        // Purchase already completed - skip Facebook event
        console.log("[Facebook] Paid Consultation event skipped - first purchase already completed");
        platformStatuses.meta.success = true;
      }
    } catch (error) {
      platformStatuses.meta.error = error.message;
      // console.error(`[Analytics] Meta: Failed to log paid consultation:`, error.message);
    }

    // Log to backend API
    try {
      platformStatuses.backend.success = true;
      await logEventToBackend(eventMapping.backend, {
        purchase_amount: purchaseAmount,
        currency: currency,
        ...mergedParams
      }, platformStatuses);
    } catch (error) {
      platformStatuses.backend.error = error.message;
      //  console.error(`[Analytics] Backend: Failed to log paid consultation:`, error.message);
    }

    const successCount = Object.values(platformStatuses).filter(p => p.success).length;
    const totalPlatforms = Object.keys(platformStatuses).length;
    // console.log(`[Analytics] Paid Consultation ${purchaseAmount} ${currency}: ${successCount}/${totalPlatforms} platforms succeeded`, platformStatuses);

    // Note: markFbPurchaseCompleted() is already called immediately after logging purchase event above
    // to prevent any subsequent Facebook events from firing
  }, [mergeTrackingParams, logEventToBackend, markFbPurchaseCompleted]);

  // FTP (First time Purchaser) - Call when user makes their first purchase
  const logFTP = useCallback(async (params = {}) => {
    await logEventWithPlatformMapping('ftp', params);
  }, [logEventWithPlatformMapping]);

  /**
   * Update tracking parameters (call this when URL parameters change)
   * @param {Object} newParams - New tracking parameters
   */
  const updateTrackingParams = useCallback((newParams) => {
    trackingParamsRef.current = newParams;
  }, []);

  return {
    // Generic functions
    logEvent,
    logScreenView,
    logPurchase,
    setUserProperties,
    identifyUser,
    updateTrackingParams,
    getTrackingParams: () => trackingParamsRef.current,
    getDeviceInfo,
    initializeAllSDKs,
    // Platform-specific event functions
    logEventWithPlatformMapping,
    // Specific event functions - Call these at specific times
    logAppInstall,
    logAppLaunch,
    logAppUninstall,
    logSignup,
    logFreeConsultation,
    logPurchaseEvent,
    logCheckoutInitiate,
    logPaidConsultation,
    logFTP,
    logSessionEnded,
    // Batching functions
    flushQueue // Expose flush function for manual flushing if needed
  };
};

export default useUnifiedAnalytics; 