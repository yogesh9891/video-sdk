// VideoPresets is not available in @livekit/react-native
// Using direct fallback values instead

// Helper function to safely get preset or fallback
const getPreset = (presetKey, fallback) => {
  if (VideoPresets && VideoPresets[presetKey]) {
    try {
      return VideoPresets[presetKey];
    } catch (e) {
      console.warn(`Error accessing VideoPresets.${presetKey}:`, e.message);
      return fallback;
    }
  }
  return fallback;
};

/**
 * Video quality presets based on connection quality
 * Using fallback values if VideoPresets is not available
 */
export const VIDEO_QUALITY_PRESETS = {
  excellent: {
    preset: getPreset('h720', { width: 1280, height: 720, framerate: 30 }),
    bitrate: 2000000, // 2 Mbps
    name: 'HD',
  },
  good: {
    preset: getPreset('h540', { width: 960, height: 540, framerate: 30 }),
    bitrate: 1200000, // 1.2 Mbps
    name: 'SD',
  },
  poor: {
    preset: getPreset('h360', { width: 640, height: 360, framerate: 30 }),
    bitrate: 600000, // 600 Kbps
    name: 'Low',
  },
  veryPoor: {
    preset: getPreset('h270', { width: 480, height: 270, framerate: 15 }),
    bitrate: 300000, // 300 Kbps
    name: 'Very Low',
  },
};

/**
 * Get appropriate video quality based on connection quality
 */
export const getVideoQualityForConnection = (connectionQuality, networkType) => {
  // Map ConnectionQuality enum to string
  let qualityStr = 'good';
  if (connectionQuality === 0) qualityStr = 'excellent'; // ConnectionQuality.Excellent
  else if (connectionQuality === 1) qualityStr = 'good'; // ConnectionQuality.Good
  else if (connectionQuality === 2) qualityStr = 'poor'; // ConnectionQuality.Poor
  else if (connectionQuality === 3) qualityStr = 'veryPoor'; // ConnectionQuality.VeryPoor

  // If on cellular, use lower quality
  if (networkType === 'cellular') {
    switch (qualityStr) {
      case 'excellent':
        return VIDEO_QUALITY_PRESETS.good;
      case 'good':
        return VIDEO_QUALITY_PRESETS.poor;
      case 'poor':
      case 'veryPoor':
        return VIDEO_QUALITY_PRESETS.veryPoor;
      default:
        return VIDEO_QUALITY_PRESETS.poor;
    }
  }

  // WiFi or other connections
  switch (qualityStr) {
    case 'excellent':
      return VIDEO_QUALITY_PRESETS.excellent;
    case 'good':
      return VIDEO_QUALITY_PRESETS.good;
    case 'poor':
      return VIDEO_QUALITY_PRESETS.poor;
    case 'veryPoor':
      return VIDEO_QUALITY_PRESETS.veryPoor;
    default:
      return VIDEO_QUALITY_PRESETS.good;
  }
};

/**
 * Adjust video quality dynamically
 */
export const adjustVideoQuality = async (videoTrack, targetQuality) => {
  if (!videoTrack) return;

  try {
    // Set video encoding parameters
    // Note: LiveKit React Native may have different API for setting encoding
    // This is a placeholder - adjust based on actual API
    if (videoTrack.setVideoEncoding) {
      await videoTrack.setVideoEncoding({
        maxBitrate: targetQuality.bitrate,
        maxFps: targetQuality.preset.maxFramerate || 30,
      });
    }

    // Update video dimensions if needed
    if (videoTrack.setConstraints) {
      const constraints = {
        width: { ideal: targetQuality.preset.width },
        height: { ideal: targetQuality.preset.height },
      };
      await videoTrack.setConstraints(constraints);
    }
  } catch (error) {
    console.error('Error adjusting video quality:', error);
    // Fallback: just log the error, LiveKit will handle quality adaptation automatically
  }
};

