import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { COLORS } from '../../../utils/constant';

const AudioMeter = ({ level = -35, isActive = true }) => {
    const [bars] = useState(() => Array(8).fill(0).map(() => new Animated.Value(0)));
    const prevLevelRef = useRef(level);

    // Convert dB to a 0-1 scale with unique sensitivity
    const normalizeLevel = (dB) => {
        // Ensure dB is between -60 and 0 for better range
        const clampedDB = Math.max(-60, Math.min(0, dB));
        // Convert to 0-1 scale, where 0 is 1 and -60 is 0
        const normalized = (clampedDB + 60) / 60;
        // Apply unique curve for special effect
        return Math.pow(normalized, 0.7);
    };

    useEffect(() => {
        if (!isActive) {
            // Reset all bars when inactive
            bars.forEach(bar => {
                Animated.timing(bar, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: false,
                }).start();
            });
            return;
        }

        const normalizedLevel = normalizeLevel(level);
        
        // Create unique animation pattern
        bars.forEach((bar, index) => {
            // Create a special pattern that feels different
            const baseValue = normalizedLevel;
            
            // Add some variation based on bar position
            const positionFactor = (index + 1) / bars.length;
            let barValue = baseValue * positionFactor;
            
            // Create a pulsing effect for recording
            if (isActive && normalizedLevel > 0.1) {
                barValue = Math.max(barValue, 0.3);
            }
            
            // Add a slight delay based on bar position for unique effect
            const delay = index * 15;
            
            setTimeout(() => {
                Animated.spring(bar, {
                    toValue: barValue,
                    useNativeDriver: false,
                    bounciness: 0.2,
                    speed: 8,
                }).start();
            }, delay);
        });

        prevLevelRef.current = level;
    }, [level, isActive]);

    return (
        <View style={styles.container}>
            {bars.map((bar, index) => (
                <Animated.View
                    key={index}
                    style={[
                        styles.bar,
                        {
                            backgroundColor: bar.interpolate({
                                inputRange: [0, 0.5, 1],
                                outputRange: ['#3A3A3A', '#FF6B35', COLORS.primary],
                            }),
                            height: bar.interpolate({
                                inputRange: [0, 1],
                                outputRange: [8, 45],
                            }),
                            opacity: bar.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.3, 1],
                            }),
                            transform: [{
                                scaleY: bar.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.1, 1],
                                })
                            }]
                        },
                    ]}
                />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 35,
        width: 60,
        gap: 3,
        paddingHorizontal: 2,
    },
    bar: {
        width: 5,
        borderRadius: 3,
        backgroundColor: '#3A3A3A',
    },
});

export default AudioMeter; 