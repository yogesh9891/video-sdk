import Sound from "react-native-sound";
import Toast from 'react-native-toast-message'
import { Platform } from 'react-native';
import { WEBSITE_URL } from "../constants";

// Enable playback in silence mode for iOS
Sound.setCategory('Playback');

// iOS-specific audio session configuration
if (Platform.OS === 'ios') {
    // Configure audio session for iOS
    Sound.setMode('Default');
    // Enable mixing with other audio (like system sounds)
    Sound.setCategory('Playback', true);
}

export function showToast(message) {
    // Handle both string messages and object messages
    if (typeof message === 'string') {
        Toast.show({
            type: 'info',
            text1: message,
        });
    } else if (typeof message === 'object' && message.text1) {
        // Handle object format like {type: 'error', text1: 'message'}
        Toast.show({
            type: message.type || 'info',
            text1: message.text1,
            text2: message.text2,
        });
    } else {
        // Fallback for any other format
        Toast.show({
            type: 'info',
            text1: String(message),
        });
    }
}


export function calculateRatings(input) {
    let totalRatings = 0;
    let weightedSum = 0;

    // Iterate through each rating (key) and its corresponding frequency (value)
    for (let rating in input) {
        if (input.hasOwnProperty(rating)) {
            let count = input[rating];
            totalRatings += count;                  // Add to total ratings count
            weightedSum += count * parseInt(rating); // Multiply rating by its frequency and add to weighted sum
        }
    }

    // Calculate the weighted average (Outcome in 5 scale)
    let outcomeIn5 = weightedSum / totalRatings;

    // Round the outcome to the nearest 0.5
    outcomeIn5 = Math.round(outcomeIn5 * 2) / 2;

    // Return the result as an object
    return {
        total: totalRatings,
        outComeIn5: parseFloat(outcomeIn5).toFixed(2) // No need to convert, it's already in the desired format
    };
}


export const getFormattedDate = (date) => {
    const inputDate = new Date(date);
    const today = new Date();
    const time = inputDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

    if (
        inputDate.getDate() === today.getDate() &&
        inputDate.getMonth() === today.getMonth() &&
        inputDate.getFullYear() === today.getFullYear()
    ) {
        return time;
    } else {
        return `${time}, ${inputDate.getMonth() + 1}/${inputDate.getDate()}/${String(inputDate.getFullYear()).slice(-2)}`;
    }
}

// iOS-specific sound loading function with better error handling
const loadSoundForIOS = (url, callback) => {

    // First, ensure audio session is properly configured
    Sound.setCategory('Playback', true);
    Sound.setMode('Default');

    const approaches = [
        // Approach 1: Just the filename without extension (most common for iOS)
        () => {
            const filename = url.split('/').pop().replace('.mp3', '');
            return new Sound(filename, Sound.MAIN_BUNDLE, callback);
        },
        // Approach 2: With extension
        () => {
            const filename = url.split('/').pop();
            return new Sound(filename, Sound.MAIN_BUNDLE, callback);
        },
        // Approach 3: Full path without extension
        () => {
            const pathWithoutExt = url.replace('.mp3', '');
            return new Sound(pathWithoutExt, Sound.MAIN_BUNDLE, callback);
        },
        // Approach 4: Full path with extension
        () => {
            return new Sound(url, Sound.MAIN_BUNDLE, callback);
        }
    ];

    let currentApproach = 0;
    let currentSound = null;

    const tryNextApproach = (error) => {
        // Release previous sound if exists
        if (currentSound) {
            currentSound.release();
            currentSound = null;
        }

        if (currentApproach < approaches.length - 1) {
            currentApproach++;

            try {
                currentSound = approaches[currentApproach]();
            } catch (err) {
                tryNextApproach(err);
            }
        } else {
            callback(error || new Error('All sound loading approaches failed'));
        }
    };

    // Start with first approach
    try {
        currentSound = approaches[0]();
    } catch (err) {
        tryNextApproach(err);
    }
};

export async function playSound(url) {
    try {
        if (Platform.OS === 'ios') {
            // Use iOS-specific loading with better error handling
            loadSoundForIOS(url, (error, sound) => {
                if (error) {
                    console.error('Failed to load sound on iOS:', error);
                    // Try to play a system sound as fallback
                    const systemSound = new Sound('default', Sound.MAIN_BUNDLE, (sysError) => {
                        if (sysError) {
                            console.error('Even system sound failed:', sysError);
                        } else {
                            playSoundInstance(systemSound);
                        }
                    });
                    return;
                }
                playSoundInstance(sound);
            });
        } else {
            // Android approach
            const sound = new Sound(url, Sound.MAIN_BUNDLE, error => {
                if (error) {
                    return;
                }
                playSoundInstance(sound);
            });
        }
    } catch (error) {
        console.error(`Error playing sound ${url}:`, error);
    }
}

function playSoundInstance(sound) {
    // Set volume and play
    sound.setVolume(1.0);
    sound.play((success) => {
        // Release the sound object to free memory
        sound.release();
    });
}

// Alternative simpler approach for iOS sound playing
export const playSoundSimple = (url) => {
    if (Platform.OS === 'ios') {
        // Try the most common iOS approach first
        const soundName = url.replace('.mp3', '');

        const sound = new Sound(soundName, Sound.MAIN_BUNDLE, (error) => {
            if (error) {
                const soundWithExt = new Sound(url, Sound.MAIN_BUNDLE, (extError) => {
                    if (extError) {
                        // Try system sound as fallback
                        const systemSound = new Sound('default', Sound.MAIN_BUNDLE, (sysError) => {
                            if (sysError) {
                                console.error('iOS: Even system sound failed:', sysError);
                                return;
                            }
                            playSoundInstance(systemSound);
                        });
                        return;
                    }
                    playSoundInstance(soundWithExt);
                });
            } else {
                playSoundInstance(sound);
            }
        });
    }
};

// Test function to verify sound loading on iOS
export const testSoundLoading = () => {
    if (Platform.OS === 'ios') {
        // Test with different approaches
        const testApproaches = [
            'notification',
            'notification.mp3',
            'notification.mp3',
            'notification'
        ];

        testApproaches.forEach((approach, index) => {
            const testSound = new Sound(approach, Sound.MAIN_BUNDLE, (error) => {
                if (!error) {
                    testSound.release();
                }
            });
        });
    }
};

// Test if we can play any system sounds on iOS
export const testSystemSounds = () => {
    if (Platform.OS === 'ios') {
        // Try to play a system sound
        const systemSound = new Sound('default', Sound.MAIN_BUNDLE, (error) => {
            if (!error) {
                systemSound.setVolume(0.5);
                systemSound.play((success) => {
                    systemSound.release();
                });
            }
        });
    }
};

// Comprehensive test function to debug iOS sound loading
export const debugSoundLoading = () => {
    if (Platform.OS === 'ios') {
        // Test different sound names
        const testSounds = [
            'notification',
            'notification.mp3',
            'default',
            'system'
        ];

        testSounds.forEach((soundName, index) => {
            const testSound = new Sound(soundName, Sound.MAIN_BUNDLE, (error) => {
                if (!error) {
                    // Try to play it briefly
                    testSound.setVolume(0.1); // Low volume for testing
                    testSound.play((success) => {
                        testSound.release();
                    });
                }
            });
        });
    }
};

export function stopSessionStartSound() {
    try {
        if (global.stopSessionStartSound) {
            global.stopSessionStartSound();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error stopping session start sound:', error);
        return false;
    }
}


export const getKundaliURL = (_form) => {
    if (!_form) return `${WEBSITE_URL}/kundali`;

    // Defensive: check for required fields
    const {
        firstName = '',
        lastName = '',
        dateOfBirth = '',
        timeOfBirth = '',
        placeLatLong = {},
        gender = '',
        placeOfBirth = ''
    } = _form;

    // Defensive: check for date and time format
    const [year, month, day] = (dateOfBirth || '').split('-');
    let [hour, min] = (timeOfBirth || '').split(':');
    // Remove AM/PM if present and convert to 24h if needed
    let sec = '00';
    if (min && min.includes(' ')) {
        // e.g. "03 AM"
        [min,] = min.split(' ');
    }
    if (timeOfBirth && timeOfBirth.toLowerCase().includes('am') || timeOfBirth.toLowerCase().includes('pm')) {
        // If time is in 12h format with AM/PM
        let [h, m] = timeOfBirth.split(':');
        let [mm, ampm] = m.split(/[\s ]+/); // handles normal and unicode space
        let hNum = parseInt(h, 10);
        if (ampm && ampm.toLowerCase().includes('pm') && hNum < 12) hNum += 12;
        if (ampm && ampm.toLowerCase().includes('am') && hNum === 12) hNum = 0;
        hour = hNum.toString().padStart(2, '0');
        min = mm.padStart(2, '0');
    }
    // Defensive: fallback if split fails
    const lat = placeLatLong.lat || '';
    const lon = placeLatLong.long || '';

    // Encode URI components
    const name = encodeURIComponent(`${firstName} ${lastName} User`);
    const location_label = encodeURIComponent(placeOfBirth);

    return `${WEBSITE_URL}/tools/kundali?name=${name}&day=${day || ''}&month=${month || ''}&year=${year || ''}&hour=${hour || ''}&min=${min || ''}&sec=${sec}&lat=${lat}&lon=${lon}&gender=${encodeURIComponent(gender)}&tzone=5.5&location_label=${location_label}`;
}

export function showLogs(message, key = '') {
    if (__DEV__) {
        // Logging removed
    }
}

const getPersonalYear = (date, month, year) => {
    const dayNumbers = [1, 2, 9, 5, 3, 6, 8]; // Sunday to Saturday
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();

    // Parse birth values
    const birthDate = parseInt(date);
    const birthMonth = parseInt(month);

    // Determine year to use based on whether birthday has passed
    const birthdayThisYear = new Date(currentYear, birthMonth - 1, birthDate);
    const yearToUse = currentDate >= birthdayThisYear ? currentYear : currentYear - 1;

    // Calculate sum: Date + Month + Year + Day Number (if leap year)
    let sum = birthDate + birthMonth + yearToUse;
    if ((currentYear % 4 === 0 && currentYear % 100 !== 0) || (currentYear % 400 === 0)) {
        sum += dayNumbers[currentDate.getDay()];
    }

    // Reduce to single digit
    const sumToSingleDigit = n => n < 10 ? n : sumToSingleDigit([...n.toString()].reduce((a, b) => a + +b, 0));
    return sumToSingleDigit(sum);
}


export const destinyPersonality = (dateStr) => {
    let date = "01", month = "01", year = "0000";

    const sumToSingleDigit = n => n < 10 ? n : sumToSingleDigit([...n.toString()].reduce((a, b) => a + +b, 0));

    if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        const parts = dateStr.split("-");
        year = parts[0];
        month = parts[1];
        date = parts[2];
    }

    const personality = parseInt(date[0]) + parseInt(date[1]);
    const destiny =
        parseInt(month[0]) +
        parseInt(month[1]) +
        parseInt(personality) +
        parseInt(year[0]) +
        parseInt(year[1]) +
        parseInt(year[2]) +
        parseInt(year[3]);

    // Calculate Personal Year (birth month + birth day + current year)
    const currentYear = new Date().getFullYear();
    const personalYear = getPersonalYear(date, month, year);

    // personal year : 
    return {
        personalYear: personalYear,
        personality: sumToSingleDigit(personality),
        destiny: sumToSingleDigit(destiny)
    };
}; 