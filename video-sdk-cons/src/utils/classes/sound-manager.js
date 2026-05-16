import Sound from 'react-native-sound';

class SoundManager {
    constructor() {
        if (SoundManager.instance) {
            return SoundManager.instance;
        }

        // Enable playback in silence mode (iOS only)
        Sound.setCategory('Playback');
        
        this.sound = null;
        this.currentUrl = null;
        this.loopTimeout = null;
        this.lastUrl = null;
        this.lastLoop = false;
        SoundManager.instance = this;
    }

    loadAudio(url, loop) {
        // If same audio is already loaded, just reset its position and play
        if (this.currentUrl === url && this.sound) {
            this.sound.setCurrentTime(0);
            this.startPlayback(loop);
            return;
        }

        // Clear any existing timeout
        if (this.loopTimeout) {
            clearTimeout(this.loopTimeout);
            this.loopTimeout = null;
        }

        // Release current sound if exists
        if (this.sound) {
            this.stop();
            this.sound.release();
        }

        // For remote URLs, we need to specify the base URL type
        const isRemoteFile = url.startsWith('http');
        this.sound = new Sound(url, isRemoteFile ? Sound.MAIN_BUNDLE : '', (error) => {
            if (error) {
                console.error('Failed to load sound', {
                    error,
                    url,
                    isRemoteFile,
                    errorMessage: error.message
                });
                return;
            }
            
            console.log('Sound loaded successfully', {
                duration: this.sound.getDuration(),
                numberOfChannels: this.sound.getNumberOfChannels()
            });

            this.startPlayback(loop);
        });
        this.currentUrl = url;
    }

    startPlayback(loop) {
        if (!this.sound) return;

        // Reset to beginning before playing
        this.sound.setCurrentTime(0);

        const playSound = () => {
            this.sound.play((success) => {
                if (!success) {
                    console.error('Playback failed due to audio decoding errors');
                    return;
                }

                // If loop is true (infinite) or remaining time > 0, play again
                if (loop === true || (typeof loop === 'number' && loop > 0)) {
                    this.sound.setCurrentTime(0);
                    playSound();
                }
            });
        };

        playSound();

        // If loop is a number (seconds), set timeout to stop
        if (typeof loop === 'number' && loop > 0) {
            if (this.loopTimeout) {
                clearTimeout(this.loopTimeout);
            }
            this.loopTimeout = setTimeout(() => {
                this.stop();
            }, loop * 1000);
        }
    }

    reset() {
        if (this.sound) {
            this.sound.release();
            this.sound = null;
        }
        if (this.loopTimeout) {
            clearTimeout(this.loopTimeout);
            this.loopTimeout = null;
        }
    }

    play(url, loop = false) {
        if (url) {
            this.loadAudio(url, loop);
            return;
        }

        // If no URL provided but we have a loaded sound, just play it
        if (this.sound) {
            this.startPlayback(loop);
        }
    }

    pause() {
        if (this.sound) {
            this.sound.pause();
        }
        if (this.loopTimeout) {
            clearTimeout(this.loopTimeout);
            this.loopTimeout = null;
        }
    }

    stop() {
        if (this.sound) {
            this.sound.stop();
            this.sound.setCurrentTime(0);
        }
        if (this.loopTimeout) {
            clearTimeout(this.loopTimeout);
            this.loopTimeout = null;
        }
    }

    setVolume(value) {
        if (this.sound) {
            // Ensure volume is between 0 and 1
            const volume = Math.max(0, Math.min(1, value));
            this.sound.setVolume(volume);
        }
    }

    getCurrentTime(callback) {
        if (this.sound) {
            this.sound.getCurrentTime(callback);
        } else {
            callback(0);
        }
    }

    getDuration() {
        return this.sound ? this.sound.getDuration() : 0;
    }

    isPlaying() {
        return this.sound ? this.sound.isPlaying() : false;
    }
}

// Create and export a singleton instance
const soundManager = new SoundManager();
export default soundManager;
