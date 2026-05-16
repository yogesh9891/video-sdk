import { View, Text, TextInput, Image, TouchableOpacity, Platform } from 'react-native';
import React from 'react';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { calculateWidth } from '../constants/Dimensions';
import FONTS from '../constants/Fonts';

const CustomButton = ({
  value,
  src,
  onPress,
  containerStyle,
  disableBack,
}: {
  value?: string;
  src: any;
  onPress?: any;
  containerStyle?: any;
  disableBack?: boolean;
}) => {
  return (
    <TouchableOpacity
      style={{
        // borderWidth: 0.5,
        ...Platform.select({
          ios: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.10,
            shadowRadius: 1.5,
          },
          android: {
            elevation: 2,
          }
        }),
        backgroundColor: '#fff',
        marginHorizontal: responsiveWidth(5),
        marginTop: responsiveHeight(2.5),
        borderColor: '4A4A4A',
        borderRadius: 12,
      }}
      onPress={onPress}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Image
            source={src ? src : null}
            style={[{ tintColor: 'black' }, containerStyle]}
            resizeMode="contain"
          />
          <Text
            style={{
              marginLeft: 7,
              color: '#4A4A4A',
              fontSize: responsiveFontSize(2),
              fontWeight: '500',
              paddingBottom: responsiveHeight(1.4),
              paddingTop: responsiveHeight(1.4),
            }}>
            {value}
          </Text>
        </View>
        <MaterialCommunityIcons
          name="arrow-right"
          style={{
            color: '#000',
            fontSize: 25,
            marginRight: calculateWidth(2.5),
          }}
        />
        {/* <Image
          source={require('../assets/icons/rightArrow.png')}
          style={{
            width: 18,
            height: 16,
            tintColor: '#4A4A4A',
            marginRight: responsiveWidth(3),
          }}
        /> */}
      </View>
    </TouchableOpacity>
  );
};

export default CustomButton;
