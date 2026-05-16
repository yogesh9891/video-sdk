import { View, Text,Image,TouchableOpacity,useWindowDimensions, ScrollView } from 'react-native'
import React, { useEffect } from 'react'
import { ImageBackground } from 'react-native'
import IMAGES from '../../constants/Images'
import { responsiveHeight } from 'react-native-responsive-dimensions'
import FONTS from '../../constants/Fonts'
import { StyleSheet } from 'react-native'
import { showLog } from '../../util/Utility'
import RenderHTML from 'react-native-render-html'
import COLORS from '../../constants/Colors'
import { getCommunitySavedMessage } from '../DrawerScreens/CustomerSupport/customerSupportAPI'
import NAVIGATION_KEYS from '../../navigation/NavigationKeys'
import { useAnalytics } from '../../hooks/useAnalytics'

const CommunityProfileScreen = ({navigation,route}) => {
  const {logEvent} = useAnalytics("Community_ProfileScreen");

  const community = route?.params?.community;
  const activeMember = route?.params?.totalActiveMember;
  // showLog(community);
  const { width } = useWindowDimensions();
  
  return (
    <View style={{flex:1}}>
        <ImageBackground source={{uri:community?.communityImage}} 
        imageStyle={{height:'100%',width:'100%'}} style={{height:'40%',width:'100%'}} resizeMode='cover'>

            <TouchableOpacity style={{height:40,width:40,borderRadius:50,backgroundColor:'#FFF',marginLeft:24,marginTop:responsiveHeight(6),alignItems:'center',justifyContent:'center'}}
            onPress={()=>navigation.goBack()}
            >
                 <Image source={IMAGES.BACK_ICON} style={{height:20,width:20}} resizeMode='contain'/>
            </TouchableOpacity>

            <View style={{position:'absolute',borderWidth:1,width:140,alignItems:'center',alignSelf:'center',borderRadius:20,borderColor:'#FFFFFF',bottom:10}}>
                <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:16,color:'#FFFFFF',paddingVertical:2}}>#{community?.title}</Text>

            </View>

        </ImageBackground>

        <View style={{flex:2,backgroundColor:'#FFF'}}>
        <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{marginHorizontal:24,marginTop:15}}>

                <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:20,color:'#4A4A4A'}}>Details</Text>
                {/* <RenderHTML
                 baseStyle={{
                    color: COLORS.BLACK,
                  }}
              contentWidth={width}
              source={{html:community?.description}}
             /> */}
                <View style={[{borderWidth:1,borderColor:'#4A4A4A',borderRadius:16,backgroundColor:'#FFF',flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:10,marginBottom:10},styles.shadowBox]}>

                    <View style={{flexDirection:'column',alignItems:'center',paddingTop:16,marginLeft:42,paddingBottom:20}}>
                        <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:20,color:'#4A4A4A'}}>{community?.member?.length}</Text>
                        <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:12,color:'#4A4A4A'}}>Total Members</Text>
                    </View>

                    <View style={{height:40,width:1,backgroundColor:'#4A4A4A',marginHorizontal:5}}/>
                    
                    <View style={{flexDirection:'column',alignItems:'center',paddingTop:16,marginRight:42,paddingBottom:20}}>
                        <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:20,color:'#4A4A4A'}}>{activeMember}</Text>
                        <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:12,color:'#4A4A4A'}}>Active Members</Text>
                    </View>



                </View>

                <TouchableOpacity onPress={()=>navigation.navigate(NAVIGATION_KEYS.SAVED_MESSAGES_SCREEN,{community:community})} style={[{borderWidth:0.5,borderRadius:10,borderColor:'#4A4A4A',marginTop:10,flexDirection:'row',alignItems:'center',paddingVertical:15,marginBottom:20},styles.shadowBox1]}>
                    <Image source={IMAGES.SAVED_ICON} style={{height:19,width:16,marginLeft:16}} tintColor={'#4A4A4A'} resizeMode='contain'/>

                    <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:16,color:'#4A4A4A',marginLeft:10}}>Saved messages</Text>

                </TouchableOpacity>



              </View>
              </ScrollView>
        </View>
      
    </View>
  )
}

export default CommunityProfileScreen

const styles = StyleSheet.create({
    shadowBox: {
      ...Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: -1, height: 1 },
          shadowOpacity: 0.1,
          shadowRadius: 5,
        },
        android: {
          elevation: 5,
        },
      }),
    },
    shadowBox1:{
        backgroundColor:'#FFF',
        ...Platform.select({
            ios: {
              shadowColor: '#000',
              shadowOffset: { width: 1, height: 1 },
              shadowOpacity: 0.1,
              shadowRadius: 5,
            },
            android: {
              elevation: 5
            },
          }),
    }
  });