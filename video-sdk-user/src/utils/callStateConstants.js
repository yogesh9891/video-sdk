/**
 * Constants and types for call state management
 */

// App State Types
export const APP_STATE = {
  ACTIVE: 'active',
  BACKGROUND: 'background',
  INACTIVE: 'inactive',
};

// Call State Types
export const CALL_STATE = {
  IDLE: 'idle',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  RECONNECTING: 'reconnecting',
};

// Call Screen Visibility
export const CALL_SCREEN_STATE = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  BACKGROUND: 'background',
};

// Track Publishing States
export const TRACK_PUBLISH_STATE = {
  ENABLED: 'enabled',
  DISABLED: 'disabled',
  PAUSED: 'paused',
};

// Reconnection Configuration
export const RECONNECTION_CONFIG = {
  MAX_RETRIES: 5,
  INITIAL_DELAY: 1000, // 1 second
  MAX_DELAY: 30000, // 30 seconds
  BACKOFF_MULTIPLIER: 2,
};

// Resource Optimization Thresholds
export const RESOURCE_THRESHOLDS = {
  BATTERY_LOW: 20, // percentage
  BATTERY_CRITICAL: 10, // percentage
  CPU_HIGH: 80, // percentage
};

// Event Names
export const CALL_STATE_EVENTS = {
  APP_STATE_CHANGED: 'appStateChanged',
  CALL_SCREEN_VISIBILITY_CHANGED: 'callScreenVisibilityChanged',
  CONNECTION_STATE_CHANGED: 'connectionStateChanged',
  TRACK_STATE_CHANGED: 'trackStateChanged',
};

export default {
  APP_STATE,
  CALL_STATE,
  CALL_SCREEN_STATE,
  TRACK_PUBLISH_STATE,
  RECONNECTION_CONFIG,
  RESOURCE_THRESHOLDS,
  CALL_STATE_EVENTS,
};
