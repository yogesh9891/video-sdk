/**
 * CallReconnectionManager Service
 * 
 * Handles automatic reconnection when connection is lost during app state transitions.
 * Implements exponential backoff retry logic and token refresh handling.
 */

import { Platform } from 'react-native';
import { ConnectionState } from '@livekit/react-native';
import appStateMonitor from './AppStateMonitor';
import { RECONNECTION_CONFIG, CALL_STATE_EVENTS } from '../utils/callStateConstants';
import controller from '../utils/controller/_index';

class CallReconnectionManager {
  constructor() {
    this.reconnectAttempts = 0;
    this.maxRetries = RECONNECTION_CONFIG.MAX_RETRIES;
    this.currentDelay = RECONNECTION_CONFIG.INITIAL_DELAY;
    this.reconnectTimeout = null;
    this.isReconnecting = false;
    this.room = null;
    this.roomName = null;
    this.participantName = null;
    this.serverUrl = null;
    this.onReconnectCallback = null;
    this.onReconnectErrorCallback = null;
  }

  /**
   * Initialize reconnection manager for a call
   * @param {Object} options - Reconnection options
   * @param {Object} options.room - LiveKit room instance
   * @param {string} options.roomName - Room name
   * @param {string} options.participantName - Participant name
   * @param {string} options.serverUrl - Server URL
   * @param {Function} options.onReconnect - Callback when reconnection succeeds
   * @param {Function} options.onReconnectError - Callback when reconnection fails
   */
  initialize({ room, roomName, participantName, serverUrl, onReconnect, onReconnectError }) {
    this.room = room;
    this.roomName = roomName;
    this.participantName = participantName;
    this.serverUrl = serverUrl;
    this.onReconnectCallback = onReconnect;
    this.onReconnectErrorCallback = onReconnectError;
    
    // Reset reconnection state
    this.reconnectAttempts = 0;
    this.currentDelay = RECONNECTION_CONFIG.INITIAL_DELAY;
    this.isReconnecting = false;

    // Monitor connection state - but don't interfere with initial connection
    // Only listen after room is connected to avoid interfering with initial connection
    if (room && typeof room.on === 'function') {
      // Check if already connected
      const isConnected = room.state === 'connected' || 
                         room.state === ConnectionState?.Connected;
      
      if (isConnected) {
        // Already connected, safe to listen to state changes
        room.on('ConnectionStateChanged', this.handleConnectionStateChange.bind(this));
      } else {
        // Wait for initial connection before listening to state changes
        const checkInitialConnection = () => {
          const isNowConnected = room.state === 'connected' || 
                                 room.state === ConnectionState?.Connected;
          if (isNowConnected) {
            // Now safe to listen to connection state changes
            room.on('ConnectionStateChanged', this.handleConnectionStateChange.bind(this));
          } else {
            // Check again after a delay (max 10 seconds)
            const timeout = setTimeout(checkInitialConnection, 1000);
            // Clear timeout after 10 seconds to avoid infinite checking
            setTimeout(() => clearTimeout(timeout), 10000);
          }
        };
        
        // Start checking after a delay to let initial connection proceed
        setTimeout(checkInitialConnection, 3000);
      }
    }

    // Monitor app state for reconnection triggers
    appStateMonitor.subscribe(this.handleAppStateChange.bind(this));

    console.log('[CallReconnectionManager] Initialized for room:', roomName);
  }

  /**
   * Cleanup reconnection manager
   */
  cleanup() {
    this.cancelReconnection();
    
    if (this.room && typeof this.room.off === 'function') {
      this.room.off('ConnectionStateChanged', this.handleConnectionStateChange.bind(this));
    }

    appStateMonitor.unsubscribe(this.handleAppStateChange.bind(this));

    this.room = null;
    this.roomName = null;
    this.participantName = null;
    this.serverUrl = null;
    this.onReconnectCallback = null;
    this.onReconnectErrorCallback = null;
    this.reconnectAttempts = 0;
    this.currentDelay = RECONNECTION_CONFIG.INITIAL_DELAY;
    this.isReconnecting = false;

    console.log('[CallReconnectionManager] Cleaned up');
  }

  /**
   * Handle connection state changes
   */
  handleConnectionStateChange(state) {
    // Handle both string and enum states
    const isDisconnected = state === ConnectionState?.Disconnected || 
                          state === 'disconnected' || 
                          state === 'Disconnected';
    const isConnected = state === ConnectionState?.Connected || 
                       state === 'connected' || 
                       state === 'Connected';
    const isConnecting = state === ConnectionState?.Connecting || 
                        state === 'connecting' || 
                        state === 'Connecting' ||
                        state === ConnectionState?.Reconnecting ||
                        state === 'reconnecting' ||
                        state === 'Reconnecting';
    
    // Don't interfere with initial connection or reconnection in progress
    if (isConnecting) {
      console.log('[CallReconnectionManager] Connection in progress, not interfering');
      return;
    }
    
    // Only attempt reconnection if:
    // 1. App is active (not in background)
    // 2. Room was previously connected (not initial connection)
    // 3. Not already reconnecting
    // 4. Not going to background (app state is active)
    if (isDisconnected && appStateMonitor.isActive() && !this.isReconnecting) {
      // Don't reconnect if app is going to background
      const appState = appStateMonitor.getCurrentState();
      if (appState === 'background' || appState === 'inactive') {
        console.log('[CallReconnectionManager] App in background, not attempting reconnection');
        return;
      }
      
      // Check if room was previously connected (not initial connection failure)
      const wasConnected = this.room?.state === 'connected' || 
                          this.room?.state === ConnectionState?.Connected;
      
      if (wasConnected) {
        console.log('[CallReconnectionManager] Connection lost after being connected, will attempt reconnection');
        // Small delay to ensure state is stable and app is still active
        setTimeout(() => {
          // Double-check app is still active before reconnecting
          if (appStateMonitor.isActive()) {
            this.attemptReconnection();
          }
        }, 1000);
      } else {
        console.log('[CallReconnectionManager] Initial connection failed, not attempting reconnection');
      }
    } else if (isConnected) {
      // Reset on successful connection
      this.reconnectAttempts = 0;
      this.currentDelay = RECONNECTION_CONFIG.INITIAL_DELAY;
      this.isReconnecting = false;
      this.cancelReconnection();
    }
  }

  /**
   * Handle app state changes
   */
  handleAppStateChange(eventName, data) {
    if (eventName === CALL_STATE_EVENTS.APP_STATE_CHANGED) {
      const { currentState, previousState } = data;
      
      // When app goes to background, don't disconnect - just pause video
      if (currentState === 'background' && previousState === 'active') {
        console.log('[CallReconnectionManager] App going to background - keeping connection alive');
        // Don't do anything - connection should stay alive
        return;
      }
      
      // When app returns to foreground, check connection status
      if (currentState === 'active' && previousState === 'background') {
        console.log('[CallReconnectionManager] App returned to foreground');
        
        if (!this.room) {
          console.log('[CallReconnectionManager] No room available');
          return;
        }
        
        // Check current connection state
        const isConnected = this.room.state === 'connected' || 
                           this.room.state === ConnectionState?.Connected;
        const isDisconnected = this.room.state === ConnectionState?.Disconnected || 
                              this.room.state === 'disconnected' || 
                              this.room.state === 'Disconnected';
        
        if (isConnected) {
          console.log('[CallReconnectionManager] Room still connected, no reconnection needed');
          // Room is still connected, just resume video if needed
          return;
        } else if (isDisconnected) {
          // Only reconnect if actually disconnected
          console.log('[CallReconnectionManager] Room disconnected, attempting reconnection');
          // Wait a bit to see if connection recovers automatically
          setTimeout(() => {
            const stillDisconnected = this.room?.state === ConnectionState?.Disconnected || 
                                     this.room?.state === 'disconnected' || 
                                     this.room?.state === 'Disconnected';
            if (stillDisconnected && appStateMonitor.isActive()) {
              this.attemptReconnection();
            }
          }, 2000);
        } else {
          // Room might be connecting, wait a bit
          console.log('[CallReconnectionManager] Room state:', this.room.state, '- waiting...');
        }
      }
    }
  }

  /**
   * Attempt to reconnect
   */
  async attemptReconnection() {
    if (this.isReconnecting) {
      console.log('[CallReconnectionManager] Reconnection already in progress');
      return;
    }

    if (!this.room || !this.roomName || !this.participantName) {
      console.warn('[CallReconnectionManager] Cannot reconnect: missing room info');
      return;
    }

    if (this.reconnectAttempts >= this.maxRetries) {
      console.error('[CallReconnectionManager] Max reconnection attempts reached');
      this.isReconnecting = false;
      if (this.onReconnectErrorCallback) {
        this.onReconnectErrorCallback(new Error('Max reconnection attempts reached'));
      }
      return;
    }

    // Only reconnect if app is active
    if (!appStateMonitor.isActive()) {
      console.log('[CallReconnectionManager] App not active, skipping reconnection');
      return;
    }

    this.isReconnecting = true;
    this.reconnectAttempts++;

    console.log(`[CallReconnectionManager] Attempting reconnection (${this.reconnectAttempts}/${this.maxRetries})`);

    try {
      // Generate new token
      const tokenResponse = await controller.sessions.generateToken({
        roomName: this.roomName,
        participantName: this.participantName,
      });

      if (!tokenResponse.success || !tokenResponse.data?.token) {
        throw new Error('Failed to generate new token');
      }

      const tokenData = tokenResponse.data;
      let token = tokenData.token || tokenData.participant_token;
      
      if (typeof token === 'object' && token !== null) {
        token = token.token || token.participant_token || null;
      }

      if (!token || typeof token !== 'string') {
        throw new Error('Invalid token format');
      }

      const serverUrl = tokenData.serverUrl || tokenData.url || this.serverUrl;

      // Attempt to reconnect
      // Check if room is disconnected (handle both string and enum)
      const isDisconnected = this.room.state === ConnectionState?.Disconnected || 
                            this.room.state === 'disconnected' || 
                            this.room.state === 'Disconnected';
      
      if (isDisconnected) {
        await this.room.connect(serverUrl, token);
        console.log('[CallReconnectionManager] Reconnection successful');
        
        // Reset retry state on success
        this.reconnectAttempts = 0;
        this.currentDelay = RECONNECTION_CONFIG.INITIAL_DELAY;
        this.isReconnecting = false;

        if (this.onReconnectCallback) {
          this.onReconnectCallback(this.room);
        }
      } else {
        // Already connected
        this.isReconnecting = false;
        this.reconnectAttempts = 0;
        this.currentDelay = RECONNECTION_CONFIG.INITIAL_DELAY;
      }
    } catch (error) {
      console.error('[CallReconnectionManager] Reconnection attempt failed:', error);
      this.isReconnecting = false;

      // Schedule next retry with exponential backoff
      if (this.reconnectAttempts < this.maxRetries) {
        this.currentDelay = Math.min(
          this.currentDelay * RECONNECTION_CONFIG.BACKOFF_MULTIPLIER,
          RECONNECTION_CONFIG.MAX_DELAY
        );

        console.log(`[CallReconnectionManager] Scheduling retry in ${this.currentDelay}ms`);

        this.reconnectTimeout = setTimeout(() => {
          this.attemptReconnection();
        }, this.currentDelay);
      } else {
        // Max retries reached
        if (this.onReconnectErrorCallback) {
          this.onReconnectErrorCallback(error);
        }
      }
    }
  }

  /**
   * Cancel pending reconnection
   */
  cancelReconnection() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    this.isReconnecting = false;
  }

  /**
   * Manually trigger reconnection
   */
  async reconnect() {
    this.reconnectAttempts = 0;
    this.currentDelay = RECONNECTION_CONFIG.INITIAL_DELAY;
    await this.attemptReconnection();
  }

  /**
   * Get reconnection status
   */
  getStatus() {
    return {
      isReconnecting: this.isReconnecting,
      reconnectAttempts: this.reconnectAttempts,
      maxRetries: this.maxRetries,
      currentDelay: this.currentDelay,
      hasRoom: !!this.room,
    };
  }
}

// Export singleton instance
const callReconnectionManager = new CallReconnectionManager();

export default callReconnectionManager;
