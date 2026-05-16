import {
  StyleSheet,
  Text,
  View,
  StatusBar,
  TouchableOpacity,
  Image,

} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import StatusBarComponent from '../../components/statusbar/StatusBarComponent';
import IMAGES from '../../constants/Images';
import {
  responsiveHeight,
} from 'react-native-responsive-dimensions';
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';
import TrackPlayer, {
  AppKilledPlaybackBehavior,
  Capability,
  State,
  usePlaybackState,
  useProgress,
} from 'react-native-track-player';
import Slider from 'react-native-sliders';
import { showLog, showToast } from '../../utils/functions/commons';
import { useIsFocused, useFocusEffect } from '@react-navigation/native';
import {
  addFavoritesSong,
  addRecentMusic,
  getSongsList,
} from '../../screens/MusicScreen/MusicScreenAPI';
import { FlatList } from 'react-native-gesture-handler';
import RBSheet from 'react-native-raw-bottom-sheet';
import { handlePress } from '../../screens/HomeScreen/home';
import { goBack } from '../../screens/_index';
const MusicHeaderComponent = ({
  style,
  children,
  navigation,
  music_id,
  favourites,
}) => {
  const marginTop = StatusBar.currentHeight || 0;
  let [currentIndex, setCurrentIndex] = useState(0);
  let [currentid, setCurrentid] = useState('');
  let [currentidstable, setCurrentidstabe] = useState('');
  const [isDisabled, setIsDisabled] = useState(false);
  let [shuffleprogress, setShuffleprogress] = useState('');
  const playbackState = usePlaybackState();
  let progress = useProgress();
  const [isVisible, setIsVisible] = useState(false);
  const isFoccused = useIsFocused();
  const [shuffle, setShuffle] = useState(false);
  const SleepTimerRef = useRef();

  const format = seconds => {
    let mins = parseInt(seconds / 60)
      .toString()
      .padStart(2, '0');
    let secs = (Math.trunc(seconds) % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };
  // showLog(currentIndex);
  useEffect(() => {
    setupPlayer();
  }, []);

  // Stop player when screen is unfocused
  useFocusEffect(
    React.useCallback(() => {
      // No action on focus
      return () => {
        TrackPlayer.pause();
        TrackPlayer.reset();
      };
    }, [])
  );

  const [songList, setSongList] = useState([]);
  useEffect(() => {
    if (!shuffle) getList();
  }, [shuffle]);

  const getList = async () => {
    if (!favourites)
      getSongsList(music_id?._id).then(async item => {
        const originalArray = item?.result?.list;

        const newArray = originalArray.map(
          (
            {
              title,
              musicImage,
              musicMedia,
              _id,
              id,
              isfavorites,
              musicDuration,
            },
            index,
          ) => ({
            title,
            artist: 'Unknown',
            artwork: musicImage,
            url: musicMedia,
            id: _id || id || index.toString(),
            isfavorites: isfavorites,
            musicDuration: musicDuration,
          }),
        );
        setSongList(newArray);
        // setMasterData(newArray)
        await TrackPlayer.setQueue(newArray);
      });
    else {
      const data = {
        title: music_id?.musicMedia?.title,
        artist: 'Unknown',
        artwork: music_id?.musicMedia?.musicImage,
        url: music_id?.musicMedia?.musicMedia,
        id: music_id?.musicMedia?._id,
        isfavorites: music_id?.isfavorites,
        musicDuration: music_id?.musicMedia?.musicDuration,
      };
      setSongList([data]);
      // setMasterData([data]);
      await TrackPlayer.reset();
      await TrackPlayer.add(data);
    }
  };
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

        // Capabilities that will show up when the notification is in the compact form on Android
        // compactCapabilities: [Capability.Play, Capability.Pause],

        // Icons for the notification on Android (if you don't like the default ones)
      });
      // showLog("qw123",songList);

      await TrackPlayer.add([]);
      //
    } catch (e) {
      showLog(e);
    }
  };
  const handleFavorite = async () => {
    const body = {
      musicMediaId: songList[currentIndex]?.id,
    };
    addFavoritesSong(body)
      .then(item => {
        showLog(item);
        showToast(item?.message);
        const newArray = [...songList];
        // Update the specific object within the array
        newArray[currentIndex] = {
          ...newArray[currentIndex],
          isfavorites: newArray[currentIndex]?.isfavorites === 0 ? 1 : 0,
        };
        // Set the modified array back to state
        setSongList(newArray);
      })
      .catch(err => {
        showLog(err);
      });
  };
  // console.log('heelokhausal',currentid,progress?.position,songList[0]?.id)

  const handleShuffle = async () => {
    setIsDisabled(true);
    setTimeout(() => {
      setIsDisabled(false);
    }, 4000);
    if (!shuffle) {
      await TrackPlayer.pause();
      currentidstable = songList[0]?.id;
      setCurrentidstabe(currentidstable);
      const idfinal = currentid ? currentid : currentidstable;
      const currentPosition = progress.position;
      let queue1 = await TrackPlayer.getQueue();
      let queue = await TrackPlayer.getQueue();

      await TrackPlayer.reset();
      await TrackPlayer.seekTo(currentPosition);
      queue1.sort(() => Math.random() - 0.5);

      const index = queue1.findIndex(obj => obj.id === idfinal);

      if (index !== -1) {
        const matchedObject = queue1.splice(index, 1)[0];
        queue1.unshift(matchedObject);
      }

      setSongList(queue1);
      await TrackPlayer.add(queue1);
      await TrackPlayer.play();

      setShuffle(true);
      setCurrentIndex(0);
    } else {
      await TrackPlayer.reset();
      await TrackPlayer.play();

      setShuffle(false);

      setCurrentIndex(0);
    }
  };

  useEffect(() => {
    if (State.Playing == playbackState) {
      if (progress.position.toFixed(0) == progress.duration.toFixed(0)) {
        if (currentIndex < songList.length) {
          // currentIndex = currentIndex + 1;
          setCurrentIndex(currentIndex + 1);
        } else {
          // currentIndex = 0;
          setCurrentIndex(0);
        }
      }
    }
  }, []);

  // showLog();
  return (
    <View style={[{ flex: 1 }, style]}>
      <View style={{}}>
        <View style={{ marginTop: responsiveHeight(2) }}>

          <View style={styles.heading}>
            <TouchableOpacity
              onPress={() => {
                handlePress();
                goBack()
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 10,
                marginLeft:10,
                // marginLeft: -10,
              }}>
              <Image
                style={{ height: 22, width: 22 }}
                source={IMAGES.BACK_ICON}
                resizeMode="contain"
              />
            </TouchableOpacity>

            <Text
              numberOfLines={1}
              style={{
                fontSize: 20,
                fontFamily: FONTS.FONT_REGULAR,
                color: '#444444',
                fontWeight: '500',
              }}>
              {favourites ? music_id?.title : music_id?.title}
            </Text>
          </View>

          <View style={{}}>
            <View style={{
              marginHorizontal: 38,
              marginVertical: 30,
            }}>
              <Image
                style={{
                  borderRadius: 40,
                  height: responsiveHeight(38),
                }}
                source={{
                  uri: favourites
                    ? music_id?.musicImage
                    : songList[currentIndex]?.artwork,
                }}
                resizeMode="cover"
              />
            </View>
            <View style={{
              marginHorizontal: 38,
              marginBottom: 10
            }}>
              <Text
                style={{
                  color: COLORS.GRAY_29,
                  fontSize: 20,
                  fontFamily: FONTS.FONT_REGULAR,
                  fontWeight: '500',
                  marginBottom: 10
                }}>
                {songList[currentIndex]?.title}
              </Text>
              <View style={{ width: '100%', marginTop: 15 }}>

                <Slider
                  style={{ width: '100%', height: 4, alignSelf: 'center' }}
                  value={progress.position}
                  minimumValue={0}
                  maximumValue={progress.duration}
                  minimumTrackTintColor={COLORS.PRIMARY_COLOR}
                  maximumTrackTintColor={COLORS.BLACK}
                  onSlidingComplete={async value => {
                    showLog('cvgchsgcvdsghc', value);
                    await TrackPlayer.seekTo(parseInt(value));
                  }}
                />
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    marginTop: 10,
                  }}>
                  <Text
                    style={{
                      color: COLORS.BLACK,
                      fontSize: 16,
                      fontFamily: FONTS.FONT_REGULAR,
                    }}>
                    {format(progress.position)}
                  </Text>
                  <Text
                    style={{
                      color: COLORS.BLACK,
                      fontSize: 16,
                      fontFamily: FONTS.FONT_REGULAR,
                    }}>
                    {format(progress.duration)}
                  </Text>
                </View>
              </View>
            </View>
            <FlatList
              data={songList}
              keyExtractor={(item, index) => item.id}
              scrollEnabled={false}
              renderItem={({ item, index }) => {
                return (
                  <TouchableOpacity
                    onPress={async () => {
                      handlePress();
                      setCurrentIndex(index);
                      setCurrentid(item?.id);
                      setCurrentidstabe('');

                      await TrackPlayer.skip(index);
                      await TrackPlayer.play();
                      let body = {
                        musicMediaId: item?.id,
                      };
                      addRecentMusic(body).then(it => {
                        showLog('qwertyuiuytrertyuiouytr', it);
                      });
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginHorizontal: 38,
                      marginTop: 10,
                    }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Image
                        style={{ width: 20, height: 20, marginBottom: 9 }}
                        source={IMAGES.BLACK_PLAY_ICON}
                      />
                      <Text
                        style={{
                          color: COLORS.GRAY_29,
                          fontSize: 20,
                          fontFamily: FONTS.FONT_REGULAR,
                          fontWeight: '500',
                          width: '80%',
                          marginBottom: 10
                        }}
                        numberOfLines={1}>
                        {item?.title}
                      </Text>
                    </View>
                    <Text
                      style={{
                        color: COLORS.GRAY_29,
                        fontSize: 20,
                        fontFamily: FONTS.FONT_REGULAR,
                      }}>
                      {item?.musicDuration || `2:30`}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
            {/* {songList.map((item,index) => {
              {showLog("sfghdfsgdfghsa",currentIndex,index)}
              return (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginHorizontal: 38,
                    marginTop: 10,
                  }}>
                  <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  
                    {index===currentIndex ? (
                      <Image
                        style={{width: 5, height: 7}}
                        source={IMAGES.CURRENTLY_PLAY_ICON}
                      />
                    ) : (
                      <View
                        style={{
                          height: 5,
                          width: 5,
                          borderRadius: 3,
                          backgroundColor: '#4A4A4A',
                        }}
                      />
                    )}

                    <Text
                      style={{
                        color: COLORS.GRAY_29,
                        fontSize: 16,
                        fontFamily: FONTS.FONT_REGULAR,
                        marginLeft: 10,
                      }}>
                      {item?.title}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: COLORS.GRAY_29,
                      fontSize: 16,
                      fontFamily: FONTS.FONT_REGULAR,
                    }}>
                    2:30
                  </Text>
                </View>
              );
            })} */}
          </View>

          <View
            style={[
              {
                marginHorizontal: 25,
                alignItems: 'center',
                paddingTop: 5,
                paddingBottom: 21,
                marginTop: 27,
                borderRadius: 12,
                marginBottom: 20,
              },
              styles.container1
            ]}>


            {/* <View
              style={{
                width: '80%',
                justifyContent: 'space-between',
                flexDirection: 'row',
                marginTop: 24,
              }}>
              <TouchableOpacity disabled={isDisabled} onPress={handleShuffle}>
                <Image
                  style={{width: 24, height: 20}}
                  source={IMAGES.SHUFFEL_ICON}
                  tintColor={shuffle ? COLORS.PRIMARY_COLOR : COLORS.GRAY_29}
                  resizeMode="contain"
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  // showLog(songList[currentIndex])
                  handleFavorite();
                }}>
                <Image
                  style={{width: 24, height: 22}}
                  source={
                    songList[currentIndex]?.isfavorites
                      ? IMAGES.FILLED_FAVOURITES_ICON
                      : IMAGES.FAVORITES_ICON
                  }
                  // tintColor={ ?COLORS.PRIMARY_COLOR:COLORS.GRAY_29}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View> */}
            <View
              style={{
                width: '90%',
                justifyContent: 'space-between',
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 12,
              }}>
              <TouchableOpacity disabled={isDisabled} onPress={() => {
                handlePress();
                handleShuffle()
              }}>
                <Image
                  style={{ width: 50, height: 50 }}
                  source={IMAGES.NEW_SHUFFLE_ICON}
                  resizeMode="contain"
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={async () => {
                  handlePress();
                  // showLog("qwerewew",currentIndex,songList.length-1);
                  if (currentIndex != 0) {
                    // currentIndex = currentIndex - 1;
                    setCurrentIndex(currentIndex - 1);
                  }
                  await TrackPlayer.skipToPrevious();
                }}>
                <Image
                  style={{ width: 20, height: 20 }}
                  source={IMAGES.NEW_PREVIOUS_ICON}
                  resizeMode="contain"
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={async () => {
                  handlePress();
                  if (State.Playing == playbackState.state) {
                    let list = await TrackPlayer.getQueue();
                    await TrackPlayer.pause();
                  } else {
                    let list = await TrackPlayer.getQueue();
                    // await TrackPlayer.skip(currentIndex);
                    await TrackPlayer.play();
                    let body = {
                      musicMediaId: songList[currentIndex]?.id,
                    };
                    addRecentMusic(body).then(it => {
                      showLog('qwertyuiuytrertyuiouytr', it);
                    });
                  }
                }}>
                <Image
                  style={{ width: 70, height: 70 }}
                  source={
                    State.Playing !== playbackState.state
                      ? IMAGES.NEW_PLAY_ICON
                      : IMAGES.PAUSE_AND_PLAY_ICON
                  }
                  resizeMode="contain"
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={async () => {
                  handlePress();
                  showLog('qwerewew', currentIndex, songList.length);
                  if (currentIndex < songList.length - 1) {
                    // currentIndex = currentIndex + 1;
                    showLog('qwerewew', currentIndex, songList.length);
                    await TrackPlayer.skipToNext();
                    await TrackPlayer.play();
                    setCurrentIndex(currentIndex + 1);
                  } else {
                    // currentIndex = 0;
                    setCurrentIndex(0);
                    await TrackPlayer.skip(0);
                    await TrackPlayer.play();
                  }
                  // if (currentIndex == songList.length - 1) {

                  //   // await TrackPlayer.skipToNext()
                  // } else {

                  // }
                }}>
                <Image
                  style={{ width: 20, height: 20 }}
                  tintColor={COLORS.GRAY_29}
                  source={IMAGES.NEW_NEXT_ICON}
                  resizeMode="contain"
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  handlePress();
                  SleepTimerRef.current.open()
                }}
              >
                <Image
                  style={{ width: 50, height: 50 }}
                  source={IMAGES.NEW_SLEEP_TIMER_ICON}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>
          </View>
          {/* </ScrollView> */}
        </View>
      </View>

      <StatusBarComponent darkStyle={true} />
      {children}
      <RBSheet
        ref={SleepTimerRef}
        onClose={() => { }}
        closeOnDragDown={false}
        closeOnPressMask={true}
        height={350}
        customStyles={{
          wrapper: {
            backgroundColor: '#00000028',
          },
          draggableIcon: {
            backgroundColor: '#0A0A0A',
          },
          container: {
            borderTopStartRadius: 16,
            borderTopEndRadius: 16,
            height: '35%',
            paddingTop: 10,
            paddingBottom: 20,
          },
        }}
      >
        <View style={{ flex: 1, backgroundColor: 'white' }}>
          {/* Header with close button */}
          <View style={{
            paddingHorizontal: 24,
            marginTop: 8,
            paddingBottom: 16,
            borderBottomWidth: 0.7,
            borderColor: '#4A4A4A80',
            flexDirection: 'row',
            alignItems: 'center',
          }}>
            <TouchableOpacity
              style={{
                position: 'absolute',
                left: 24,
                bottom: 10,
                zIndex: 1,
                padding: 5,
              }}
              onPress={() => {
                handlePress();
                SleepTimerRef.current.close()
              }}
            >
              <Image
                source={IMAGES.CLOSE_ICON}
                style={{
                  width: 20,
                  height: 20,
                }}
              />
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 20,
                fontFamily: FONTS.FONT_REGULAR,
                color: COLORS.BLACK,
                fontWeight: '500',
                textAlign: 'center'
              }}>
                Sleep Timer
              </Text>
            </View>
          </View>

          {/* Minutes Options */}
          <View style={{
            flex: 1,
            paddingVertical: 20,
            paddingHorizontal: 24,
          }}>
            {['5 minutes', '10 minutes', '15 minutes', '1 hour'].map((time, index) => (
              <TouchableOpacity
                key={index}
                style={{
                  paddingVertical: 12,
                  alignItems: 'center',
                }}
                onPress={() => {
                  // Handle time selection here
                  SleepTimerRef.current.close();
                }}
              >
                <Text style={{
                  fontSize: 20,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: COLORS.BLACK,
                  fontWeight: '500',
                }}>
                  {time}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </RBSheet>
    </View>
  );
};

export default MusicHeaderComponent;

const styles = StyleSheet.create({
  mainConatiner: {
    flex: 1,
    // backgroundColor:'green'
  },
  container1: {
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#0A0A0A',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  container: {
    height: responsiveHeight(35),
    borderBottomWidth: 1,
    borderBottomColor: '#FFF',
    overflow: 'visible',
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.10)',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 10,
      },
      android: {
        elevation: 5, // Adjust as needed
      },
    }),
  },
  heading: {
    flexDirection: 'row',
    width: '70%',
    alignItems: 'center',
    justifyContent: 'space-between',
    // marginHorizontal: 5,
    marginTop: 20,
    textAlign: 'center'
  },
});
