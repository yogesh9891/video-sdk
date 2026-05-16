import React, { MutableRefObject, useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Platform,
  TouchableOpacity,
} from 'react-native';
import CountryPicker from 'rn-country-picker';
import FONTS from '../constants/Fonts';
import {  calculateWidth } from '../constants/Dimensions';

interface MobileInputProps {
  inputRef?: MutableRefObject<TextInput | null>;
  placeholder?: string;
  value?: string;
  textStyle?: any;
  containerStyle?: any;
  password?: boolean;
  onFocus?: () => void;
  isFocused?: boolean;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
  onChangeText?: (text: string) => void;
  maxLength?: number;
  selectedValue?: any;
  countryCode?: string;
  selectedCountryTextStyle?: any;
  verticalLineStyle?: any;
  placeholderTextColor?: string;
  disable?: boolean;
  editable?: boolean;
  roundFlag?: boolean;
}

const MobileInputContinue: React.FC<MobileInputProps> = ({
  inputRef,
  placeholder,
  value,
  textStyle,
  containerStyle,
  password,
  onFocus,
  isFocused,
  autoFocus,
  onSubmitEditing,
  onChangeText,
  maxLength,
  selectedValue,
  countryCode,
  selectedCountryTextStyle,
  verticalLineStyle,
  placeholderTextColor,
  disable,
  editable,
  roundFlag,
}) => {
  const [isInputFocused, setIsInputFocused] = useState(false);

  const handleContainerPress = () => {
    if (inputRef?.current) {
      inputRef.current.focus();
    }
  };

  const handleInputFocus = () => {
    setIsInputFocused(true);
    onFocus?.();
  };

  const handleInputBlur = () => {
    setIsInputFocused(false);
  };

  return (
    <TouchableOpacity 
      style={[mystyles.container, containerStyle]}
      onPress={handleContainerPress}
      activeOpacity={0.8}
      disabled={!editable}
    >
      <CountryPicker
        {...{
          disable: true,
          animationType: 'slide',
          language: "en",
          pickerTitleStyle: mystyles.pickerTitleStyle,
          dropDownImageStyle: { height: 6, width: 13, resizeMode: 'contain' },
          selectedCountryTextStyle: selectedCountryTextStyle ? { ...mystyles.selectedCountryTextStyle, ...selectedCountryTextStyle } : mystyles.selectedCountryTextStyle,
          countryNameTextStyle: mystyles.countryNameTextStyle,
          searchBarPlaceHolder: 'Search',
          countryFlagStyle: {},
          hideCountryFlag: false,
          hideCountryCode: false,
          searchBarStyle: mystyles.searchBarStyle,
          countryCode: countryCode,
          selectedValue: selectedValue || '91'
        } as any}
      />
      <View style={[mystyles.verticalLine, verticalLineStyle]}></View>
      <TextInput
        ref={inputRef as any}
        placeholder={placeholder}
        keyboardType="number-pad"
        style={[mystyles.inputStyle, textStyle]}
        value={value}
        autoFocus={autoFocus}
        maxLength={maxLength}
        placeholderTextColor={
          placeholderTextColor ? placeholderTextColor : '#0A0A0A'
        }
        secureTextEntry={password || false}
        onFocus={handleInputFocus}
        onBlur={handleInputBlur}
        editable={editable}
        onSubmitEditing={onSubmitEditing}
        onChangeText={value => (onChangeText ? (!isNaN(Number(value)) && onChangeText(value)) : undefined)}
      />
    </TouchableOpacity>
  );
};

const mystyles = StyleSheet.create({
  container: {
    width: calculateWidth(80),
    borderWidth: Platform.OS === 'ios' ? 0 : 1,
    borderColor: Platform.OS === 'ios' ? 'transparent' : '#4A4A4A80',
    flexDirection: 'row',
    borderRadius: Platform.OS === 'ios' ? 16 : 12,
    paddingHorizontal: Platform.OS === 'ios' ? 12 : 8,
    paddingVertical: Platform.OS === 'ios' ? 10 : 5,
    backgroundColor: 'white',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.07,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  titleText: {
    color: '#000',
    fontSize: 25,
    marginBottom: 25,
    fontWeight: 'bold',
  },
  pickerTitleStyle: {
    justifyContent: 'center',
    flexDirection: 'row',
    alignSelf: 'center',
    fontWeight: 'bold',
  },
  pickerStyle: {
    alignItems: 'center',
    padding: Platform.OS === 'ios' ? 8 : 5,
    backgroundColor: 'white',
    borderWidth: 0,
    borderColor: 'transparent',
  },
  selectedCountryTextStyle: {
    color: '#4E4E4E',
    // fontSize: 18,
    fontFamily: FONTS.FONT_REGULAR,
    marginLeft: 5,
  },

  countryNameTextStyle: {
    paddingLeft: 10,
    color: '#000',
    textAlign: 'right',
  },

  searchBarStyle: {
    flex: 1,
    // borderWidth:1,
    backgroundColor: '#E4E4E4',
    height: 36,
    borderRadius: 73,
    padding: 9,
  },
  verticalLine: {
    height: '100%',
    width: 0.5,
    backgroundColor: Platform.OS === 'ios' ? '#E0E0E0' : '#8F8F8F',
    marginRight: 10,
  },
  inputStyle: {
    flex: 1,
    fontSize: 16,
    fontFamily: FONTS.FONT_REGULAR,
    color: '#4A4A4A',
  },
});

export default MobileInputContinue;
