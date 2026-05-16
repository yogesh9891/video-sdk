import { useCallback, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';
import { Platform, Dimensions, AppState } from 'react-native';
import { getStoredTrackingParams } from '../utils/urlTracking';
import axiosInstance from '../utils/axios';
import { STORAGE_KEYS } from '../utils/constant';

const EVENT_MAPPINGS = {
  app_install: {
    firebase: 'App Install (Custom)',
    meta: 'App Install',
    clevertap: 'App Install',
    backend: 'app_install'
  },
  app_launch: {
    firebase: 'app_launch',
    meta: 'app_launched',
    clevertap: 'App Launched',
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
    meta: '_signUp_success',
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
    firebase: 'Free Consultation (Custom)',
    meta: 'Start Trial',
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
    firebase: 'Checkout Initiate',
    meta: 'Checkout Initiate',
    clevertap: 'Checkout Initiate',
    backend: 'checkout_initiate'
  },
  paid_consultation: {
    firebase: 'Paid Consultation (Custom)',
    meta: 'Paid Consultation (Custom)',
    clevertap: 'Purchase Revenue',
    backend: 'paid_consultation'
  },
  ftp: {
    firebase: 'FTP (First time Purchaser)',
    meta: 'FTP (First time Purchaser)',
    clevertap: 'FTP (First time Purchaser)',
    backend: 'ftp'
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
        console.error('[Analytics] Error enhancing device info:', error);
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
            console.log('[Analytics] App going to background, flushing queue');
            flushQueue().finally(() => {
              isFlushing = false;
            });
            stopBatchTimer();
          }
        } else if (nextAppState === 'active' && currentAppState !== 'active') {
          // App coming to foreground - restart timer after delay
          console.log('[Analytics] App coming to foreground');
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
    // SDKs are no longer initialized on frontend
    // All analytics are now handled by the backend
    console.log('[Analytics] SDK initialization skipped - using backend-only analytics');
  }, []);
  /**
   * Merge tracking parameters with event parameters
   */
  const mergeTrackingParams = useCallback((params = {}) => {
    const tracking = trackingParamsRef.current || {};
    
    return {
      ...params,
      // Include source if available
      ...(tracking.source && { source: tracking.source }),
      // Include UTM parameters if available
      ...(tracking.utm_source && { utm_source: tracking.utm_source }),
      ...(tracking.utm_medium && { utm_medium: tracking.utm_medium }),
      ...(tracking.utm_campaign && { utm_campaign: tracking.utm_campaign }),
      ...(tracking.utm_term && { utm_term: tracking.utm_term }),
      ...(tracking.utm_content && { utm_content: tracking.utm_content }),
    };
  }, []);

  /**
   * Log event to backend (backend will forward to all analytics platforms)
   * @param {string} eventName - Name of the event
   * @param {Object} params - Event parameters
   */
  const logEvent = useCallback(async (eventName, params = {}) => {
    const mergedParams = mergeTrackingParams(params);
    
    // Only send to backend - backend will forward to CleverTap, Firebase, and Meta
    try {
      await logEventToBackend(eventName, mergedParams, {});
      console.log(`[Analytics] Event ${eventName} queued for backend processing`);
    } catch (error) {
      console.error(`[Analytics] Backend: Failed to queue event ${eventName}:`, error.message);
    }
  }, [mergeTrackingParams]);

  /**
   * Log screen view to backend (backend will forward to all analytics platforms)
   * @param {string} screenName - Name of the screen
   * @param {Object} params - Additional parameters
   */
  const logScreenView = useCallback(async (screenName, params = {}) => {
    const mergedParams = mergeTrackingParams({
      screen_name: screenName,
      screen_class: screenName,
      ...params
    });

    // Only send to backend - backend will forward to CleverTap, Firebase, and Meta
    try {
      await logEventToBackend('screen_view', {
        screen_name: screenName,
        ...mergedParams
      }, {});
      console.log(`[Analytics] Screen view ${screenName} queued for backend processing`);
    } catch (error) {
      console.error(`[Analytics] Backend: Failed to queue screen view ${screenName}:`, error.message);
    }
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

    // CleverTap
    try {
      CleverTap.recordChargedEvent(purchaseAmount, currency, mergedParams);
      platformStatuses.clevertap.success = true;
      console.log(`[Analytics] CleverTap: Purchase logged successfully: ${purchaseAmount} ${currency}`);
    } catch (error) {
      platformStatuses.clevertap.error = error.message;
      console.error(`[Analytics] CleverTap: Failed to log purchase:`, error.message);
    }

    // Firebase Analytics
    try {
      await analytics().logEvent('purchase', {
        value: purchaseAmount,
        currency: currency,
        ...mergedParams
      });
      platformStatuses.firebase.success = true;
      console.log(`[Analytics] Firebase: Purchase logged successfully: ${purchaseAmount} ${currency}`);
    } catch (error) {
      platformStatuses.firebase.error = error.message;
      console.error(`[Analytics] Firebase: Failed to log purchase:`, error.message);
    }

    // Meta Ads (Facebook)
    try {
      AppEventsLogger.logPurchase(purchaseAmount, currency, mergedParams);
      platformStatuses.meta.success = true;
      console.log(`[Analytics] Meta: Purchase logged successfully: ${purchaseAmount} ${currency}`);
    } catch (error) {
      platformStatuses.meta.error = error.message;
      console.error(`[Analytics] Meta: Failed to log purchase:`, error.message);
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
      console.error(`[Analytics] Backend: Failed to log purchase:`, error.message);
    }

    // Summary log
    const successCount = Object.values(platformStatuses).filter(p => p.success).length;
    const totalPlatforms = Object.keys(platformStatuses).length;
    console.log(`[Analytics] Purchase ${purchaseAmount} ${currency}: ${successCount}/${totalPlatforms} platforms succeeded`, platformStatuses);
  }, [mergeTrackingParams]);

  /**
   * Set user properties - send to backend (backend will forward to all platforms)
   * @param {Object} userProperties - User properties object
   */
  const setUserProperties = useCallback(async (userProperties) => {
    const mergedParams = mergeTrackingParams(userProperties);

    // Only send to backend - backend will forward to CleverTap, Firebase, and Meta
    try {
      await logEventToBackend('user_properties_updated', mergedParams, {});
      console.log(`[Analytics] User properties queued for backend processing`);
    } catch (error) {
      console.error(`[Analytics] Backend: Failed to queue user properties:`, error.message);
    }
  }, [mergeTrackingParams]);

  /**
   * Identify user - send to backend (backend will forward to all platforms)
   * @param {string} userId - User ID
   * @param {Object} userProperties - User properties
   */
  const identifyUser = useCallback(async (userId, userProperties = {}) => {
    const mergedParams = mergeTrackingParams(userProperties);

    // Only send to backend - backend will forward to CleverTap, Firebase, and Meta
    try {
      await logEventToBackend('user_identified', {
        user_id: userId,
        ...mergedParams
      }, {});
      console.log(`[Analytics] User identified: ${userId} queued for backend processing`);
    } catch (error) {
      console.error(`[Analytics] Backend: Failed to queue user identification:`, error.message);
    }
  }, [mergeTrackingParams]);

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
      console.warn('[Analytics] Error getting user ID:', error);
      return null;
    }
  }, [user]);

  /**
   * Get device information (cached or load if not available)
   */
  const getDeviceInfo = useCallback(() => {
    // If device info is not loaded, load it synchronously
    if (!deviceInfoRef.current) {
      console.warn('[Analytics] Device info not loaded, loading now...');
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
      console.error('[Analytics] Error saving queue to storage:', error);
    }
  }, []);

  const logRegistrationEvent = async (params) => {
   
    const response = await axiosInstance.post('/analytics/log-registration', params);
    return response;
  }
  /**
   * 
   * Process and send batch of events to backend
   */
  const processBatch = useCallback(async () => {
    // Prevent concurrent processing
    if (isProcessingRef.current) {
      console.log('[Analytics] Batch already processing, skipping...');
      return;
    }

    if (eventQueueRef.current.length === 0) {
      return;
    }

    // Debounce: Prevent rapid batch processing (minimum 5 seconds between batches)
    const now = Date.now();
    const timeSinceLastBatch = now - lastBatchTimeRef.current;
    if (timeSinceLastBatch < MIN_BATCH_INTERVAL && lastBatchTimeRef.current > 0) {
      console.log(`[Analytics] Batch debounced (${timeSinceLastBatch}ms since last batch, min ${MIN_BATCH_INTERVAL}ms). Queue size: ${eventQueueRef.current.length}`);
      // Schedule processing after debounce period to allow more events to accumulate
      const waitTime = MIN_BATCH_INTERVAL - timeSinceLastBatch;
      setTimeout(() => {
        if (eventQueueRef.current.length > 0 && !isProcessingRef.current) {
          console.log(`[Analytics] Processing delayed batch after debounce. Queue size: ${eventQueueRef.current.length}`);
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
          device_info: deviceInfo
        })),
        batch_size: batch.length,
        batch_timestamp: new Date().toISOString() // This is just metadata about when batch was sent
      };

      // Log timestamps to verify they're different
      const timestamps = batch.map(e => e.timestamp);
      console.log(`[Analytics] Sending batch of ${batch.length} events to backend`);
      console.log(`[Analytics] Event timestamps:`, timestamps);

      // Send batch to backend
      const response = await axiosInstance.post('/analytics/log-events-batch', batchPayload);

      if (response?.success) {
        console.log(`[Analytics] Backend: Batch of ${batch.length} events logged successfully`);
      } else {
        console.warn(`[Analytics] Backend: Batch logging returned non-success`, response);
        // Re-queue events if batch failed
        eventQueueRef.current = [...batch, ...eventQueueRef.current];
        await saveQueueToStorage(eventQueueRef.current);
      }
    } catch (error) {
      console.warn(`[Analytics] Backend batch logging failed:`, error.message);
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
          console.log(`[Analytics] Loaded ${parsedQueue.length} queued events from storage`);
          // Don't process immediately - let the timer handle it or wait for new events
          // This prevents multiple batch calls on app launch
        }
      }
    } catch (error) {
      console.error('[Analytics] Error loading queued events:', error);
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
        console.log(`[Analytics] Batch size reached (${BATCH_SIZE}), processing batch immediately`);
        // Use setTimeout to allow debounce check in processBatch
        pendingBatchTimeoutRef.current = setTimeout(() => {
          pendingBatchTimeoutRef.current = null;
          processBatch();
        }, 100);
      } else {
        // Wait for debounce period before sending
        const waitTime = MIN_BATCH_INTERVAL - timeSinceLastBatch;
        console.log(`[Analytics] Batch size reached but debouncing for ${waitTime}ms. Current queue: ${eventQueueRef.current.length}`);
        pendingBatchTimeoutRef.current = setTimeout(() => {
          pendingBatchTimeoutRef.current = null;
          if (eventQueueRef.current.length > 0 && !isProcessingRef.current) {
            console.log(`[Analytics] Processing debounced batch. Queue size: ${eventQueueRef.current.length}`);
            processBatch();
          }
        }, waitTime);
      }
    }
  }, [processBatch, saveQueueToStorage]);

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
        console.log(`[Analytics] Batch interval reached, processing ${eventQueueRef.current.length} events`);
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
      console.log('[Analytics] Already processing, skipping flush...');
      return;
    }

    if (eventQueueRef.current.length > 0) {
      console.log(`[Analytics] Flushing queue with ${eventQueueRef.current.length} events`);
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
    console.log(`[Analytics] Queued event: ${eventName} (Queue size: ${eventQueueRef.current.length})`);
  }, [queueEvent]);

  /**
   * Log event with platform-specific names - send to backend (backend will forward to all platforms)
   * @param {string} eventKey - Key from EVENT_MAPPINGS
   * @param {Object} params - Event parameters
   */
  const logEventWithPlatformMapping = useCallback(async (eventKey, params = {}) => {
    const eventMapping = EVENT_MAPPINGS[eventKey];
    if (!eventMapping) {
      console.warn(`[Analytics] Event mapping not found for: ${eventKey}`);
      return;
    }
    const mergedParams = mergeTrackingParams(params);

    // Send event mapping info to backend so it can use platform-specific names
    // Backend will forward to CleverTap, Firebase, and Meta with correct event names
    try {
      await logEventToBackend(eventMapping.backend, {
        ...mergedParams,
        _event_mapping: {
          clevertap: eventMapping.clevertap,
          firebase: eventMapping.firebase,
          meta: eventMapping.meta
        }
      }, {});
      console.log(`[Analytics] Event ${eventKey} queued for backend processing`);
    } catch (error) {
      console.error(`[Analytics] Backend: Failed to queue event ${eventKey}:`, error.message);
    }
  }, [mergeTrackingParams, logEventToBackend]);

  /**
   * Specific event functions - Call these at specific times in your app
   */
  
  // App Install - Call when app is first installed
  const logAppInstall = useCallback(async (params = {}) => {
    await logEventWithPlatformMapping('app_install', params);
  }, [logEventWithPlatformMapping]);

  // App Launch - Call when app is launched/opened
  const logAppLaunch = useCallback(async (params = {}) => {
    await logEventWithPlatformMapping('logged_in', params);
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
    console.warn(`[Analytics] Backend: Signup logging returned non-success`, response);
    return null;
  }
  }

  // Free Consultation - Call when user starts a free consultation
  const logFreeConsultation = useCallback(async (params = {}) => {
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

    // Only send to backend - backend will forward to CleverTap, Firebase, and Meta
    try {
      await logEventToBackend(eventMapping.backend, {
        purchase_amount: purchaseAmount,
        currency: currency,
        ...mergedParams,
        _event_mapping: {
          clevertap: eventMapping.clevertap,
          firebase: eventMapping.firebase,
          meta: eventMapping.meta
        }
      }, {});
      console.log(`[Analytics] Purchase ${purchaseAmount} ${currency} queued for backend processing`);
    } catch (error) {
      console.error(`[Analytics] Backend: Failed to queue purchase:`, error.message);
    }
  }, [mergeTrackingParams, logEventToBackend]);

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

    // Only send to backend - backend will forward to CleverTap, Firebase, and Meta
    try {
      await logEventToBackend(eventMapping.backend, {
        purchase_amount: purchaseAmount,
        currency: currency,
        ...mergedParams,
        _event_mapping: {
          clevertap: eventMapping.clevertap,
          firebase: eventMapping.firebase,
          meta: eventMapping.meta
        }
      }, {});
      console.log(`[Analytics] Paid Consultation ${purchaseAmount} ${currency} queued for backend processing`);
    } catch (error) {
      console.error(`[Analytics] Backend: Failed to queue paid consultation:`, error.message);
    }
  }, [mergeTrackingParams, logEventToBackend]);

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
    // Batching functions
    flushQueue // Expose flush function for manual flushing if needed
  };
};

export default useUnifiedAnalytics;

