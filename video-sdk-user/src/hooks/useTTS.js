import { useState, useEffect, useCallback } from 'react';
import Tts from 'react-native-tts';

const useTTS = () => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  let intervalId = null;

  // Initialize TTS
  useEffect(() => {
    Tts.setDefaultLanguage('en-US');
    return () => {
      // Cleanup on unmount
      stopSpeaking();
    };
  }, []);

  const speak = useCallback(({ message, repeat = false, intervalGap = 0 }) => {
    if (!message) return;

    const startSpeaking = () => {
      setIsSpeaking(true);
      Tts.speak(message);
    };

    // Clear any existing interval
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }

    // Stop any ongoing speech
    stopSpeaking();

    if (repeat && intervalGap > 0) {
      startSpeaking();
      intervalId = setInterval(() => {
        Tts.speak(message);
      }, intervalGap * 1000);
    } else {
      startSpeaking();
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    setIsSpeaking(false);
    Tts.stop();
    
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }, []);

  return [speak, stopSpeaking];
};

export default useTTS;
