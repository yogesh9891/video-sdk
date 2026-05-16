/**
 * AppStateMonitor Service
 * 
 * Centralized service for monitoring app state changes and call screen visibility.
 * Provides subscription-based API for components to react to state changes.
 */

import { AppState, NativeEventEmitter, NativeModules } from 'react-native';
import { APP_STATE, CALL_STATE_EVENTS } from '../utils/callStateConstants';

class AppStateMonitor {
  constructor() {
    this.currentAppState = AppState.currentState;
    this.callScreenActive = false;
    this.subscribers = new Set();
    this.appStateSubscription = null;
    
    this.init();
  }

  /**
   * Initialize the monitor
   */
  init() {
    // Subscribe to app state changes
    this.appStateSubscription = AppState.addEventListener('change', (nextAppState) => {
      const previousState = this.currentAppState;
      this.currentAppState = nextAppState;
      
      this.notifySubscribers(CALL_STATE_EVENTS.APP_STATE_CHANGED, {
        previousState,
        currentState: nextAppState,
        isActive: nextAppState === APP_STATE.ACTIVE,
        isBackground: nextAppState === APP_STATE.BACKGROUND,
        isInactive: nextAppState === APP_STATE.INACTIVE,
      });
    });
  }

  /**
   * Get current app state
   * @returns {string} Current app state
   */
  getCurrentState() {
    return this.currentAppState;
  }

  /**
   * Check if app is in foreground
   * @returns {boolean}
   */
  isActive() {
    return this.currentAppState === APP_STATE.ACTIVE;
  }

  /**
   * Check if app is in background
   * @returns {boolean}
   */
  isBackground() {
    return this.currentAppState === APP_STATE.BACKGROUND;
  }

  /**
   * Check if app is inactive
   * @returns {boolean}
   */
  isInactive() {
    return this.currentAppState === APP_STATE.INACTIVE;
  }

  /**
   * Get call screen active state
   * @returns {boolean}
   */
  isCallScreenActive() {
    return this.callScreenActive;
  }

  /**
   * Set call screen active state
   * @param {boolean} active - Whether call screen is active
   */
  setCallScreenActive(active) {
    if (this.callScreenActive !== active) {
      this.callScreenActive = active;
      
      this.notifySubscribers(CALL_STATE_EVENTS.CALL_SCREEN_VISIBILITY_CHANGED, {
        active,
        appState: this.currentAppState,
        isActiveAndVisible: this.isActive() && active,
      });
    }
  }

  /**
   * Subscribe to state changes
   * @param {Function} callback - Callback function to be called on state changes
   * @returns {Function} Unsubscribe function
   */
  subscribe(callback) {
    if (typeof callback !== 'function') {
      console.warn('AppStateMonitor: subscribe requires a function');
      return () => {};
    }

    this.subscribers.add(callback);

    // Return unsubscribe function
    return () => {
      this.subscribers.delete(callback);
    };
  }

  /**
   * Unsubscribe from state changes
   * @param {Function} callback - Callback function to remove
   */
  unsubscribe(callback) {
    this.subscribers.delete(callback);
  }

  /**
   * Notify all subscribers of an event
   * @param {string} eventName - Name of the event
   * @param {Object} data - Event data
   */
  notifySubscribers(eventName, data) {
    this.subscribers.forEach(callback => {
      try {
        callback(eventName, data);
      } catch (error) {
        console.error('AppStateMonitor: Error in subscriber callback:', error);
      }
    });
  }

  /**
   * Get comprehensive state information
   * @returns {Object} Current state information
   */
  getStateInfo() {
    return {
      appState: this.currentAppState,
      isActive: this.isActive(),
      isBackground: this.isBackground(),
      isInactive: this.isInactive(),
      callScreenActive: this.callScreenActive,
      isActiveAndVisible: this.isActive() && this.callScreenActive,
    };
  }

  /**
   * Cleanup and destroy the monitor
   */
  destroy() {
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }
    
    this.subscribers.clear();
    this.callScreenActive = false;
  }
}

// Export singleton instance
const appStateMonitor = new AppStateMonitor();

export default appStateMonitor;
