import {View, Text, Image, TouchableOpacity, ImageBackground} from 'react-native';
import React, {useEffect, useState} from 'react';
import CustomHeader from '../../components/customHeader';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';
import IMAGES from '../../constants/Images';
import MainButton from '../../components/ButtonComponent/MainButton';
import {getVastuReport} from './VastuApi';
import {showLog} from '../../utils/functions/commons';
import {useIsFocused} from '@react-navigation/native';
import { responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions';
import { useAnalytics } from '../../hooks/useAnalytics';
import useFacebookEvents from '../../hooks/useFacebookAnalytics';
import CircleWithColoredArcs from '../../components/CircleWithDots';
import { _appScreens } from '../_names';

const CompassScreen2 = ({navigation, route}: {navigation: any; route: any}) => {
  const data = route?.params;
  const [zone, setZone] = useState('');
  const [compassColor,setCompassColor]=useState([]);
  const isFocused=useIsFocused();
  const{logCustomEvent}=useFacebookEvents()
  const {logEvent} = useAnalytics("VastuCompass_CaptureScreen");

  const getVastuDetails = () => {
    getVastuReport({
      direction: data?.direction,
      vastuTitle: data?.data?.vastuTitle,
      titleId: data?.data?.titleId,
      report: data?.data?.type,
    })
      .then(item => {
        // showLog("------->",item);
        if (item?.success) {
          setZone(item?.result?.zone);
          setCompassColor(item?.result?.compassColor)
        }
      })
      .catch(error => {
        showLog(error);
      });
  };

  const rotateStyle = {
    transform: [{ rotate: `${-data?.degree}deg` }],
};

  useEffect(() => {
    getVastuDetails();
  }, []);
  
  // showLog("wejhvfhjw",data)

  return (
    <CustomHeader
      commonHeading={data?.data?.vastuTitle||"Master Bedroom"}
      navigation={navigation}
      rightSpace={true}
      style={{backgroundColor: '#020202'}}
      commonHeadingStyle={{color: COLORS.WHITE}}
      tintColor={COLORS.WHITE}>
      <View style={{alignItems: 'center', backgroundColor: '#020202', flex: 1}}>
      <Image source={IMAGES.RED_TRIANGLE_IMAGE} style={{height:responsiveHeight(7),width:responsiveWidth(7),marginLeft:5}} resizeMode='contain'/>
        <View style={{alignItems: 'center', justifyContent: 'center', flex: 1}}>
          <ImageBackground
            source={IMAGES.VASTU_COMPASS_IMAGE1}
            // resizeMode='contain'
            style={[{height: responsiveHeight(48), width: responsiveWidth(90),borderWidth:1,alignItems:'center',justifyContent:'center'},rotateStyle]}
          >
            
            <View style={{height: responsiveWidth(55), width: responsiveWidth(55),
        borderColor:'white',
        // position:'absolute',
        marginTop:responsiveHeight(1.8),
        // bottom:responsiveHeight(26.2),
        marginLeft:responsiveWidth(1.1),
        borderRadius:responsiveWidth(30),
        // left:responsiveWidth(23.5),alignSelf:'center',
          
        }}>
 <CircleWithColoredArcs radius={responsiveWidth(27.5)} arcCount={16} color={compassColor}/>
            
        </View>
          </ImageBackground>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 36,
              color: '#FFF',marginTop:20
            }}>
            {data?.degree.toFixed(0)||0}&deg; {data?.direction}
          </Text>
        </View>
        
        {/* <Compass/> */}
      </View>
      <View style={{marginLeft: 24, marginBottom: 18}}>
        <Text
          style={{
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 20,
            color: '#FFF',
            textAlign: 'left',
          }}>
          Result: {zone.charAt(0).toUpperCase() + zone.slice(1)} Zone
        </Text>
        <Text
          style={{
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 14,
            color: '#FFF',
            textAlign: 'left',
          }}>
          Kindly, generate the report for better understanding
        </Text>
      </View>
      <View
        style={{flexDirection: 'row', alignItems: 'center', marginBottom: 25}}>
        <MainButton
          title={'Retake'}
          containerStyle={{
            marginLeft: 24,
            marginRight: 14,
            borderRadius: 24,
            paddingVertical: 9,
            flex: 1,
          }}
          onPress={() => {
            navigation.navigate(_appScreens.vastuMainScreen)          }}
        />
        <MainButton
          title={'Report'}
          containerStyle={{
            marginRight: 24,
            borderRadius: 24,
            paddingVertical: 9,
            flex: 1,
          }}
          onPress={() => {
            logCustomEvent('vastuCampass_reportGenerated', data);
            navigation.navigate(_appScreens.myReport,{data:data});
          }}
        />
      </View>
    </CustomHeader>
  );
};

export default CompassScreen2;
