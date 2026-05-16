import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { COLORS } from '../../../utils/constants';

const AudioMeter = ({ level = -35, isActive = true }) => {
    const [bars] = useState(() => Array(10).fill(0).map(() => new Animated.Value(0)));
    const prevLevelRef = useRef(level);

    // Convert dB to a 0-1 scale optimized for -2 to -35 dB range
    const normalizeLevel = (dB) => {
        // Ensure dB is between -35 and -2
        const clampedDB = Math.max(-35, Math.min(-2, dB));
        // Convert to 0-1 scale, where -2 is 1 and -35 is 0
        return (clampedDB + 35) / 33;
    };

    useEffect(() => {
        if (!isActive) {
            // Reset all bars when inactive
            bars.forEach(bar => {
                Animated.timing(bar, {
                    toValue: 0,
                    duration: 100,
                    useNativeDriver: false,
                }).start();
            });
            return;
        }

        const normalizedLevel = normalizeLevel(level);
        
        // Animate each bar with progressive thresholds
        bars.forEach((bar, index) => {
            // Create progressive thresholds with overlap
            const startThreshold = index / 10;
            const endThreshold = (index + 2) / 10;
            
            // Calculate bar value based on position within thresholds
            let barValue = 0;
            if (normalizedLevel >= startThreshold) {
                if (normalizedLevel >= endThreshold) {
                    barValue = 1;
                } else {
                    barValue = (normalizedLevel - startThreshold) / (endThreshold - startThreshold);
                }
            }
            
            // Add a slight delay based on bar position for a wave effect
            const delay = index * 10;
            
            setTimeout(() => {
                Animated.spring(bar, {
                    toValue: barValue,
                    useNativeDriver: false,
                    bounciness: 0,
                    speed: 12,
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
                                inputRange: [0, 1],
                                outputRange: ['#3A3A3A', COLORS.primary],
                            }),
                            height: bar.interpolate({
                                inputRange: [0, 1],
                                outputRange: [4, 20],
                            }),
                            opacity: bar.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.5, 1],
                            }),
                            transform: [{
                                scaleY: bar.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.2, 1],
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
        height: 22,
        width: 60,
        gap: 2,
        paddingHorizontal: 2,
    },
    bar: {
        width: 4,
        borderRadius: 2,
        backgroundColor: '#3A3A3A',
    },
});

export default AudioMeter; 