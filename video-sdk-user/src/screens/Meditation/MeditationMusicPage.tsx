import {
  View,
  Text,
  StatusBar,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  Platform,
 
} from 'react-native';
import React, {useEffect, useState, useRef} from 'react';
import FastImage from 'react-native-fast-image';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import FONTS from '../../constants/Fonts';
import Slider from 'react-native-sliders';
import IMAGES from '../../constants/Images';
import {showLog} from '../../utils/functions/commons';
import TrackPlayer, {
  AppKilledPlaybackBehavior,
  Capability,
  State,
  usePlaybackState,
  useProgress,
} from 'react-native-track-player';
import {useIsFocused} from '@react-navigation/native';
import COLORS from '../../constants/Colors';
import RBSheet from 'react-native-raw-bottom-sheet';
import {playAndPause} from './MeditationAPI';
import { setSavedAmount } from '../VastuScreen/VastuApi';
import { useSelector } from 'react-redux';
import { useAnalytics } from '../../hooks/useAnalytics';
  import { _appScreens } from '../_names';

const extra = StatusBar.currentHeight || 0;

const MeditationMusicPage = ({
  navigation,
  route,
}: {
  navigation: any;
  route: any;
}) => {
  const {logEvent} = useAnalytics("Meditation Music_Screen");
  const [onpressevent, setOnpressevent] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [intervalId, setIntervalId] = useState(null);
  const songData = route?.params?.selectedItem;
  const isFocused = useIsFocused();
  const readRef = useRef();
  useEffect(() => {
    
    setupPlayer();
    return () => {
      TrackPlayer.reset();
    };
  }, [isFocused]);
  useEffect(() => {
    let timer;
    if (isActive) {
      timer = setInterval(() => {
        setSeconds(prevSeconds => prevSeconds + 1);
      }, 1000);
      setIntervalId(timer);
    } else if (!isActive && intervalId) {
      clearInterval(intervalId);
      setIntervalId(null);
    }
    return () => clearInterval(timer);
  }, [isActive]);

  const startTimer = () => {
    setIsActive(true);
    handlePlay();
  };
  const stopTimer = () => {
    setIsActive(false);
    handlePlay();
  };
  const handlePlay = () => {
    const body = new FormData();
    body.append('meditationMediaId', songData?._id);
    // body.append('playType', 'play');
    body.append('timeDuration', seconds);
    if (State.Playing !== playbackState.state) {
      // startTimer()
      body.append("playType",'play');
    }else {
      // stopTimer()
      body.append("playType",'stop');
    }
    showLog('jbvbvb', body);
    // return;
    playAndPause(body)
      .then(it => {
        showLog('hihihih', it);
      })
      .catch(err => {
        showLog('kjxcncjdnc', err);
      });
  };
  const handleChange = async cond => {
    if (cond) {
      await TrackPlayer.reset();
      await TrackPlayer.add([
        {
          title: songData?.title,
          artist: 'Vedic Meet',
          url: songData?.meditationMusic,
          id: '1',
        },
      ]);
    } else {
      await TrackPlayer.reset();
      await TrackPlayer.add([
        {
          title: songData?.title,
          artist: 'Vedic Meet',
          url: songData?.meditationMantra,
          id: '1',
        },
      ]);
    }
  };
  const format = seconds => {
    let mins = parseInt(seconds / 60)
      .toString()
      .padStart(2, '0');
    let secs = (Math.trunc(seconds) % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };
  const playbackState = usePlaybackState();
  const progress = useProgress();
  let [currentIndex, setCurrentIndex] = useState(0);

  const update = async () => {
    if (State.Playing == playbackState) {
      if (progress.position.toFixed(0) == progress.duration.toFixed(0)) {
        // currentIndex = 0;

        setCurrentIndex(0);
        await TrackPlayer.skip(0);
        await TrackPlayer.play();
      }
    }
  };
  const skipForward = async () => {
    const position = progress.position;
    const duration = progress.duration;
    const newPosition = Math.min(position + 10, duration); // Ensure newPosition is not greater than duration
    await TrackPlayer.seekTo(newPosition); // Skip forward by 10 seconds or to the end of the track
  };

  // Function to skip backward by 10 seconds
  const skipBackward = async () => {
    const position = progress.position;
    const newPosition = Math.max(position - 10, 0); // Ensure newPosition is not less than 0
    await TrackPlayer.seekTo(newPosition); // Skip backward by 10 seconds or to the beginning of the track
  };
  const [fullScreen, setFullScreen] = useState(false);
  useEffect(() => {
    update();
  }, [progress]);
 

  const setupPlayer = async () => {
    try {
      await TrackPlayer.setupPlayer();
      await TrackPlayer.updateOptions({
        android: {
          appKilledPlaybackBehavior:
            AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
        },
        // Media controls capabilities
        capabilities: [
          Capability.Play,
          Capability.Pause,
          Capability.SkipToNext,
          Capability.SkipToPrevious,
          Capability.Stop,
        ],
      });
      await TrackPlayer.add([
        {
          title: songData?.title,
          artist: 'Vedic Meet',
          url: songData?.meditationMusic,
          id: '1',
        },
      ]);
    } catch (e) {
      await TrackPlayer.add([
        {
          title: songData?.title,
          artist: 'Vedic Meet',
          url: songData?.meditationMusic,
          id: '1',
        },
      ]);
      // showLog(e);
    }
  };

  
  const charges = useSelector(it => it?.userData?.charges);
  const [isSigningOut, setIsSigningOut] = useState(false);

  
  const getamountCheckGold=()=>{
    let body = {
      savedAmount: charges?.vastuChages?.single
    }
    setSavedAmount(body).then(it =>{
        showLog("Item success")
    }).catch(err=>showLog(err))
  }


  return (
    <View style={{flex: 1}}>
      <StatusBar
        translucent={true}
        backgroundColor={'transparent'}
        barStyle={'dark-content'}
      />
      {/* <SafeAreaView style={{flex:1}}> */}
      <View style={{}}>
        <FastImage
          source={{uri: songData?.meditationVideo}}
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            flexGrow: 1,
            height: fullScreen ? '100%' : '70%',
            width: '100%',
          }}
          resizeMode="cover">
          {/* <TouchableOpacity
            style={{
              position: 'absolute',
              alignSelf: 'flex-end',
              bottom: 19,
              right: 14,
            }}
            onPress={() => {
              navigation.navigate('MeditationVideo');
            }}>
            <Image
              source={IMAGES.FULL_SCREEN_IMAGE_VIEW}
              style={{height: 20, width: 20}}
              resizeMode="contain"
            />
          </TouchableOpacity> */}
        </FastImage>
        <View
          style={{
            backgroundColor: '#fff',
            position: 'absolute',
            alignItems: 'center',
            borderRadius: 500,
            marginLeft: 25,
            marginTop: Platform.OS === 'android' ? 55 : 60,
            flexDirection: 'row',
            justifyContent: 'space-between',
            borderWidth: 0.3,
            borderColor: '#4A4A4A',
          }}>
          <TouchableOpacity onPress={() => { 
            if (fullScreen) setFullScreen(false);
            navigation.navigate("app", { screen: _appScreens.meditationHomePage })
          }}>
          <Image
            source={IMAGES.MEDITATION_BACK_ICON}
            style={{height:36,width:36}}
            resizeMode='contain'
          />
          </TouchableOpacity>
          {!fullScreen && (
            <TouchableOpacity
              style={{
                backgroundColor: '#FFFFFF',
                position: 'absolute',
                marginHorizontal: responsiveWidth(73.5),
                borderWidth: 0.5,
                borderColor: '#FFFFFF',
                marginTop: responsiveHeight(0.5),
                borderRadius: 6,
                paddingHorizontal: 10,
                paddingVertical: 4,
                alignItems: 'center',
              }}
              onPress={() => {
                readRef.current.open();
              }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  color: '#4A4A4A',
                  fontSize: 14,
                }}>
                Read
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {!fullScreen && (
          <TouchableOpacity
            onPress={() => setFullScreen(!fullScreen)}
            style={{
              position: 'absolute',
              alignSelf: 'flex-end',
              bottom: 19,
              right: 14,
            }}>
            <Image
              source={IMAGES.FULL_SCREEN_IMAGE_VIEW}
              style={{height: 30, width: 30}}
              // resizeMode="contain"
            />
          </TouchableOpacity>
        )}
      </View>
      {!fullScreen && (
        <View style={{backgroundColor: '#FFFFFF', flex: 1}}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 16,
            }}>
            <TouchableOpacity
              onPress={() => {
                setOnpressevent(true);
                let cond = true;
                handleChange(cond);
              }}
              style={{
                backgroundColor: onpressevent ? '#C92F38' : '#FFFFFF5C',
                borderColor: '#4A4A4A80',
                borderWidth: 0.5,
                borderTopLeftRadius: 38,
                borderBottomLeftRadius: 38,
              }}>
              <Text
                style={{
                  paddingTop: 7,
                  paddingBottom: 6,
                  paddingLeft: 22,
                  paddingRight: 18,
                  color: onpressevent ? '#FFFFFF' : '#4A4A4A',
                }}>
                Meditation
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setOnpressevent(false);
                let cond = false;
                handleChange(cond);
              }}
              style={{
                backgroundColor: !onpressevent ? '#C92F38' : '#FFFFFF5C',
                borderColor: '#4A4A4A80',
                borderWidth: 0.5,
                borderTopRightRadius: 38,
                borderBottomRightRadius: 38,
              }}>
              <Text
                style={{
                  paddingTop: 7,
                  paddingBottom: 6,
                  paddingRight: 42,
                  paddingLeft: 38,
                  color: !onpressevent ? '#FFFFFF' : '#4A4A4A',
                }}>
                Mantra
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{marginHorizontal: 24}}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 20,
                color: '#4A4A4A',
                marginTop: 23,
              }}>
              {songData?.title}
            </Text>
            <View style={styles.sliderContainer}>
              <Slider
                value={progress.position}
                minimumValue={0}
                maximumValue={progress.duration}
                minimumTrackTintColor={'#FF0000'}
                maximumTrackTintColor={'#4A4A4A'}
                thumbTintColor={'#FF0000'}
                thumbStyle={{height: 12, width: 12}}
                onSlidingComplete={async value => {
                  // showLog('cvgchsgcvdsghc', value);
                  await TrackPlayer.seekTo(parseInt(value));
                }}
              />
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginTop: 15,
              }}>
              <Text
                style={{
                  color: COLORS.BLACK,
                  fontSize: 12,
                  fontFamily: FONTS.FONT_REGULAR,
                }}>
                {format(progress.position)}
              </Text>
              <Text
                style={{
                  color: COLORS.BLACK,
                  fontSize: 12,
                  fontFamily: FONTS.FONT_REGULAR,
                }}>
                {format(progress.duration)}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 1,
            }}>
            <TouchableOpacity onPress={skipBackward} style={{marginRight: 15}}>
              <Image
                source={IMAGES.SKIP_10_SEC_REV_ICON}
                style={{height: 44, width: 44}}
                resizeMode="contain"
                tintColor={'#4A4A4A'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={async () => {
                if (State.Playing == playbackState.state) {
                  stopTimer();
                } else {
                  setSeconds(0);
                  startTimer();
                }
                if (State.Playing == playbackState.state) {
                  await TrackPlayer.pause();
                } else {
                  if (
                    progress.position.toFixed(0) == progress.duration.toFixed(0)
                  ) {
                    // currentIndex = 0;
                    setCurrentIndex(0);
                    await TrackPlayer.skip(0);
                  }
                  await TrackPlayer.play();
                }
                // let data=await TrackPlayer.getQueue()
                // showLog(data);
              }}>
              <Image
                source={
                  State.Playing !== playbackState.state
                    ? IMAGES.PLAY_AND_PAUSE_ICON
                    : IMAGES.PAUSE_AND_PLAY_ICON
                }
                style={{height: 44, width: 44}}
                resizeMode="contain"
                // tintColor={'#4A4A4A'}
              />
            </TouchableOpacity>

            <TouchableOpacity onPress={skipForward} style={{marginLeft: 15}}>
              <Image
                source={IMAGES.SKIP_10_SEC_FOR_ICON}
                style={{height: 44, width: 44}}
                resizeMode="contain"
                tintColor={'#4A4A4A'}
              />
            </TouchableOpacity>
          </View>
        </View>
      )}
      {/* </SafeAreaView> */}

      <RBSheet
        ref={readRef}
        closeOnDragDown={false}
        closeOnPressMask={true}
        customStyles={{
          wrapper: {
            backgroundColor: '#00000028',
          },
          draggableIcon: {
            backgroundColor: '#0A0A0A',
          },
          container: {
            borderTopStartRadius: 20,
            borderTopEndRadius: 20,
            height: 'auto',
            // paddingTop: 10,
            minHeight: '75%',
            // backgroundColor: '#0A0A0A',
          },
        }}>
        <View style={{flex: 1, paddingTop: 10}}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'space-between',
              flexDirection: 'row',
              marginHorizontal: 25,
            }}>
            <View />
            <Text
              style={{
                color: '#4A4A4A',
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 22,
                marginTop: 18,
                marginLeft: 14,
              }}>
              Read
            </Text>
            <TouchableOpacity
              style={{marginTop: 22.79}}
              onPress={() => {
                readRef.current.close();
              }}>
              <Image
                source={IMAGES.CLOSE_ICON}
                style={{width: 22, height: 22}}
              />
            </TouchableOpacity>
          </View>

          <View
            style={{height: 0.6, backgroundColor: '#4A4A4A', marginTop: 15}}
          />
          <View
            style={{
              flex: 1,
              marginTop: 15,
              marginHorizontal: 25,
              marginBottom: 30,
            }}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 15,
                  color: COLORS.GRAY_29,
                }}>
                {songData?.description}
              </Text>
            </ScrollView>
          </View>
        </View>
      </RBSheet>
    </View>
  );
};

export default MeditationMusicPage;

const styles = StyleSheet.create({
  sliderContainer: {
    flex: 1,
    alignItems: 'stretch',
    justifyContent: 'center',
    marginTop: 13,
    borderRadius: 14,
  },
  readModalView: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    height: '75%',
  },
});
{
  /* <FontAwesomeIcon
            onPress={async () => {
              handlePlay()
              if (State.Playing == playbackState.state) {
                await TrackPlayer.pause();

              } else {
                if (
                  progress.position.toFixed(0) == progress.duration.toFixed(0)
                ) {
                  // currentIndex = 0;
                  setCurrentIndex(0);
                  await TrackPlayer.skip(0);
                }
                await TrackPlayer.play();
              }
              // let data=await TrackPlayer.getQueue()
              // showLog(data);
            }}
            name={State.Playing == playbackState.state?"pause-circle":"play-circle"}
            style={{color: '#4A4A4A', fontSize: 50}}
          /> */
}
