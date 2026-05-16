import { useEffect, useState } from "react";
import { Image, Platform, StyleSheet, Text, View } from "react-native";
import COLORS from "../../constants/Colors";
import InAppReview from 'react-native-in-app-review';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Sound from "react-native-sound";
import IMAGES from "../../constants/Images";
import { getStoreURL } from "../../screens/splash";

// Sound management for stopping sounds
let currentSoundInstance = null;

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
export async function setValueInAsyncStorage(key, item) {
    try {
        await AsyncStorage.setItem(key, item);
        // Verify the value was stored
        const storedValue = await AsyncStorage.getItem(key);
        if (storedValue !== item) {
            console.error('Failed to store value correctly');
            return false;
        }
        return true;
    } catch (error) {
        console.error('Error storing value:', error);
        return false;
    }
}
export const TextTypingAnimation = ({ text, style }) => {
    const [displayText, setDisplayText] = useState('');
    const [currentIndex, setCurrentIndex] = useState(0);
    const [cursorOpacity, setCursorOpacity] = useState(1);

    // Cursor blinking effect
    useEffect(() => {
        const interval = setInterval(() => {
            setCursorOpacity(prev => prev === 1 ? 0 : 1);
        }, 500);
        return () => clearInterval(interval);
    }, []);

    // Typing animation
    useEffect(() => {
        if (currentIndex < text.length) {
            const timeout = setTimeout(() => {
                setDisplayText(prev => prev + text[currentIndex]);
                setCurrentIndex(prev => prev + 1);
            }, 50); // Faster typing speed for smoother effect

            return () => clearTimeout(timeout);
        }
    }, [currentIndex, text]);

    // Reset animation when text changes
    useEffect(() => {
        setDisplayText('');
        setCurrentIndex(0);
    }, [text]);

    return <Text style={styles.typingText}>
        {displayText}
        <Text style={[styles.cursor, { opacity: cursorOpacity }]}>|</Text>
    </Text>
};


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
export function showLog(...args) {
    console.log(...args);
}
export function showToast(message) {
    Toast.show({
        type: 'info',
        text1: message,
        position: 'bottom',
        visibilityTime: 2000,
    });
}

export async function getValueFromAsyncStorage(key) {
    try {
        const value = await AsyncStorage.getItem(key);
        if (!value) {
            // console.log(`No value found for key: ${key}`);
        }
        return value;
    } catch (error) {
        console.error(`Error retrieving value for key ${key}:`, error);
        return null;
    }
}

export async function removeValueFromAsyncStorage(key) {
    try {
        await AsyncStorage.removeItem(key);
        console.log(`Value removed for key: ${key}`);
    } catch (error) {
        console.error(`Error removing value for key ${key}:`, error);
    }
}



export async function playSound(url) {
    try {
        // Platform-specific sound file handling
        let soundPath;

        if (Platform.OS === 'ios') {
            // For iOS, use the filename without extension
            soundPath = url.replace('.mp3', '');
            console.log('iOS sound path:', soundPath);
        } else {
            // For Android, use the full path with extension
            soundPath = url;
        }

        const sound = new Sound(soundPath, Sound.MAIN_BUNDLE, error => {
            if (error) {
                console.log('Failed to load the sound with first approach:', error);

                // For iOS, if first approach fails, try with extension
                if (Platform.OS === 'ios') {
                    console.log('Trying fallback approach with extension');
                    const fallbackSound = new Sound(url, Sound.MAIN_BUNDLE, fallbackError => {
                        if (fallbackError) {
                            console.log('Failed to load the sound with fallback approach:', fallbackError);
                            // Try one more time with just the filename
                            const finalSound = new Sound('notification', Sound.MAIN_BUNDLE, finalError => {
                                if (finalError) {
                                    console.log('All sound loading attempts failed:', finalError);
                                    return;
                                }
                                playSoundInstance(finalSound);
                            });
                            return;
                        }
                        playSoundInstance(fallbackSound);
                    });
                }
                return;
            }

            playSoundInstance(sound);
        });
    } catch (error) {
        console.error(`Error playing sound ${url}:`, error);
    }
}

function playSoundInstance(sound) {
    // Stop any currently playing sound
    if (currentSoundInstance) {
        currentSoundInstance.stop();
        currentSoundInstance.release();
    }

    // Set the new sound instance
    currentSoundInstance = sound;

    // Set volume and play
    sound.setVolume(1.0);
    sound.play((success) => {
        if (success) {
            // console.log('Sound played successfully');
        } else {
            console.log('Sound playback failed');
        }
        // Release the sound object to free memory
        sound.release();
        currentSoundInstance = null;
    });
}

// Function to stop current sound
export function stopCurrentSound() {
    if (currentSoundInstance) {
        currentSoundInstance.stop();
        currentSoundInstance.release();
        currentSoundInstance = null;
        console.log('Current sound stopped');
    }
}

export const getFinalPrice = ({ userSeedInfo, actualPrice, offer }) => {
    const renderOfferPrice = (offerType, actualPrice) => {
        const _offer = offer?.find(e => e?.userType === offerType);
        const discountedPrice = (actualPrice * (100 - _offer?.couponDiscount)) / 100;
        return {
            isOffer: true,
            price: actualPrice,
            newPrice: discountedPrice,
            text: offerType
        };
    };

    const isFirst5MinFree = userSeedInfo?.consultancyAccessbilities?.isFirst5MinFree;
    const totalTaken = userSeedInfo?.totalConsultationTaken ?? 0;

    if (!isFirst5MinFree) {
        // No free 5 min, check for offers
        if (totalTaken === 0 && offer?.some(e => e?.userType === "NEWUSERS")) {
            return renderOfferPrice("NEWUSERS", actualPrice);
        }
        if (totalTaken > 0 && offer?.some(e => e?.userType === "LOYALUSERS")) {
            return renderOfferPrice("LOYALUSERS", actualPrice);
        }
        return {
            isOffer: false,
            price: actualPrice,
            newPrice: actualPrice,
            text: null
        };
    } else {
        // Free 5 min logic
        if ([0, 1].includes(totalTaken)) {
            if (totalTaken === 0) {
                return {
                    isOffer: true,
                    price: actualPrice,
                    newPrice: 1,
                    text: '1COIN/MIN'
                };
            }
            if (totalTaken === 1) {
                return {
                    isOffer: true,
                    price: actualPrice,
                    newPrice: 5,
                    text: '5COINS/MIN'
                };
            }
        } else {
            if (totalTaken === 0 && offer?.some(e => e?.userType === "NEWUSERS")) {
                return renderOfferPrice("NEWUSERS", actualPrice);
            }
            if (totalTaken > 0 && offer?.some(e => e?.userType === "LOYALUSERS")) {
                return renderOfferPrice("LOYALUSERS", actualPrice);
            }
            return {
                isOffer: false,
                price: actualPrice,
                newPrice: actualPrice,
                text: ''
            }
        }
    }
}

export const FinalPriceText = ({ isOffer, price, newPrice }) => {

    if (isOffer) {
        return (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
                <View style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#FFF0F0",
                    borderRadius: 8,
                    paddingHorizontal: 6,
                    paddingLeft: 9,
                    paddingVertical: 2,
                    marginRight: 4,
                }}>
                    <Text style={{
                        textDecorationLine: "line-through",
                        color: "#000",
                        fontSize: 13,
                        marginRight: 4,
                        fontWeight: "500"
                    }}>
                        {price}
                    </Text>
                </View>
                <Text style={{
                    fontWeight: "bold",
                    color: "#C92F38",
                    fontSize: 15,
                    marginRight: 2,
                }}>
                    {newPrice}
                </Text>
                <Image
                    source={IMAGES.VEDIC_COIN}
                    style={{
                        height: 14,
                        width: 14,
                        marginRight: 2,
                    }}
                    resizeMode="contain"
                />
                <Text style={{ fontSize: 12, color: "#888" }}>/min</Text>
            </View>
        );
    }
    return (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{
                fontWeight: "bold",
                color: "#222",
                fontSize: 15,
                marginRight: 2,
            }}>
                {price}
            </Text>
            <Image
                source={IMAGES.VEDIC_COIN}
                style={{
                    height: 14,
                    width: 14,
                    marginRight: 2,
                }}
                resizeMode="contain"
            />
            <Text style={{ fontSize: 12, color: "#888" }}>/min</Text>
        </View>
    );
}

export const QuickAppStoreReview = () => {
    return new Promise((resolve, reject) => {
        try {
            const isAvailable = InAppReview.isAvailable();
            if (isAvailable) {
                InAppReview.RequestInAppReview()
                    .then((hasFlowFinishedSuccessfully) => {
                        console.log('InAppReview in app review finished', hasFlowFinishedSuccessfully);
                        resolve(hasFlowFinishedSuccessfully);
                    })
                    .catch((error) => {
                        console.log('InAppReview error', error);
                        reject(error);
                    });
            } else {
                const storeUrl = getStoreURL();
                Linking.openURL(storeUrl)
                    .then(() => {
                        resolve(true);
                    })
                    .catch((err) => {
                        console.log('Error opening store:', err);
                        reject(err);
                    });
            }
        } catch (error) {
            console.log('Error requesting in-app review:', error);
            reject(error);
        }
    });
}


const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    timer: {
        fontWeight: '300',
        fontSize: 11,
        color: COLORS.BG_ONLINE_OFFLINES[2]
    },
    typingText: {
        fontSize: 16,
        textAlign: 'left',
        includeFontPadding: false,
        textAlignVertical: 'center',
        paddingBottom: 10, color: COLORS.BLACK
    },
    cursor: {
        color: COLORS.BLACK,
        fontWeight: 'bold',
    },
})