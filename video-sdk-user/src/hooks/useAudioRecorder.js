import { useState, useRef, useEffect } from 'react';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import { requestAudioPermissions } from '../utils/request-permissions';

export const useAudioRecorder = (onAudioComplete, { openModal, closeModal } = {}) => {
    const [recording, setRecording] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const [currentAudioTime, setCurrentAudioTime] = useState('0:00');
    const audioRecorderPlayer = useRef(new AudioRecorderPlayer());
    const [isPlaying, setIsPlaying] = useState(false);
    const [error, setError] = useState(null);
    const [metering, setMetering] = useState(0);

    useEffect(() => {
        return () => {
            cleanup();
        };
    }, []);

    const cleanup = async () => {
        try {
            if (recording) {
                await recording.stopRecorder();
                recording.removeRecordBackListener();
            }
            if (audioRecorderPlayer.current) {
                await audioRecorderPlayer.current.stopPlayer();
                audioRecorderPlayer.current.removePlayBackListener();
            }
            setRecording(null);
            setIsRecording(false);
            setError(null);
        } catch (err) {
            console.error('Cleanup error:', err);
        }
    };

    const startRecording = async () => {
        try {
            setError(null);
            // if (openModal) {
            //     openModal({ type: 'AUDIO' });
            // }

            const hasPermission = await requestAudioPermissions();
            if (!hasPermission) {
                // if (closeModal) closeModal();
                setError('Audio permission denied');
                return;
            }

            // Cleanup any existing recording
            await cleanup();

            const newRecorder = new AudioRecorderPlayer();
            const uri = await newRecorder.startRecorder();
            setRecording(newRecorder);
            setIsRecording(true);

            newRecorder.addRecordBackListener((e) => {
                // Handle recording status updates if needed
                let meteringValue = e.currentMetering || 0;
                
                // If metering is not available or is 0, provide a unique recording effect
                if (!e.currentMetering || e.currentMetering === 0) {
                    // Generate a unique pulsing effect for recording
                    const time = Date.now();
                    
                    // Create a pulsing heartbeat-like effect
                    const pulse1 = Math.sin(time * 0.008) * 0.4;
                    const pulse2 = Math.sin(time * 0.016) * 0.2;
                    
                    // Add some randomness for natural feel
                    const random = (Math.random() - 0.5) * 0.1;
                    
                    // Combine for a unique recording indicator
                    const combined = pulse1 + pulse2 + random;
                    const normalized = Math.max(0.2, Math.min(1, (combined + 0.6)));
                    
                    // Convert to dB scale with unique range
                    meteringValue = -40 + (normalized * 40);
                } else {
                    // Normalize the metering value to a reasonable range
                    if (meteringValue > 0) {
                        meteringValue = -60 + (meteringValue * 60);
                    }
                    meteringValue = Math.max(-60, Math.min(0, meteringValue));
                }
                
                setMetering(meteringValue);
                
                if (e.currentPosition) {
                    const minutes = Math.floor(e.currentPosition / 1000 / 60);
                    const seconds = Math.floor((e.currentPosition / 1000) % 60);
                    const formattedTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;
                    setCurrentAudioTime(formattedTime);
                }
            });
        } catch (err) {
            console.error('Failed to start recording:', err);
            setError('Failed to start recording');
            if (closeModal) closeModal();
            await cleanup();
        }
    };

    const togglePauseRecording = async () => {
        if (!recording) return;
        try {
            if (isRecording) {
                await recording.pauseRecorder();
                setIsRecording(false);
            } else {
                await recording.resumeRecorder();
                setIsRecording(true);
            }
        } catch (err) {
            console.error('Failed to toggle pause recording:', err);
            setError('Failed to toggle recording');
        }
    };

    const stopRecording = async ({ send = false, discard = false }) => {
        if (!recording) return;

        try {
            setIsRecording(false);
            const uri = await recording.stopRecorder();
            recording.removeRecordBackListener();
            setMetering(0);
            if (send && !discard && onAudioComplete) {
                onAudioComplete(uri);
            }
            if (closeModal) closeModal();
            setRecording(null);
            return uri;
        } catch (error) {
            console.error('Failed to stop recording:', error);
            setError('Failed to stop recording');
            if (closeModal) closeModal();
            setRecording(null);
            setMetering(0);
            return null;
        }
    };

    const handlePlayAudio = async (audioUrl, onPlayingChange, onTimeUpdate) => {
        try {
            if (isPlaying) {
                await audioRecorderPlayer.current.stopPlayer();
                audioRecorderPlayer.current.removePlayBackListener();
                setIsPlaying(false);
                onPlayingChange?.(false);
                setCurrentAudioTime('0:00');
            } else {
                await audioRecorderPlayer.current.startPlayer(audioUrl);
                setIsPlaying(true);
                onPlayingChange?.(true);

                audioRecorderPlayer.current.addPlayBackListener((e) => {
                    const minutes = Math.floor(e.currentPosition / 1000 / 60);
                    const seconds = Math.floor((e.currentPosition / 1000) % 60);
                    const formattedTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;
                    setCurrentAudioTime(formattedTime);
                    onTimeUpdate?.(formattedTime);

                    if (e.currentPosition === e.duration) {
                        audioRecorderPlayer.current.stopPlayer();
                        audioRecorderPlayer.current.removePlayBackListener();
                        setCurrentAudioTime('0:00');
                        setIsPlaying(false);
                        onPlayingChange?.(false);
                    }
                });
            }
        } catch (error) {
            console.error('Error handling audio playback:', error);
            setError('Failed to play audio');
            setIsPlaying(false);
            onPlayingChange?.(false);
        }
    };

    return {
        isRecording,
        isPlaying,
        currentAudioTime,
        error,
        metering,
        startRecording,
        stopRecording,
        togglePauseRecording,
        handlePlayAudio
    };
}; 