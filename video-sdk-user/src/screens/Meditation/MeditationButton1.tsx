import { View, Text,TouchableOpacity } from 'react-native'
import React, { useState } from 'react'
import { responsiveFontSize,responsiveHeight,responsiveWidth } from 'react-native-responsive-dimensions'
import FONTS from '../../constants/Fonts'

const MeditationButton1 = ({value,textColor,containerStyle,disabled,onPress}:{value:any,textColor:any,containerStyle:any,disabled?:any,onPress?:any}) => {
  return (
    <TouchableOpacity disabled={disabled} onPress={onPress} style={[{paddingTop:18,paddingBottom:18,backgroundColor:'#CD2F38',marginHorizontal:responsiveWidth(5),borderRadius:15,marginBottom:responsiveHeight(2)},containerStyle]}>
        <Text style={{color:`${textColor}`,fontSize:responsiveFontSize(2.2),textAlign:'center',fontFamily:FONTS.FONT_REGULAR}}>{value}</Text>
      </TouchableOpacity>
  )
}

export default MeditationButton1