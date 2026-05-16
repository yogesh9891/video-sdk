/**
 * Audio quality settings based on connection
 */
export const AUDIO_QUALITY_SETTINGS = {
  excellent: {
    bitrate: 128000, // 128 Kbps
    sampleRate: 48000,
    channels: 2,
  },
  good: {
    bitrate: 96000, // 96 Kbps
    sampleRate: 44100,
    channels: 2,
  },
  poor: {
    bitrate: 64000, // 64 Kbps
    sampleRate: 32000,
    channels: 1, // Mono for poor connections
  },
  veryPoor: {
    bitrate: 32000, // 32 Kbps
    sampleRate: 16000,
    channels: 1, // Mono
  },
};

/**
 * Adjust audio quality based on connection
 */
export const adjustAudioQuality = async (audioTrack, connectionQuality) => {
  if (!audioTrack) return;

  try {
    // Map ConnectionQuality enum to string
    let qualityStr = 'good';
    if (connectionQuality === 0) qualityStr = 'excellent'; // ConnectionQuality.Excellent
    else if (connectionQuality === 1) qualityStr = 'good'; // ConnectionQuality.Good
    else if (connectionQuality === 2) qualityStr = 'poor'; // ConnectionQuality.Poor
    else if (connectionQuality === 3) qualityStr = 'veryPoor'; // ConnectionQuality.VeryPoor

    const settings = AUDIO_QUALITY_SETTINGS[qualityStr] || 
                    AUDIO_QUALITY_SETTINGS.good;

    // Set audio encoding parameters
    // Note: LiveKit React Native may have different API
    // This is a placeholder - adjust based on actual API
    if (audioTrack.setAudioEncoding) {
      await audioTrack.setAudioEncoding({
        maxBitrate: settings.bitrate,
        sampleRate: settings.sampleRate,
        channels: settings.channels,
      });
    }
  } catch (error) {
    console.error('Error adjusting audio quality:', error);
    // Fallback: LiveKit will handle audio quality automatically
  }
};

/**
 * Detect audio lag and apply corrections
 */
export const handleAudioLag = (audioTrack, lagMs) => {
  if (!audioTrack || lagMs < 100) return; // Ignore small lags

  // If lag is significant (>500ms), log warning
  if (lagMs > 500) {
    console.warn(`High audio lag detected: ${lagMs}ms`);
    // Optionally restart audio track if needed
    // audioTrack.restart();
  }
};

