import {View, Text, Image, TouchableOpacity, ScrollView} from 'react-native';
import React, {useEffect, useState} from 'react';
import CustomHeader from '../../components/customHeader';
import FONTS from '../../constants/Fonts';
import IMAGES from '../../constants/Images';
import MainButton from '../../components/ButtonComponent/MainButton';
import COLORS from '../../constants/Colors';
import Compass from '../../components/CompassComponent';
import CompassHeading from "react-native-compass-heading";
import { responsiveFontSize, responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions';
import { useAnalytics } from '../../hooks/useAnalytics';
import { _appScreens } from '../_names';
const CompassScreen1 = ({navigation,route}: {navigation: any,route:any}) => {
  useEffect(()=>{
    return () => {
      CompassHeading.stop();
  };
  },[])
  const {logEvent} = useAnalytics("VastuCompass_HowToFindCentre_screen");

  const [value, setValue] = useState('');
  const [degree, setDegree] = useState('');

  const data=route?.params?.data
  const ytlinkInfo=route?.params?.ytlinkInfo;
  const thumbnail = route?.params?.thumbnail;
  // showLog("wdjhv",ytlinkInfo);
  return (
    <CustomHeader
      commonHeading={data?.vastuTitle||"Master Bedroom"}
      navigation={navigation}
      rightSpace={true}
      style={{backgroundColor: '#020202'}}
      commonHeadingStyle={{color: COLORS.WHITE}}
      tintColor={COLORS.WHITE}>
        
      <View style={{alignItems: 'center', backgroundColor: '#020202', flex: 1}}>
        <TouchableOpacity
          style={{
            marginHorizontal: 24,
            borderWidth: 0.7,
            borderColor: '#FFF',
            borderRadius: 24,
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 11,
            paddingLeft: 20,
            paddingRight: 16,
            justifyContent: 'space-between',
            marginTop: 15,
            
          }}
          onPress={() => {
            // showLog('ewfjhb')
            navigation.navigate(_appScreens.infoScreen,{ytlinkInfo:ytlinkInfo,thumbnail:thumbnail});
          }}
          activeOpacity={1}
          >
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: '#FFF',
            }}>
            How to find the centre of the house
          </Text>
          <Image
            source={IMAGES.RIGHT_ICON}
            style={{height: 13, width: 7, marginLeft: 68}}
            tintColor={'#FFF'}
            resizeMode="contain"
          />
        </TouchableOpacity>
        
        <View style={{flexDirection:'column',alignItems:'center',marginTop:responsiveHeight(1)}}>
          <Image source={IMAGES.RED_TRIANGLE_IMAGE} style={{height:responsiveHeight(7),width:responsiveWidth(7),marginLeft:5}} resizeMode='contain'/>
          <Text  style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: responsiveFontSize(2.4),
              color: '#FFF'}}>Face towards {data?.vastuTitle}</Text>

        </View>

        <Compass setValue={setValue} setDegree={setDegree}/>
        {/* <View style={{alignItems:'center',justifyContent:'center',flex:1}}>
            <Image source={IMAGES.VASTU_COMPASS_IMAGE} style={{height:382,width:375}}/>
             <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:36,color:'#FFF'}}>
                0 &deg; N
             </Text>
            </View> */}
      </View>
      <MainButton
        title={'Capture Now'}
        containerStyle={{
          marginHorizontal: 24,
          borderRadius: 30,
          marginBottom: 25,
          paddingVertical: 9,
          marginTop: 40,
        }}
        onPress={() => {
          navigation.navigate(_appScreens.compassScreen2,{data:data,direction:value,degree:degree,ytlinkInfo:ytlinkInfo,thumbnail:thumbnail});
        }}
      />
      
    </CustomHeader>
  );
};

export default CompassScreen1;
