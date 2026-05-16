import { Modal, StyleSheet, Text, TouchableWithoutFeedback, View,TouchableOpacity,Image } from 'react-native'
import React from 'react'
import FONTS from '../../constants/Fonts'
import IMAGES from '../../constants/Images'
const LogoutModal = ({logoutVisible,setLogoutVisible,onPressSingleDevice,onPressAll}) => {
  return (
    <Modal animationType="slide"  transparent={true} visible={logoutVisible}>
    <TouchableWithoutFeedback onPress={()=>setLogoutVisible(false)}>
        <View
          style={{
            alignItems: 'center',
            justifyContent:'center',
            flex:1,
            backgroundColor:'#4A4A4A50'
          }}>
          <TouchableWithoutFeedback>
          <View style={{backgroundColor: '#FFF',
        borderRadius: 16,
        height: 270,}}>
            <View style={{alignItems:'center',justifyContent:'space-between',flexDirection:'row',marginHorizontal:20}}>
                <View/>
            <Text
              style={{
                color: '#4A4A4A',
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 20,
                marginTop: 10,
                marginLeft:25
              }}>
              Logout
            </Text>
            <TouchableOpacity style={{marginTop:15,padding:8}} onPress={()=>{setLogoutVisible(false)}}>
            <Image source={IMAGES.CLOSE_ICON} style={{width:20, height:20 }} resizeMode='contain'/>
            </TouchableOpacity>
            </View>
            
            <TouchableOpacity onPress={onPressSingleDevice}
              style={{
                backgroundColor: '#C92F38',
                height: 44,
                width: 259,
                marginTop: 30,
               marginHorizontal:42,
               borderRadius:29,
               alignItems:'center',
               justifyContent:'center'
              }}
            >
                <Text style={{fontFamily:FONTS.FONT_REGULAR, color:"#FFF", fontSize:16}}>Logout from this device</Text>
                </TouchableOpacity>
                <View style={{flexDirection:'row',marginHorizontal:42}}>
                <View style={{height:1,backgroundColor:'#4A4A4A',marginTop:30,width:116}}/>

                <Text style={{fontFamily:FONTS.FONT_REGULAR, color:'#4A4A4A',fontSize:20,marginTop:12,marginHorizontal:6}}>or</Text>

                <View style={{height:1,backgroundColor:'#4A4A4A',marginTop:30,width:118}}/>
                </View>

            <TouchableOpacity onPress={onPressAll}
              style={{
                backgroundColor: '#C92F38',
                height: 44,
                width: 259,
                marginTop: 14,
               marginHorizontal:42,
               borderRadius:29,
               alignItems:'center',
               justifyContent:'center',
               marginBottom:38
              }}
            >
                <Text style={{fontFamily:FONTS.FONT_REGULAR, color:"#FFF", fontSize:16}}>Logout from all devices</Text>
                </TouchableOpacity>
          </View>
          </TouchableWithoutFeedback>
        </View>
        </TouchableWithoutFeedback>
      </Modal>
  )
}

export default LogoutModal

const styles = StyleSheet.create({})