import { useEffect, useRef, useCallback } from 'react';
import { ConnectionQuality } from '@livekit/react-native';
import { 
  adjustVideoQuality, 
  getVideoQualityForConnection 
} from '../utils/livekitQualityManager';

/**
 * Hook for adaptive video quality based on connection
 */
export const useAdaptiveVideoQuality = (
  videoTrack,
  connectionQuality,
  networkType,
  isPoorConnection
) => {
  const currentQualityRef = useRef(null);
  const qualityChangeTimeout = useRef(null);

  const applyQualityChange = useCallback(async () => {
    if (!videoTrack || connectionQuality === undefined) return;

    const targetQuality = getVideoQualityForConnection(
      connectionQuality,
      networkType
    );

    // Only change if quality actually changed
    if (currentQualityRef.current?.name !== targetQuality.name) {
      console.log(`Adjusting video quality to: ${targetQuality.name}`);
      await adjustVideoQuality(videoTrack, targetQuality);
      currentQualityRef.current = targetQuality;
    }
  }, [videoTrack, connectionQuality, networkType]);

  // Debounce quality changes to avoid rapid switching
  useEffect(() => {
    if (qualityChangeTimeout.current) {
      clearTimeout(qualityChangeTimeout.current);
    }

    // Wait 3 seconds before changing quality (to avoid rapid switching)
    qualityChangeTimeout.current = setTimeout(() => {
      applyQualityChange();
    }, 3000);

    return () => {
      if (qualityChangeTimeout.current) {
        clearTimeout(qualityChangeTimeout.current);
      }
    };
  }, [connectionQuality, networkType, isPoorConnection, applyQualityChange]);

  // Immediate quality reduction on very poor connection
  useEffect(() => {
    if (isPoorConnection && connectionQuality === ConnectionQuality.VeryPoor) {
      applyQualityChange();
    }
    }, [isPoorConnection, connectionQuality, applyQualityChange]);

  return currentQualityRef.current;
};

