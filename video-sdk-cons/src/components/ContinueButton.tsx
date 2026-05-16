import {View, Text, TouchableOpacity, Platform} from 'react-native';
import React from 'react';
import FONTS from '../constants/Fonts';
import {calculateHeight} from '../constants/Dimensions';

const ContinueButton = ({
  containerStyle,
  onPress,
  disabled,
}: {
  containerStyle?: any;
  onPress?: any;
  disabled?: boolean;
}) => {
  return (
    <View>
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        style={[
          {
            backgroundColor: '#CD2F38',
            marginHorizontal: 24,
            borderRadius: 12,
            marginBottom: 26,
            marginTop: 9,
          },
          containerStyle,
        ]}>
        <Text
          style={{
            fontSize: 20,
            textAlign: 'center',
            fontFamily: FONTS.FONT_REGULAR,
            color: '#FFF',
            paddingVertical:
              Platform.OS == 'android'
                ? calculateHeight(0.7)
                : calculateHeight(2),
          }}>
          Continue
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default ContinueButton;
