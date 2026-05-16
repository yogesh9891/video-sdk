import { View, Text, TextInput, Platform } from 'react-native'
import React from 'react'
import COLORS from '../../constants/Colors'
import FONTS from '../../constants/Fonts'

const InputText = ({
    placeholder,
    maxLength,
    containerStyle,
    value,
    setValue
}) => {
  return (
    <View style={[{borderWidth:1,paddingHorizontal:16,paddingTop:Platform.OS==='ios'? 13:0,paddingBottom:Platform.OS==='ios'? 12:0,borderRadius:8,borderColor:'#00000054',backgroundColor:COLORS.BACKGROUND_COLOR},containerStyle]}>
      <TextInput
        placeholder={placeholder}
        style={{color:COLORS.TUNDORA,fontSize:18,fontFamily:FONTS.FONT_REGULAR}}
        maxLength={maxLength}
        placeholderTextColor={'#4E4E4E8C'}
        value={value}
        onChangeText={setValue}
      />
    </View>
  )
}

export default InputText