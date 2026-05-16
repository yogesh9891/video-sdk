import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ConnectionQuality } from '@livekit/react-native';

export const ConnectionQualityIndicator = ({ quality }) => {
  const getQualityInfo = () => {
    // Map ConnectionQuality enum values
    if (quality === 0) { // ConnectionQuality.Excellent
      return { color: '#00FF00', text: 'Excellent', icon: '🟢' };
    } else if (quality === 1) { // ConnectionQuality.Good
      return { color: '#90EE90', text: 'Good', icon: '🟡' };
    } else if (quality === 2) { // ConnectionQuality.Poor
      return { color: '#FFA500', text: 'Poor', icon: '🟠' };
    } else if (quality === 3) { // ConnectionQuality.VeryPoor
      return { color: '#FF4444', text: 'Very Poor', icon: '🔴' };
    } else {
      return { color: '#888', text: 'Unknown', icon: '⚪' };
    }
  };

  const qualityInfo = getQualityInfo();

  return (
    <View style={[styles.container, { backgroundColor: qualityInfo.color + '20' }]}>
      <Text style={styles.icon}>{qualityInfo.icon}</Text>
      <Text style={[styles.text, { color: qualityInfo.color }]}>
        {qualityInfo.text}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginHorizontal: 8,
  },
  icon: {
    fontSize: 12,
    marginRight: 4,
  },
  text: {
    fontSize: 10,
    fontWeight: '600',
  },
});

