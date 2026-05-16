import { View, Text, TextInput, Image, TouchableOpacity } from 'react-native'
import React from 'react'
import { responsiveFontSize, responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions'
import FONTS from '../../constants/Fonts'
import IMAGES from '../../constants/Images'

const CustomButton = ({ value, src, containerStyle, textStyle, onPress }: { value: string, src: any, containerStyle?: any, textStyle?: any, onPress?: any }) => {
  return (
    <TouchableOpacity onPress={onPress}
      style={{
        borderWidth: 0.5,
        // marginHorizontal:responsiveWidth(5),
        marginTop: responsiveHeight(2.5), borderColor: '4A4A4A', borderRadius: 12
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {src && <Image source={src} style={[{ tintColor: 'black' }, containerStyle]} resizeMode='contain' />}
          <Text style={[{ fontFamily: FONTS.FONT_REGULAR, color: '#4A4A4A', fontSize: 18, paddingBottom: 13, paddingTop: 14 }, textStyle]}>{value}</Text>
        </View>
        <Image source={IMAGES.RIGHT_ARROW_ICON} style={{ width: 18, height: 16, tintColor: '#4A4A4A', marginRight: 14 }} />
      </View>
    </TouchableOpacity>
  )
}

export default CustomButton