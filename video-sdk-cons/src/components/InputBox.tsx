import {View, Text, TextInput, StyleSheet, Platform} from 'react-native';
import React from 'react';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';

const InputBox = ({
  heading,
  value,
  setValue,
  contentStyle,
  inputBox,
  boxStyle,
  placeholder,
  clickHandler,
  maxLength,
  disabled,
  error,
  ...props
}: {
  heading: any;
  value?: string;
  setValue?: any;
  contentStyle?: any;
  inputBox?: boolean;
  boxStyle?: any;
  placeholder?: string;
  clickHandler?: () => void;
  maxLength?: number;
  disabled?: boolean;
  error?: boolean;
  inputProps: {};
}) => {
  return (
    <View style={{marginHorizontal: responsiveWidth(6)}}>
      <Text
        style={[
          {marginTop: responsiveHeight(2.5), fontSize: 16, color: '#4A4A4A'},
          contentStyle,
        ]}>
        {`${heading}`}
      </Text>
      {inputBox ? (
        <TextInput
          style={[
            {
              paddingLeft: calculateWidth(4),
              color: '#000',
              backgroundColor: 'white',
              borderWidth: 0.5,
              borderRadius: 8,
              marginTop: responsiveHeight(1),
              height:
                Platform.OS == 'android'
                  ? responsiveHeight(5.5)
                  : calculateHeight(5),
              borderColor: '#4A4A4A',
            },
            boxStyle,
          ]}
          placeholder={placeholder ? `${placeholder}` : ''}
          placeholderTextColor={'#4A4A4A80'}
          value={`${value}`}
          onPressIn={clickHandler}
          onChangeText={setValue}
          maxLength={maxLength}
          editable={!disabled}
          {...props}
        />
      ) : null}
      {error && (
        <Text style={styles.error}>
          Enter Valid{' '}
          {heading.charAt(heading.length - 1) == '*'
            ? heading.substring(0, heading.length - 1)
            : heading}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  error: {
    color: 'red',
    marginTop: calculateHeight(0.7),
  },
});

export default InputBox;
