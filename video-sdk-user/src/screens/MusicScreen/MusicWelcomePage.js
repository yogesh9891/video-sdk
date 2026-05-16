import { View, Text, StyleSheet, StatusBar, Image, Dimensions } from 'react-native'
import React, { useEffect, useState } from 'react'
import Video from 'react-native-video'
import IMAGES from '../../constants/Images'
import { responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions'
import FastImage from 'react-native-fast-image'
import MeditationButton1 from '../Meditation/MeditationButton1'
import { handlePress } from '../HomeScreen/home'
import { _appScreens } from '../_names'

const MusicWelcomePage = ({ navigation }) => {
  //   const {logEvent} = useAnalytics("Music_welcome_page");
  const [buttonState, setbuttonState] = useState(false);
  useEffect(() => {
    const timeout = setTimeout(() => {
      navigation.replace('app', { screen: _appScreens.musicScreen })
    }, 5000)
    return () => clearTimeout(timeout)
  }, [])

  return (
    <View style={styles.container}>

      <Image
        source={IMAGES.BINURAL_MUSIC}
        style={styles.backgroundImage}
        resizeMode='cover'
      />

      <View style={styles.buttonContainer}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Let the Sound Heal You</Text>
          <FastImage
            source={IMAGES.CIRCLE_LOADING_GIF}
            style={styles.loadingImage}
            resizeMode='contain'
          />
        </View>
        <MeditationButton1
          onPress={() => {
            handlePress();
            navigation.replace('app', { screen: _appScreens.musicScreen })
          }}
          value='Continue'
          textColor='#FFF'
          containerStyle={styles.buttonStyle}
        />
      </View>
    </View>
  )
}

export default MusicWelcomePage

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF1C1',
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  buttonStyle: {
    backgroundColor: '#C92F38',
    width: '90%',
  },
  title: {
    fontSize: 22,
    color: '#FFF',
    marginTop: 10,
  },
  loadingImage: {
    width: responsiveWidth(40),
    height: responsiveHeight(12),
    alignSelf: 'center',
  },
});