import {
  StyleSheet,
  Text,
  View,
  Image,
  ImageBackground,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import COLORS from '../../constants/Colors';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
// import {getMusicList} from './MusicScreenAPI';
import { useIsFocused } from '@react-navigation/native';
import FastImage from 'react-native-fast-image';
import { handlePress } from '../HomeScreen/home';
import { getMusicList } from './MusicScreenAPI';
import { showLog } from '../../utils/functions/commons';
import { _appScreens } from '../_names';
import { goBack } from '../_index';

const MusicScreen = ({ navigation }) => {
  // const {logEvent} = useAnalytics("Music_Screen");

  const limit = 10;
  const [musicList, setMusicList] = useState([]);
  const [recentList, setRecentList] = useState([]);
  const [musicTotalList, setMusicTotalList] = useState(0);
  let [page, setPage] = useState(1);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const isFoccused = useIsFocused();
  const [loading, setloading] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    getList();

  }, [isFoccused]);
  const getList = () => {
    setloading(true)

    getMusicList({ page: page, limit: limit }).then(item => {
      if (item?.success) {
        if (musicList?.length > 0 && page > 1) {
          setMusicList([...musicList, ...item?.result?.list]);
          setloading(false)

        } else {
          console.log("hit2")
          setMusicList(item?.result?.list);
          setloading(false)

        }
        setRecentList(item?.result?.recentList);
        setMusicTotalList(item?.result?.total)
        setloading(false)
      } else if (item?.code == 404 && !isSigningOut) {
        signOut({ navigation })
        setIsSigningOut(true);
        return;
      }
    });
  };
  const loadMoreData = () => {
    if (page < Math.ceil(musicTotalList / limit) && musicTotalList >= limit) {
      setPage(page + 1);
      page = page + 1;
      getList();
    }
  };


  return (
    <>
      <View style={styles.mainConatiner}>
        <ScrollView
          contentContainerStyle={{ paddingTop: 0 }}

          showsVerticalScrollIndicator={false}
          onScroll={(e) => {
            let paddingToBottom = 10;
            paddingToBottom += e.nativeEvent.layoutMeasurement.height;
            var currentOffset = e.nativeEvent.contentOffset.y;
            var direction = currentOffset > this.offset ? "down" : "up";
            if (direction === "up") {
              if (
                e.nativeEvent.contentOffset.y >=
                e.nativeEvent.contentSize.height - paddingToBottom
              ) {
                loadMoreData();
              }
            }
          }}
        >
          <View style={{ position: 'relative' }}>

            <FastImage
              style={{
                height: 400,
                width: '100%',
                marginTop: -StatusBar.currentHeight || 0,
              }}
              resizeMode='cover'
              source={IMAGES.MUSIC_WELCOME_PAGE}
            />

            <View style={{
              position: 'absolute',
              top: Platform.OS === 'ios' ? (StatusBar.currentHeight || 0) + 70 : (20),
              left: 20,
              zIndex: 2,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '55%'

            }}>
              <TouchableOpacity
                onPress={() => {
                  handlePress();
                  goBack()
                }}
                style={{
                  padding: 10,
                }}>
                <Image
                  style={{
                    height: 20,
                    width: 20,
                    tintColor: COLORS.WHITE
                  }}
                  source={IMAGES.BACK_ICON}
                  resizeMode="contain"
                />
              </TouchableOpacity>
              <Text style={{ color: COLORS.WHITE, fontSize: 22, fontFamily: FONTS.FONT_REGULAR, alignSelf: 'center', fontWeight: '600' }}>Binurals</Text>
            </View>
            {recentList?.length !== 0 && (
              <View style={{
                position: 'absolute',
                bottom: -20,
                left: 0,
                right: 0,
                zIndex: 1
              }}>
                <View style={{ flexDirection: 'row', marginHorizontal: 24 }}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {recentList?.map(item => {
                      return (
                        <TouchableOpacity
                          onPress={() => {
                            handlePress();
                            navigation.navigate(_appScreens.musicPlayerScreen, {
                              music_id: item,
                            })
                          }}
                          style={{
                            alignItems: 'center',
                            marginRight: 10,
                            borderRadius: 12,
                          }}>
                          <ImageBackground
                            style={{
                              height: responsiveHeight(12),
                              width: responsiveWidth(25),
                              justifyContent: 'flex-end',
                              borderRadius: 12,
                              ...Platform.select({
                                ios: {
                                  shadowColor: '#000',
                                  shadowOffset: { width: 0, height: 2 },
                                  shadowOpacity: 0.25,
                                  shadowRadius: 3.84,
                                },
                                android: {
                                  elevation: 5,
                                },
                              }),
                            }}
                            source={{ uri: item?.musicMedia?.musicImage }}
                            resizeMode="cover"
                            imageStyle={{ borderRadius: 12 }}>
                            <View
                              style={{
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                marginHorizontal: 10,
                                alignItems: 'center',
                                marginBottom: 8,
                              }}>
                              <Text
                                style={{
                                  fontSize: 12,
                                  fontFamily: FONTS.FONT_REGULAR,
                                  color: COLORS.WHITE,
                                }}>
                              </Text>
                              <Image
                                style={{ height: 35, width: 35 }}
                                source={IMAGES.PLAY_VIDEO_ICON}
                              />
                            </View>
                          </ImageBackground>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>
            )}
          </View>

          <View style={{ flexDirection: 'column', justifyContent: 'space-between', marginHorizontal: 25, marginTop: 40 }}>
            <Text style={[styles.greetingStyle]}>
              Binural Music
            </Text>
            <Text style={{ color: `${COLORS.GRAY_29}80`, fontSize: 15, fontFamily: FONTS.FONT_REGULAR, marginTop: 5 }}>
              Just for you            </Text>
          </View>
          <View style={{ marginBottom: 20 }}>
            {musicList?.map(item => {
              return (
                <TouchableOpacity onPress={() => {
                  handlePress();
                  navigation.navigate(_appScreens.musicPlayerScreen, { music_id: item })
                }}
                  style={[
                    {
                      flexDirection: 'row',
                      overflow: 'hidden',
                      alignItems: 'center',
                      paddingHorizontal: 17,
                      paddingVertical: 10,
                      marginTop: 20,
                    },
                    styles.listMainContainer,
                  ]}>
                  <Image
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 10,
                    }}
                    resizeMode="cover"
                    source={{ uri: item?.musicImage }}
                  />
                  <View
                    style={{
                      flex: 1,
                      marginLeft: 25,
                      marginRight: 17,
                      paddingTop: 7,
                      paddingBottom: 8,
                    }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 18,
                        color: COLORS.BLACK,
                        fontWeight: '600',
                        fontFamily: FONTS.FONT_REGULAR,
                      }}>
                      {item?.title}
                    </Text>

                    <Text
                      style={{
                        marginTop: 8,
                        fontSize: 14,
                        color: COLORS.GRAY_29,
                        fontFamily: FONTS.FONT_REGULAR,
                      }}>
                      {item?.musicMedia} Music
                    </Text>
                  </View>
                  <Image
                    style={{ height: 32, width: 32 }}
                    source={IMAGES.BLACK_PLAY_ICON}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

    </>
  );
};

export default MusicScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  mainConatiner: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
    paddingBottom: 35
  },
  favoriteContainer: {
    marginTop: 20,
    marginHorizontal: 25,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingRight: 16,
    paddingLeft: 17,
    paddingTop: 14,
    paddingBottom: 13,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#4A4A4A',
    backgroundColor: '#FFF6F6', // Start color of the gradient
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.05)',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 5,
      },
      android: {
        elevation: 3, // Adjust as needed
      },
    }),
  },
  remindersHeaderContainer: {
    backgroundColor: COLORS.BACKGROUND_COLOR,
    paddingTop: 8,
    paddingBottom: 7,
    paddingHorizontal: 25,
    marginTop: 22,
  },
  greetingStyle: {
    fontSize: 20,
    fontFamily: FONTS.FONT_REGULAR,
    color: COLORS.BLACK,
    fontWeight: 'bold',
    marginBottom: 3
  },
  listMainContainer: {
    marginHorizontal: 25,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: 'rgba(74, 74, 74, 0.30)',
    backgroundColor: '#FFF',
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.05)',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 5,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  boxShadow: {
    backgroundColor: '#FFFFFFE5',
    height: 50,

    ...Platform.select({
      ios: {
        shadowColor: '#0A0A0A',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.10,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
      },
    }),
  }
});
