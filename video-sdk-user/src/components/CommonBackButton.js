import React from 'react';
import { Image, Platform, TouchableOpacity } from 'react-native';
import IMAGES from '../constants/Images';
import { goBack } from '../screens/_index';

/**
 * Common Back Button Component
 * Reusable back button that can be used across all screens
 * 
 * @param {Function} onPress - Custom onPress handler (optional)
 * @param {Object} style - Custom style for the button container (optional)
 * @param {Object} iconStyle - Custom style for the icon (optional)
 */
export default function CommonBackButton({ onPress, style, iconStyle }) {
  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      goBack();
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={[
        {
          marginLeft: 12,
        },
        style,
      ]}>
      <Image
        style={[
          {
            height: Platform.OS === 'ios' ? 44 : 45,
            width: Platform.OS === 'ios' ? 44 : 45,
          },
          iconStyle,
        ]}
        source={IMAGES.NEW_BACK_ICON}
        resizeMode="contain"
      />
    </TouchableOpacity>
  );
}

