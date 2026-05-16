import { View, Text, TouchableOpacity, TextStyle } from 'react-native';
import React, { useState } from 'react';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';

const Button = ({
  value,
  textColor,
  containerStyle,
  onPress,
  textStyle,
  disable
}: {
  value?: any;
  textColor?: any;
  containerStyle?: any;
  onPress?: any;
  textStyle?: TextStyle;
  disable?: boolean;
}) => {
  return (
    <TouchableOpacity
      disabled={disable}
      style={[
        {
          paddingTop: 11,
          paddingBottom: 11,
          backgroundColor: '#CD2F38',
          marginHorizontal: responsiveWidth(5),
          borderRadius: 30,
          marginBottom: responsiveHeight(2),
        },
        containerStyle,
      ]}
      onPress={onPress}>
      <Text
        style={[
          {
            color: `${textColor}`,
            fontSize: responsiveFontSize(2.2),
            textAlign: 'center',
          },
          textStyle,
        ]}>
        {value}
      </Text>
    </TouchableOpacity>
  );
};

export const MainButton = ({
  title,
  textColor,
  containerStyle,
  onPress,
  textStyle,
  disable
}: {
  title?: any;
  textColor?: any;
  containerStyle?: any;
  onPress?: any;
  textStyle?: TextStyle;
  disable?: boolean;
}) => {
  return (
    <TouchableOpacity
      disabled={disable}
      style={[
        {
          paddingTop: 11,
          paddingBottom: 11,
          backgroundColor: '#CD2F38',
          marginHorizontal: responsiveWidth(5),
          borderRadius: 30,
          marginBottom: responsiveHeight(2),
        },
        containerStyle,
      ]}
      onPress={onPress}>
      <Text
        style={[
          {
            color: `${textColor || '#fff'}`,
            fontSize: responsiveFontSize(2.2),
            textAlign: 'center',
          },
          textStyle,
        ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
};

export default Button;
