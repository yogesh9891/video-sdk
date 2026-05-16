import React from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';

export const LowInternetWarning = ({ 
  show, 
  connectionQuality, 
  networkType 
}) => {
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (show) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [show]);

  if (!show) return null;

  const getWarningMessage = () => {
    if (networkType === 'cellular') {
      return 'Poor network connection. Video quality reduced.';
    }
    // Map ConnectionQuality enum to check
    const isVeryPoor = connectionQuality === 3; // ConnectionQuality.VeryPoor
    if (isVeryPoor) {
      return 'Very poor connection. Consider switching to audio-only.';
    }
    return 'Low internet connectivity detected.';
  };

  return (
    <Animated.View 
      style={[styles.container, { opacity: fadeAnim }]}
    >
      <Text style={styles.warningText}>
        ⚠️ {getWarningMessage()}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(255, 68, 68, 0.9)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    zIndex: 1000,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  warningText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});

