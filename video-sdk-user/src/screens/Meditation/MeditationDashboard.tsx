import { View, Text, Image, TouchableOpacity, ImageBackground, StyleSheet, Platform, ScrollView, StatusBar, SafeAreaView } from 'react-native'
import React, { useEffect, useState } from 'react'
import FONTS from '../../constants/Fonts'
import { responsiveFontSize } from 'react-native-responsive-dimensions'
import LinearGradient from 'react-native-linear-gradient'
import IMAGES from '../../constants/Images'
import FastImage from 'react-native-fast-image'
import dynamicLinks from "@react-native-firebase/dynamic-links";
import Share from 'react-native-share';
import { getMeditationDashboard } from './MeditationAPI'
import { showLog } from '../../utils/functions/commons'
import { useIsFocused } from '@react-navigation/native'
import { useAnalytics } from '../../hooks/useAnalytics'
import { _appScreens } from '../_names';

const extra = StatusBar.currentHeight || 0;

const MeditationDashboard = ({ navigation }: { navigation: any }) => {
  const { logEvent } = useAnalytics("Meditation_Dashboard");

  const [time, setTime] = useState("");
  const isFocused = useIsFocused();
  useEffect(
    () => {
      getList()
    }, [isFocused]
  )
  const shareMeditation = async () => {


    const invitationLink = await dynamicLinks()?.buildShortLink({
      link: `https://vedicmeet.page.link/userApp?meditationMinutes`,
      domainUriPrefix: "https://vedicmeet.page.link",
      android: {
        packageName: 'com.vedicmeet.user'
      }
    }, dynamicLinks.ShortLinkType.DEFAULT);
    Share.open({
      title: `Meditating Minutes`,
      message: `Hey! I do Vedic Meditation on Vedic Meet which is India's 1st problem solving mobile app using Vedic techniques and offers professional problem solving consultation. It helps me focus my energy, and I've seen a lot of personal growth because of it. I strongly recommend you should try Vedic meditation on Vedic Meet.${invitationLink}`
    });

  };
  const getList = () => {
    getMeditationDashboard()
      .then(item => {
        showLog('hishsah1123', JSON.stringify(item));
        setTime(item?.result);
      })
      .catch(err => {
        showLog('Error:', err);
      });
  };

  return (
    <View style={{ flex: 1, }}>
      <LinearGradient
        colors={['rgba(255, 241, 193, 0.28)', '#FFF1C1']}
        style={styles.linearGradient}
      // start={{ x: 0, y: 0.5 }}
      // end={{ x: 1, y: 0.5 }}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <SafeAreaView style={{ marginTop: 10 }}>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: extra + 15, marginHorizontal: 25, borderColor: 'red' }}>
              <TouchableOpacity onPress={() => { navigation.goBack() }}>
                <Image source={IMAGES.MEDITATION_BACK_ICON} style={{ height: 36, width: 36 }} resizeMode='contain' />
              </TouchableOpacity>
              <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 20, color: '#000', flex: 1, textAlign: 'center', marginRight: 35 }}>Dashboard</Text>
            </View>

            <View style={{ marginHorizontal: 28, marginTop: 15 }}>
              <FastImage source={IMAGES.MEDITATION_TROPHY_IMAGE} style={{ height: 250, width: 334, alignSelf: 'center' }} resizeMode='contain' />
            </View>

            <View style={{ marginTop: 30, borderWidth: 1, borderRadius: 20, marginHorizontal: 24, backgroundColor: 'rgba(255, 255, 255, 0.50)', borderColor: 'rgba(74, 74, 74, 0.50)', flexDirection: 'column', alignItems: 'center', marginBottom: 50 }}>
              <ImageBackground source={IMAGES.MEDITATION_MINUTE_IMAGE} style={{ height: 138, width: 214, marginTop: 24, alignItems: 'center', justifyContent: 'center' }} resizeMode='contain'>
                <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 24, color: '#4A4A4A' }}>{time?.time}</Text>
                <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 12, color: '#4A4A4A' }}>{time?.timeText}</Text>
              </ImageBackground>

              <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 20, color: '#4A4A4A', marginTop: 2 }}>Meditating Minutes</Text>


              <View style={{ marginTop: 35 }}>
                <TouchableOpacity style={{ paddingTop: 11, paddingBottom: 10, backgroundColor: '#CD2F38', paddingHorizontal: 80, borderRadius: 24, marginBottom: 30, flexDirection: 'row', alignItems: 'center' }}
                  onPress={() => shareMeditation()}
                >
                  <Image source={IMAGES.SHARE_ICON} style={{ height: 18, width: 20, marginRight: 9 }} resizeMode='contain' />
                  <Text style={{ color: '#FFF', fontSize: responsiveFontSize(2.2), textAlign: 'center', fontFamily: FONTS.FONT_REGULAR }}>Share My Stats</Text>
                </TouchableOpacity>
              </View>

            </View>
          </SafeAreaView>
        </ScrollView>
      </LinearGradient>

    </View>
  )
}

export default MeditationDashboard

const styles = StyleSheet.create({
  box: {
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
      },
    }),
  },

  linearGradient: {
    width: '100%',
    height: '100%',

  },

})