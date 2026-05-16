import { View, Text, ImageBackground, Image, StatusBar, TouchableOpacity, ScrollView, SafeAreaView, Platform } from 'react-native'
import React, { useEffect, useState } from 'react'
import IMAGES from '../../constants/Images'
import FONTS from '../../constants/Fonts'
import { responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions'
import { showLog } from '../../utils/functions/commons'
// import { getMembershipStatus } from '../DrawerScreens/Membership/memberShipAPI'
import { setSavedAmount } from './VastuApi'
import { useSelector } from 'react-redux'
import { useAnalytics } from '../../hooks/useAnalytics'
import MainButton from '../../components/ButtonComponent/MainButton'
import { _appScreens } from '../_names'




const extra: any = StatusBar.currentHeight;

const CompassMainScreen = ({ navigation, route }: { navigation: any, route: any }) => {
  const { logEvent } = useAnalytics("VastuCompass_StandAtCentre_Screen");

  // useEffect(() => {
  //   getMembership();
  // }, [])

  const charges = useSelector(it => it?.userData?.charges);
  const [freeStatus, setFreeStatus] = useState(false);
  const [isOkPressed, setIsOkPressed] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  // const getMembership = () => {
  //   getMembershipStatus().then(it => {
  //     if (it?.success) {
  //       if (it?.result?.activePlan?.planType === 'GOLD') {
  //         getamountCheckGold();
  //       }

  //     }
  //     else if (it?.code == 404 && !isSigningOut) {
  //       signOut({ navigation })
  //       setIsSigningOut(true);
  //       return;
  //     }
  //   }).catch(err => showLog(err))
  // }

  // const getamountCheckGold = () => {
  //   let body = {
  //     savedAmount: charges?.vastuChages?.single
  //   }
  //   showLog("12345678987654", body)
  //   setSavedAmount(body).then(it => {
  //     showLog("Item success")
  //   }).catch(err => showLog("qwertyuioplkjhgfdsa", err))
  // }

  // showLog(route)
  const data = route?.params?.data;
  const ytlinkInfo = route?.params?.ytlinkInfo;
  let thumbnail = route?.params?.thumbnail;

  return (
    <View style={{ flex: 1, backgroundColor: '#020202' }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: Platform.OS === "android" ? extra + 20 : 10, justifyContent: 'flex-end', marginRight: 29 }}>

        </View>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <View style={{ alignItems: 'center', }}>
            <Image source={IMAGES.VASTU_COMPASS_MAIN_PAGE_IMAGE} style={{ height: responsiveHeight(30), width: responsiveWidth(40) }} resizeMode='contain' />
            <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 24, color: '#FFF', marginTop: 30, textAlign: 'center' }}>
              Stand at the Centre {'\n'}
              of the house
            </Text>
          </View>

          {!isOkPressed && <MainButton
            title={'Okay'}
            containerStyle={{ marginHorizontal: 24, borderRadius: 30, marginBottom: 25, paddingVertical: 9, marginTop: 60 }}
            onPress={() => {
              setIsOkPressed(e => !e)
            }}
          />}


          {isOkPressed && <>
            <MainButton
              title={`Don't know the centre of the house?`}
              containerStyle={{ marginHorizontal: 24, borderRadius: 30, marginBottom: 10, paddingVertical: 9, marginTop: 40 }}
              onPress={() => { navigation.navigate(_appScreens.infoScreen, { data: data, ytlinkInfo: ytlinkInfo, thumbnail: thumbnail }) }} />
            <MainButton
              title={'Continue'}
              containerStyle={{ marginHorizontal: 24, borderRadius: 30, marginBottom: 25, paddingVertical: 9, marginTop: 15 }}
              onPress={() => navigation.navigate(_appScreens.compassScreen1, { data: data, ytlinkInfo: ytlinkInfo, thumbnail: thumbnail })}
            />
          </>}
        </View>
      </SafeAreaView>

    </View>
  )
}

export default CompassMainScreen