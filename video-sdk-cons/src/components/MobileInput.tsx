import React from 'react';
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
// import COLORS from '../../constants/Colors';
import CountryPicker from 'rn-country-picker';
import FONTS from '../constants/Fonts';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';
// import IMAGES from '../constants/Images';

interface MobileInputProps {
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
  error?: boolean;
}

const MobileInput: React.FC<MobileInputProps> = ({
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
  error,
}) => {
  return (
    <>
      <Text
        style={{
          color: '#4A4A4A',
          marginLeft: calculateWidth(6),
          fontSize: 16,
          marginTop: calculateHeight(3),
          marginBottom: calculateHeight(0.8),
        }}>
        Mobile Number*
      </Text>
      <View style={[mystyles.container, containerStyle]}>
        <View
          style={{
            borderWidth: 0.4,
            borderRadius: 8,
            borderColor: '$4A4A4A',
            // marginTop: responsiveHeight(3.5),
            height:
              Platform.OS == 'android'
                ? responsiveHeight(5.5)
                : calculateHeight(5),
            marginLeft: responsiveWidth(6),
            justifyContent: 'center',
            alignItems: 'center',
          }}>
          <CountryPicker
            disable={disable || false}
            animationType={'slide'}
            language="en"
            containerStyle={mystyles.pickerStyle}
            pickerTitleStyle={mystyles.pickerTitleStyle}
            dropDownImageStyle={{height: 6, width: 11, resizeMode: 'contain'}}
            dropDownImage={require('../assets/icons/downIcon.png')}
            selectedCountryTextStyle={[
              mystyles.selectedCountryTextStyle,
              selectedCountryTextStyle,
            ]}
            countryNameTextStyle={mystyles.countryNameTextStyle}
            // pickerTitle={"Country Picker"}
            searchBarPlaceHolder={'Search'}
            countryFlagStyle={{height: 28, width: 28, borderRadius: 14}}
            hideCountryFlag={false}
            hideCountryCode={false}
            searchBarStyle={mystyles.searchBarStyle}
            countryCode={countryCode}
            selectedValue={selectedValue}
          />
        </View>
        {/* <View style={[mystyles.verticalLine, verticalLineStyle]}></View> */}
        <View
          style={{
            borderWidth: 0.4,
            flex: 1,
            // marginTop: responsiveHeight(3.5),
            borderColor: '4A4A4A',
            marginLeft: responsiveWidth(3.5),
            borderRadius: 8,
            marginRight: responsiveWidth(6),
            height:
              Platform.OS == 'android'
                ? responsiveHeight(5.5)
                : calculateHeight(5),
          }}>
          <TextInput
            placeholder={placeholder}
            keyboardType="number-pad"
            style={[mystyles.inputStyle, textStyle]}
            value={value}
            autoFocus={autoFocus}
            maxLength={maxLength}
            placeholderTextColor={
              placeholderTextColor ? placeholderTextColor : '#0A0A0A'
            }
            autoFocusFilter={true}
            secureTextEntry={password || false}
            onFocus={onFocus}
            isFocused={isFocused}
            editable={editable}
            onSubmitEditing={onSubmitEditing}
            onChangeText={onChangeText}
          />
        </View>
      </View>
      {error && <Text style={mystyles.error}>Enter Valid Mobile Number</Text>}
    </>
  );
};

const mystyles = StyleSheet.create({
  container: {
    // borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#4A4A4A80',
    borderRadius: 12,
    // padding: 8,
    // paddingVertical: Platform.OS === 'ios' ? 5 : 0,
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
    paddingVertical: responsiveHeight(1),
  },
  selectedCountryTextStyle: {
    color: '#4e4e4e',
    fontSize: responsiveFontSize(2),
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
    height: 35,
    width: 0.5,
    backgroundColor: '#8F8F8F',
    marginRight: 10,
  },
  inputStyle: {
    fontSize: 16,
    fontFamily: FONTS.FONT_REGULAR_ROBOTO,
    color: '#4a4a4a',
    flex: 1,
    paddingLeft: calculateWidth(3),
  },
  error: {
    color: 'red',
    marginLeft: '6%',
    marginTop: calculateHeight(1),
  },
});

export default MobileInput;
