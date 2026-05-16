import React, {MutableRefObject, ReactNode} from 'react';
import {View, StyleSheet, TextInput, TextStyle, ViewStyle, Platform} from 'react-native';
import MaterialCommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';
import FONTS from '../constants/Fonts';
import {TextInputProps} from 'react-native';

type props = {
  placeholder?: string;
  placeholderColor?: string;
  icon?: string;
  extraComponent?: ReactNode;
  button?: boolean;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  mutateValue?: MutableRefObject<string>;
  defaultValue?: string;
  noTextInput?: boolean;
  props?: TextInputProps;
};

const TaskField = ({
  placeholder,
  placeholderColor,
  icon,
  extraComponent,
  button,
  containerStyle,
  inputStyle,
  mutateValue,
  defaultValue,
  noTextInput,
  ...props
}: props) => {
  return (
    <View style={[styles.container, containerStyle]}>
      {!noTextInput && (
        <TextInput
          style={[styles.textInput, inputStyle]}
          placeholder={placeholder}
          placeholderTextColor={
            button
              ? placeholderColor
                ? placeholderColor
                : '#4A4A4A'
              : undefined
          }
          editable={!button}
          onChangeText={value =>
            mutateValue ? (mutateValue.current = value) : null
          }
          defaultValue={defaultValue}
          {...props}
        />
      )}
      {extraComponent && extraComponent}
      {icon && <MaterialCommunityIcon name={icon} style={styles.icon} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(244, 244, 244, 0.50);',
    marginHorizontal: calculateWidth(5),
    marginVertical: calculateHeight(1.5),
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(74, 74, 74, 0.30)',
    paddingVertical: Platform.OS == 'ios' ? calculateHeight(1.5) : undefined
  },
  textInput: {
    flex: 1,
    color: '#4A4A4A',
    marginHorizontal: calculateWidth(3),
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 15,
    marginTop: calculateHeight(0.5),
  },
  icon: {
    color: '#FF7272',
    fontSize: 20,
    marginRight: calculateWidth(3),
  },
});

export default TaskField;
