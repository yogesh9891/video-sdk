import { View, Text, StyleSheet, StatusBar, ActivityIndicator } from 'react-native'
import React, { useEffect, useState } from 'react'
import Video from 'react-native-video'
import Button1 from './MeditationButton1'
import { useAnalytics } from '../../hooks/useAnalytics'
import { handlePress } from '../HomeScreen/home'
import { _appScreens } from '../_names'

const MeditationWelcomePage = ({ navigation }: { navigation: any }) => {
  const { logEvent } = useAnalytics("Meditation_splash_Screen2");
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // useEffect(() => {
  //   const timeout = setTimeout(() => {
  //     navigation.replace("app", { screen: _appScreens.meditationHomePage })
  //   }, 18000)
  //   return () => clearTimeout(timeout)
  // }, [])

  const handleVideoLoad = () => {
    setIsVideoReady(true);
    setIsLoading(false);
  };

  return (
    <View style={{
      flex: 1,
      backgroundColor: '#FFF1C1',
      justifyContent: 'flex-end',
      paddingBottom: 20
    }}>
      <View style={[styles.videoContainer, { backgroundColor: '#FFF1C1' }]}>
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#C92F38" />
          </View>
        )}
        <Video
          source={{
            uri: 'https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/Vedic_Meet/meditation/meditation_splash.mp4'
          }}
          style={[styles.backgroundVideo, { opacity: isVideoReady ? 1 : 0 }]}
          resizeMode='contain'
          repeat={true}
          onLoad={handleVideoLoad}
          onBuffer={({ isBuffering }) => {
            if (!isBuffering) {
              setIsVideoReady(true);
              setIsLoading(false);
            }
          }}
          bufferConfig={{
            minBufferMs: 50000,
            maxBufferMs: 100000,
            bufferForPlaybackMs: 5000,
            bufferForPlaybackAfterRebufferMs: 10000
          }}
          progressUpdateInterval={1000}
          onProgress={({ currentTime }) => {
            if (currentTime > 0) {
              setIsVideoReady(true);
              setIsLoading(false);
            }
          }}
        />
      </View>
      <Button1
        onPress={() => {
          handlePress();
          navigation.navigate("app", { screen: _appScreens.meditationHomePage })
        }}
        value='Continue' textColor='#FFF' containerStyle={{ backgroundColor: '#C92F38' }} />
    </View>
  )
}

export default MeditationWelcomePage

const styles = StyleSheet.create({
  videoContainer: {
    flex: 1,
    position: 'relative',
  },
  backgroundVideo: {
    flex: 1,
    top: -10,
    left: 0,
    bottom: 0,
    right: 0,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFF1C1',
    justifyContent: 'center',
    alignItems: 'center',
  },
});