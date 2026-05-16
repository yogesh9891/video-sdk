import { useState, useEffect, useCallback } from 'react';
import Tts from 'react-native-tts';

const useTTS = () => {
    const [isSpeaking, setIsSpeaking] = useState(false);
    let intervalId = null;

    // Initialize TTS
    useEffect(() => {
        const initTTS = async () => {
            try {
                await Tts.setDefaultLanguage('hi-IN'); // Set Hindi language
                await Tts.setDefaultRate(0.5); // Slightly faster but still clear
                await Tts.setDefaultPitch(1.0);
                // Enable TTS
                await Tts.getInitStatus();
            } catch (err) {
                console.log('TTS initialization failed:', err);
            }
        };

        initTTS();

        return () => {
            // Cleanup on unmount
            stopSpeaking();
        };
    }, []);

    const speak = useCallback(({ message, intervalGap, repeat }) => {
        if (!message) return;

        const startSpeaking = async () => {
            try {
                setIsSpeaking(true);
                await Tts.speak(message);
            } catch (err) {
                setIsSpeaking(false);
            }
        };

        // Clear any existing interval
        if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
        }

        // Stop any ongoing speech
        stopSpeaking();

        // Check if message has repeat and intervalGap properties
        const _repeat = repeat || false;
        const _intervalGap = intervalGap || 0;

        if (_repeat && _intervalGap > 0) {
            startSpeaking();
            intervalId = setInterval(() => {
                Tts.speak(message);
            }, _intervalGap * 1000);
        } else {
            startSpeaking();
        }
    }, []);

    const stopSpeaking = useCallback(() => {
        try {
            setIsSpeaking(false);
            Tts.stop();

            if (intervalId) {
                clearInterval(intervalId);
                intervalId = null;
            }
        } catch (error) {
            console.log("error in stopping speaking", error)
        }
    }, []);

    return [speak, stopSpeaking, isSpeaking];
};

export default useTTS;
