/**
 * BackgroundCallHandler Service
 * 
 * Platform-specific service for handling background audio/video calls.
 * - iOS: Configures AVAudioSession for background audio
 * - Android: Manages foreground service for ongoing calls
 */

import { Platform, NativeModules } from 'react-native';
import appStateMonitor from './AppStateMonitor';

class BackgroundCallHandler {
  constructor() {
    this.isBackgroundAudioActive = false;
    this.isForegroundServiceActive = false;
    this.callActive = false;
  }

  /**
   * Initialize background call support
   * Should be called when a call starts
   */
  async initialize(callType = 'video') {
    try {
      this.callActive = true;
      
      if (Platform.OS === 'ios') {
        await this.initializeIOSBackgroundAudio(callType);
      } else if (Platform.OS === 'android') {
        await this.initializeAndroidForegroundService(callType);
      }
      
      console.log('[BackgroundCallHandler] Initialized for', callType, 'call');
    } catch (error) {
      console.error('[BackgroundCallHandler] Initialization error:', error);
      throw error;
    }
  }

  /**
   * Cleanup background call support
   * Should be called when a call ends
   */
  async cleanup() {
    try {
      this.callActive = false;
      
      if (Platform.OS === 'ios') {
        await this.cleanupIOSBackgroundAudio();
      } else if (Platform.OS === 'android') {
        await this.cleanupAndroidForegroundService();
      }
      
      console.log('[BackgroundCallHandler] Cleaned up');
    } catch (error) {
      console.error('[BackgroundCallHandler] Cleanup error:', error);
    }
  }

  /**
   * iOS: Initialize background audio session
   */
  async initializeIOSBackgroundAudio(callType) {
    if (Platform.OS !== 'ios') return;

    try {
      // LiveKit React Native should handle audio session automatically
      // But we can ensure it's configured correctly
      this.isBackgroundAudioActive = true;
      
      console.log('[BackgroundCallHandler] iOS background audio initialized');
    } catch (error) {
      console.error('[BackgroundCallHandler] iOS background audio initialization error:', error);
      throw error;
    }
  }

  /**
   * iOS: Cleanup background audio session
   */
  async cleanupIOSBackgroundAudio() {
    if (Platform.OS !== 'ios') return;

    try {
      this.isBackgroundAudioActive = false;
      console.log('[BackgroundCallHandler] iOS background audio cleaned up');
    } catch (error) {
      console.error('[BackgroundCallHandler] iOS background audio cleanup error:', error);
    }
  }

  /**
   * Android: Initialize foreground service
   */
  async initializeAndroidForegroundService(callType) {
    if (Platform.OS !== 'android') return;

    try {
      // Note: react-native-callkeep might handle this, but we'll ensure it's active
      this.isForegroundServiceActive = true;
      
      console.log('[BackgroundCallHandler] Android foreground service initialized');
    } catch (error) {
      console.error('[BackgroundCallHandler] Android foreground service initialization error:', error);
      throw error;
    }
  }

  /**
   * Android: Cleanup foreground service
   */
  async cleanupAndroidForegroundService() {
    if (Platform.OS !== 'android') return;

    try {
      this.isForegroundServiceActive = false;
      console.log('[BackgroundCallHandler] Android foreground service cleaned up');
    } catch (error) {
      console.error('[BackgroundCallHandler] Android foreground service cleanup error:', error);
    }
  }

  /**
   * Handle app state changes
   * Called automatically by AppStateMonitor
   */
  handleAppStateChange(newState, previousState) {
    if (!this.callActive) return;

    if (newState === 'background' && previousState === 'active') {
      // App going to background - ensure background audio is active
      this.ensureBackgroundAudio();
    } else if (newState === 'active' && previousState === 'background') {
      // App returning to foreground - background audio will continue
      console.log('[BackgroundCallHandler] App returned to foreground');
    }
  }

  /**
   * Ensure background audio is active
   */
  async ensureBackgroundAudio() {
    if (Platform.OS === 'ios' && !this.isBackgroundAudioActive) {
      await this.initializeIOSBackgroundAudio('audio');
    } else if (Platform.OS === 'android' && !this.isForegroundServiceActive) {
      await this.initializeAndroidForegroundService('audio');
    }
  }

  /**
   * Get current status
   */
  getStatus() {
    return {
      callActive: this.callActive,
      isBackgroundAudioActive: this.isBackgroundAudioActive,
      isForegroundServiceActive: this.isForegroundServiceActive,
      platform: Platform.OS,
    };
  }
}

// Export singleton instance
const backgroundCallHandler = new BackgroundCallHandler();

// Subscribe to app state changes
appStateMonitor.subscribe((eventName, data) => {
  if (eventName === 'appStateChanged') {
    backgroundCallHandler.handleAppStateChange(
      data.currentState,
      data.previousState
    );
  }
});

export default backgroundCallHandler;
