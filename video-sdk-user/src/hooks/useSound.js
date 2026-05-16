import {useState, useRef, useEffect} from 'react';
import Sound from 'react-native-sound';

function useSound() {
  const soundRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const setSound = ({url, playImmediate = false}) => {
    // Stop and release the current sound if one exists
    if (soundRef.current) {
      soundRef.current.release();
      soundRef.current?.stop();
    }

    // Check if URL is remote (starts with http/https) or local
    const isRemoteUrl = url && (url.startsWith('http://') || url.startsWith('https://'));
    

    // Create a new sound instance
    if (isRemoteUrl) {
      // For remote URLs, use null as the second parameter
      soundRef.current = new Sound(url, null, error => {
        if (error) {
          soundRef.current = null;
        } else {
          if (playImmediate) {
            playSound();
          }
        }
      });
    } else {
      // For local files, use MAIN_BUNDLE
      soundRef.current = new Sound(url, Sound.MAIN_BUNDLE, error => {
        if (error) {
          console.error('Failed to load the local sound:', error);
          soundRef.current = null;
        } else {
          if (playImmediate) {
            playSound();
          }
        }
      });
    }
  };

  const playSound = async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.play();
        setIsPlaying(true);
      } catch (error) {
        console.error('Error playing sound:', error);
        setIsPlaying(false);
      }
    } else {
      console.warn('No sound is set. Use setSound first.');
    }
  };

  const stopSound = () => {
    if (soundRef.current) {
      try {
        soundRef.current.stop(() => {
          setIsPlaying(false);
        });
      } catch (error) {
        console.error('Error stopping sound:', error);
        setIsPlaying(false);
      }
    } else {
      console.warn('No sound is set. Use setSound first.');
    }
  };

  const toggleSound = () => {
    if (isPlaying) {
      stopSound();
    } else {
      playSound();
    }
  };

  const forceStopSound = () => {
    if (soundRef.current) {
      try {
        soundRef.current.stop();
        soundRef.current.release();
        soundRef.current = null;
      } catch (error) {
        console.warn('Error force stopping sound:', error);
      }
    }
    setIsPlaying(false);
  };

  const isSoundReady = () => {
    return soundRef.current !== null;
  };

  const reSetupSound = (url) => {
    // Force cleanup any existing sound
    forceStopSound();
    
    // Set up new sound
    setSound({ url, playImmediate: false });
  };

  // Cleanup sound instance on component unmount
  useEffect(() => {
    return () => {
      if (soundRef.current) {
        try {
          soundRef.current.release();
          soundRef.current?.stop();
        } catch (error) {
          console.warn('Error during sound cleanup:', error);
        } finally {
          soundRef.current = null;
        }
      }
    };
  }, []);

  return [setSound, playSound, stopSound, toggleSound, isPlaying, forceStopSound, isSoundReady, reSetupSound];
}

export default useSound;
