import { useState, useRef, useEffect } from 'react';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import { requestAudioPermissions } from '../utils/request-permissions';

export const useAudioRecorder = (onAudioComplete, { openModal, closeModal } = {}) => {
    const [recording, setRecording] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const [currentAudioTime, setCurrentAudioTime] = useState('0:00');
    const audioRecorderPlayer = useRef(new AudioRecorderPlayer());
    const [isPlaying, setIsPlaying] = useState(false);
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
        } catch (err) {
            console.error('Cleanup error:', err);
        }
    };

    const startRecording = async () => {
        try {
            console.log('startRecording called');
            
            // Request audio permissions first
            const hasPermission = await requestAudioPermissions();
            console.log('Audio permission result:', hasPermission);
            
            if (!hasPermission) {
                console.error('Audio permission denied');
                return;
            }

            // Cleanup any existing recording
            await cleanup();

            console.log('Creating new audio recorder...');
            const newRecorder = new AudioRecorderPlayer();
            
            console.log('Starting recorder...');
            const uri = await newRecorder.startRecorder(undefined, undefined, true);
            console.log('Recorder started, URI:', uri);
            
            // Add metering listener
            newRecorder.addRecordBackListener((e) => {
                console.log('Recording metering:', e.currentMetering);
                setMetering(e.currentMetering || 0);
            });
            
            setRecording(newRecorder);
            setIsRecording(true);
            console.log('Recording state set to true');
            
        } catch (err) {
            console.error('Failed to start recording:', err);
            setIsRecording(false);
            setRecording(null);
        }
    };

    const stopRecording = async ({ send = false }) => {
        if (!recording) {
            console.log('No recording to stop');
            return;
        }
        
        try {
            console.log('Stopping recording...');
            setIsRecording(false);
            
            const uri = await recording.stopRecorder();
            console.log('Recording stopped, URI:', uri);
            
            recording.removeRecordBackListener();
            
            if (send && onAudioComplete) {
                console.log('Sending audio to callback...');
                onAudioComplete(uri);
            }
            
            setRecording(null);
            setMetering(0);
            
            return uri;
        } catch (error) {
            console.error('Failed to stop recording:', error);
            setIsRecording(false);
            setRecording(null);
            setMetering(0);
            return null;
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
            setIsPlaying(false);
            onPlayingChange?.(false);
        }
    };

    return {
        isRecording,
        isPlaying,
        currentAudioTime,
        metering,
        startRecording,
        stopRecording,
        togglePauseRecording,
        handlePlayAudio
    };
}; 