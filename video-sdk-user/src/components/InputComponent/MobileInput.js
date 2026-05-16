import {
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import React from 'react';
import COLORS from '../../constants/Colors';
import CountryPicker from 'rn-country-picker';
import FONTS from '../../constants/Fonts';
import IMAGES from '../../constants/Images';

const MobileInput = ({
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
  consultation
}) => {
  return (
    <View style={[mystyles.container, containerStyle]}>
      <CountryPicker
        disable={true}
        animationType={'slide'}
        language="en"
        containerStyle={mystyles.pickerStyle}
        pickerTitleStyle={mystyles.pickerTitleStyle}
        dropDownImageStyle={{ height: 6, width: 11, resizeMode: 'contain' }}
        dropDownImage={IMAGES.DOWN_ICON}
        selectedCountryTextStyle={[
          mystyles.selectedCountryTextStyle,
          selectedCountryTextStyle,
        ]}
        countryNameTextStyle={mystyles.countryNameTextStyle}
        // pickerTitle={"Country Picker"}
        searchBarPlaceHolder={'Search'}
        countryFlagStyle={{ height: 20, width: 28 }}
        hideCountryFlag={false}
        hideCountryCode={false}
        searchBarStyle={mystyles.searchBarStyle}
        countryCode={countryCode}
        selectedValue={selectedValue}
      />
      {!consultation &&
        <View style={[mystyles.verticalLine, verticalLineStyle]}></View>}
      <TextInput
        placeholder={placeholder}
        keyboardType='number-pad'
        style={[mystyles.inputStyle, textStyle]}
        value={value}
        autoFocus={autoFocus}
        maxLength={maxLength}
        placeholderTextColor={
          placeholderTextColor ? placeholderTextColor : COLORS.BLACK
        }
        autoFocusFilter={true}
        secureTextEntry={password}
        onFocus={onFocus}
        isFocused={isFocused}
        editable={editable}
        onSubmitEditing={onSubmitEditing}
        onChangeText={(text) => onChangeText(text.replace(/[^0-9]/g, ''))}
      />
    </View>
  );
};
const mystyles = StyleSheet.create({
  container: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#4A4A4A80',
    marginTop: 5,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: Platform.OS === 'ios' ? 5 : 0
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
    padding: 5,
  },
  selectedCountryTextStyle: {
    color: COLORS.TUNDORA,
    fontSize: 18,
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
    padding: 9
  },
  verticalLine: {
    height: 35,
    width: 0.5,
    backgroundColor: '#8F8F8F',
    marginRight: 10
  },
  inputStyle: {
    fontSize: 16,
    fontFamily: FONTS.FONT_REGULAR,
    color: COLORS.GRAY_29,
    flex: 1
  }
});

export default MobileInput;
