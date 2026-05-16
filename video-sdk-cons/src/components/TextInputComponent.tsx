import {View, Text, TextInput, ViewStyle} from 'react-native';
import React from 'react';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import FONTS from '../constants/Fonts';

const textInput = ({
  value,
  setValue,
  head,
  input,
  editable,
  style,
  ...props
}: {
  value?: string;
  setValue?: any;
  head: string;
  input?: any;
  editable?: boolean;
  style?: ViewStyle;
}) => {
  return (
    <View
      style={{
        marginHorizontal: responsiveWidth(5),
        marginTop: responsiveHeight(2),
      }}>
      <Text
        style={{
          fontFamily: FONTS.FONT_REGULAR,
          color: '#4A4A4A',
          fontSize: responsiveFontSize(2),
        }}>
        {head}
      </Text>
      <TextInput
        style={[
          {
            borderWidth: 0.5,
            color: '#000',
            backgroundColor: '#F4F4F4',
            borderColor: '#4A4A4A',
            borderRadius: 10,
            marginTop: responsiveHeight(1),
            fontSize: responsiveFontSize(2.1),
            paddingLeft: responsiveWidth(4),
            fontFamily: FONTS.FONT_REGULAR,
            height: 48,
          },
          {...style},
        ]}
        placeholder={input}
        editable={editable}
        placeholderTextColor={'#4A4A4A'}
        value={value}
        onChangeText={setValue}
        {...props}
      />
    </View>
  );
};

export default textInput;
