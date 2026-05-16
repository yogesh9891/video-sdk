/**
 * CallResourceOptimizer Utility
 * 
 * Optimizes resource usage (CPU, battery, network) based on app state and call conditions.
 * Adjusts video quality, track publishing, and network usage.
 */

import { Platform } from 'react-native';
import { ConnectionQuality } from '@livekit/react-native';
import { RESOURCE_THRESHOLDS } from './callStateConstants';

class CallResourceOptimizer {
  constructor() {
    this.currentQuality = 'high';
    this.appState = 'active';
    this.callScreenActive = true;
    // Use null as default instead of ConnectionQuality.Unknown (which may not exist)
    this.connectionQuality = null;
    this.batteryLevel = null;
  }

  /**
   * Update app state
   */
  updateAppState(appState) {
    this.appState = appState;
    return this.getOptimalQuality();
  }

  /**
   * Update call screen visibility
   */
  updateCallScreenActive(active) {
    this.callScreenActive = active;
    return this.getOptimalQuality();
  }

  /**
   * Update connection quality
   */
  updateConnectionQuality(quality) {
    this.connectionQuality = quality;
    return this.getOptimalQuality();
  }

  /**
   * Update battery level (if available)
   */
  updateBatteryLevel(level) {
    this.batteryLevel = level;
    return this.getOptimalQuality();
  }

  /**
   * Get optimal video quality based on current conditions
   * @returns {string} Quality level: 'high' | 'medium' | 'low' | 'veryLow' | 'audioOnly'
   */
  getOptimalQuality() {
    // If app is in background, use audio only
    if (this.appState === 'background') {
      return 'audioOnly';
    }

    // If call screen is not active, reduce quality
    if (!this.callScreenActive) {
      return 'low';
    }

    // If connection quality is not set, default to medium
    if (this.connectionQuality === null || this.connectionQuality === undefined) {
      return 'medium';
    }

    // If connection is poor, reduce quality
    // Handle both enum values and numeric values (0=Excellent, 1=Good, 2=Poor, 3=VeryPoor)
    if (
      this.connectionQuality === ConnectionQuality.Poor ||
      this.connectionQuality === ConnectionQuality.VeryPoor ||
      this.connectionQuality === 2 || // ConnectionQuality.Poor (numeric)
      this.connectionQuality === 3    // ConnectionQuality.VeryPoor (numeric)
    ) {
      return 'veryLow';
    }

    // If battery is low, reduce quality
    if (this.batteryLevel !== null && this.batteryLevel < RESOURCE_THRESHOLDS.BATTERY_LOW) {
      if (this.batteryLevel < RESOURCE_THRESHOLDS.BATTERY_CRITICAL) {
        return 'audioOnly';
      }
      return 'low';
    }

    // If connection is good, use medium quality
    if (
      this.connectionQuality === ConnectionQuality.Good ||
      this.connectionQuality === 1 // ConnectionQuality.Good (numeric)
    ) {
      return 'medium';
    }

    // If connection is excellent, use high quality
    if (
      this.connectionQuality === ConnectionQuality.Excellent ||
      this.connectionQuality === 0 // ConnectionQuality.Excellent (numeric)
    ) {
      return 'high';
    }

    // Default to medium
    return 'medium';
  }

  /**
   * Get video quality settings based on quality level
   * @param {string} qualityLevel - Quality level
   * @returns {Object} Video quality settings
   */
  getVideoQualitySettings(qualityLevel) {
    const settings = {
      high: {
        resolution: { width: 1280, height: 720 },
        frameRate: 30,
        bitrate: 2000000, // 2 Mbps
      },
      medium: {
        resolution: { width: 854, height: 480 },
        frameRate: 24,
        bitrate: 1000000, // 1 Mbps
      },
      low: {
        resolution: { width: 640, height: 360 },
        frameRate: 20,
        bitrate: 500000, // 500 Kbps
      },
      veryLow: {
        resolution: { width: 426, height: 240 },
        frameRate: 15,
        bitrate: 250000, // 250 Kbps
      },
      audioOnly: {
        resolution: null,
        frameRate: 0,
        bitrate: 0,
      },
    };

    return settings[qualityLevel] || settings.medium;
  }

  /**
   * Should publish video track?
   */
  shouldPublishVideo() {
    const quality = this.getOptimalQuality();
    return quality !== 'audioOnly';
  }

  /**
   * Should publish audio track?
   */
  shouldPublishAudio() {
    // Always publish audio unless explicitly disabled
    return true;
  }

  /**
   * Get network optimization recommendations
   */
  getNetworkOptimizations() {
    const quality = this.getOptimalQuality();
    const optimizations = {
      reduceBitrate: quality === 'low' || quality === 'veryLow' || quality === 'audioOnly',
      reduceFrameRate: quality === 'low' || quality === 'veryLow',
      disableVideo: quality === 'audioOnly',
      enableAdaptiveStream: true,
      enableDynacast: true,
    };

    return optimizations;
  }

  /**
   * Get battery optimization recommendations
   */
  getBatteryOptimizations() {
    const optimizations = {
      reduceCPUUsage: this.batteryLevel !== null && this.batteryLevel < RESOURCE_THRESHOLDS.BATTERY_LOW,
      reduceVideoQuality: this.batteryLevel !== null && this.batteryLevel < RESOURCE_THRESHOLDS.BATTERY_LOW,
      audioOnly: this.batteryLevel !== null && this.batteryLevel < RESOURCE_THRESHOLDS.BATTERY_CRITICAL,
    };

    return optimizations;
  }

  /**
   * Get comprehensive optimization recommendations
   */
  getOptimizations() {
    return {
      quality: this.getOptimalQuality(),
      qualitySettings: this.getVideoQualitySettings(this.getOptimalQuality()),
      shouldPublishVideo: this.shouldPublishVideo(),
      shouldPublishAudio: this.shouldPublishAudio(),
      network: this.getNetworkOptimizations(),
      battery: this.getBatteryOptimizations(),
      appState: this.appState,
      callScreenActive: this.callScreenActive,
      connectionQuality: this.connectionQuality,
    };
  }

  /**
   * Reset optimizer state
   */
  reset() {
    this.currentQuality = 'high';
    this.appState = 'active';
    this.callScreenActive = true;
    // Use null as default instead of ConnectionQuality.Unknown (which may not exist)
    this.connectionQuality = null;
    this.batteryLevel = null;
  }
}

// Export singleton instance
const callResourceOptimizer = new CallResourceOptimizer();

export default callResourceOptimizer;
