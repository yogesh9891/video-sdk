import {
  View,
  Text,
  ImageBackground,
  StatusBar,
  StyleSheet,
  Alert,
  Platform,
  TouchableOpacity,
  Image,
  ScrollView,
  Modal,
  TouchableWithoutFeedback,
  FlatList,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import LinearGradient from 'react-native-linear-gradient';
import FONTS from '../../constants/Fonts';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import IMAGES from '../../constants/Images';
import { getMeditationList, deductionFromAccount } from './MeditationAPI';
import { showLog, showToast } from '../../utils/functions/commons';
import { useDispatch, useSelector } from 'react-redux';
import { useIsFocused } from '@react-navigation/native';
import COLORS from '../../constants/Colors';
import { BlurView } from '@react-native-community/blur';
import { getAvailableAmount } from '../../redux/features/paymentSlice';
// import {getMembershipStatus} from '../DrawerScreens/Membership/memberShipAPI';
import RBSheet from 'react-native-raw-bottom-sheet';
import FastImage from 'react-native-fast-image';
import MainButton from '../../components/ButtonComponent/MainButton';
import { useAnalytics } from '../../hooks/useAnalytics';
import { handlePress } from '../HomeScreen/home';
import { _appScreens } from '../_names';
import { navigate } from '../_index';
import { getMembershipStatus } from '../Membership/memberShipAPI';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
// import { title } from 'process';

const MeditationHomePage = ({ navigation }: { navigation: any }) => {
  const { logEvent } = useAnalytics('Meditation_HomePage');

  const [modalcall, setmodalcall] = useState(false);
  const [unlock, setunlock] = useState(false);
  const [selectedItem, setSelectedItem] = useState('');
  const userData = useSelector(item => item?.userData?.userData);
  const [greeting, setGreeting] = useState('Good Morning!');
  const [meditationList, setMeditationList] = useState([]);
  const [recentList, setRecentList] = useState([]);
  const availableCoin = useSelector(it => it?.user?.user?.wallet);
  const dispatch = useDispatch();
  const charges = useSelector(it => it?.userData?.charges);
  const [title, settitle] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [freeStatus, setFreeStatus] = useState(false);
  const historyRef = useRef();
  const [srcImage, setsrcImage] = useState('');
  const [modalcall2, setmodalcall2] = useState(false);
  const [freeCountLeft, setfreeCountLeft] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [mediaItem, setmediaItem] = useState('');
  const isFoccused = useIsFocused();
  useEffect(() => {

    getList();
    getMembership();
    let greet = getTimeOfDay();
    setGreeting(greet);
  }, [isFoccused]);
  const getMembership = () => {
    getMembershipStatus({ checkFor: 'meditation' })
      .then(it => {
        console.log(" Meditaton it====>", JSON.stringify(it));
        if (it?.success) {
          setFreeStatus(
            it?.result?.activePlan?.planType === 'GOLD' ||
            it?.result?.isFirstFree,
          );
          setfreeCountLeft(it?.result?.meditationCount);
        } else if (it?.code == 404 && !isSigningOut) {
          setIsSigningOut(true);
          return;
        }
      })
      .catch(err => showLog(err));
  };
  const getTimeOfDay = () => {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) {
      return 'Good Morning';
    } else if (hour >= 12 && hour < 18) {
      return 'Good Afternoon';
    } else {
      return 'Good Evening';
    }
  };
  const getList = () => {
    getMeditationList()
      .then(item => {
        if (item?.code == 404 && !isSigningOut) {
          setIsSigningOut(true);
          return;
        }
        setMeditationList(item?.result?.list);
        setRecentList(item?.result?.recentList);
      })
      .catch(err => {
        showLog('Error:', err);
      });
  };

  const deductBalance = ({ reason, amount }) => {
    let formData = new FormData();
    formData.append('transactionFor', 'meditation');
    formData.append('walletDeductReason', reason);
    formData.append('coins', amount);
    deductionFromAccount(formData)
      .then(item => {
        showLog(item);
        // return
        if (item?.success) {
          navigation.navigate(NAVIGATION_KEYS.MEDITATION_MUSIC_PAGE, {
            selectedItem: selectedItem,
          });
          setmodalcall(false);
          historyRef.current.close();
          dispatch(getAvailableAmount());
        } else {
          showToast(item?.message);
        }
      })
      .catch(error => {
        showLog(error);
      });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFF1C1' }}>
      <View style={{ height: 250 }}>
        <ImageBackground source={IMAGES.MEDITATION_HOME_PAGE} style={{ flex: 1 }}>
          <LinearGradient
            colors={['rgba(255, 241, 193, 0.28)', '#FFF1C1']}
            style={styles.linearGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}>
            <View style={{ flexDirection: 'row', marginTop: 150, marginLeft: 25, justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'column' }}>
                <Text
                  style={{
                    color: '#000',
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 20,
                    fontWeight: '500'
                  }}
                >
                  99% already solve their
                </Text>
                <Text style={{
                  color: '#000',
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 20,
                  fontWeight: '500'
                }}>
                  problem
                </Text>
                <Text
                  style={{
                    color: '#000',
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 24,
                    marginTop: 20,
                    fontWeight: '600'
                  }}>
                  Try Vedic Pranayam
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  handlePress();
                  navigation.navigate(
                    _appScreens.meditationVedicPranayamPage
                  );
                }}>
                <Image source={IMAGES.PLAY_VIDEO_ICON} style={{ width: 80, height: 80 }} />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </ImageBackground>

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
          <TouchableOpacity
            onPress={() => {
              handlePress();
              navigation.goBack();
            }}>
            <Image source={IMAGES.MEDITATION_BACK_ICON} style={{ width: 30, height: 30 }} />
          </TouchableOpacity>


          <TouchableOpacity
            style={{
              backgroundColor: 'transparent',
              position: 'absolute',
              marginHorizontal: responsiveWidth(76.5),
            }}
            onPress={() => {
              handlePress();
              navigation.navigate(_appScreens.meditationDashboard);
            }}>
            <Image
              source={IMAGES.MEDITATION_DASHBOARD_IMAGE}
              style={{ height: 54, width: 54, alignSelf: 'center' }}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ marginTop: 9, flex: 1 }}>
        <ScrollView
          style={{ marginTop: 10 }}
          showsVerticalScrollIndicator={false}>
          {/* <TouchableOpacity
            style={{
              borderWidth: 0.5,
              borderColor: '#4A4A4A',
              backgroundColor: '#FFF6D7',
              borderRadius: 12,
              marginRight: 24,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginLeft: 24,
            }}
            onPress={() => {
              navigation.navigate(
                NAVIGATION_KEYS.MEDITATION_VEDIC_PRANAYAM_PAGE,
              );
            }}>
            <View
              style={{
                paddingTop: 11,
                paddingBottom: 8,
                paddingLeft: 11,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Image
                source={IMAGES.MEDITATION_PRANAYAM_ICON}
                style={{height: 29, width: 29, borderRadius: 10}}
                resizeMode="contain"
              />
              <Text
                style={{
                  color: '#4A4A4A',
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  marginLeft: 2,
                  marginBottom: 6,
                }}>
                Vedic Pranayam
              </Text>
            </View>

            <Image
              source={IMAGES.MEDITATION_PLAY_BACK_ICON}
              style={{height: 28, width: 28, marginRight: 15}}
              resizeMode="contain"
            />
          </TouchableOpacity> */}

          {recentList?.length > 0 && (
            <>
              {/* <TouchableOpacity
            style={{
              borderWidth: 0.5,
              borderColor: '#4A4A4A',
              backgroundColor: '#FFF6D7',
              borderRadius: 12,
              marginRight: 24,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
            onPress={() => {
              navigation.navigate(NAVIGATION_KEYS.MEDITATION_VEDIC_PRANAYAM_PAGE);
            }}>
            <View
              style={{
                paddingTop: 11,
                paddingBottom: 8,
                paddingLeft: 11,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Image
                source={IMAGES.MEDITATION_PRANAYAM_ICON}
                style={{height: 29, width: 29, borderRadius: 10}}
                resizeMode="contain"
              />
              <Text
                style={{
                  color: '#4A4A4A',
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  marginLeft: 2,
                  marginBottom: 6,
                }}>
                Vedic Pranayam
              </Text>
            </View>
  
            <Image
              source={IMAGES.MEDITATION_PLAY_BACK_ICON}
              style={{height: 28, width: 28, marginRight: 15}}
              resizeMode="contain"
            />
          </TouchableOpacity> */}
              <View
                style={{
                  marginTop: 17,
                }}>
                <View
                  style={{
                    borderBottomWidth: 0.6,
                    borderColor: '#000',
                    marginBottom: 12,
                    marginLeft: 24,
                  }}
                />
                <Text
                  style={{
                    color: '#000',
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 16,
                    marginLeft: 24,
                  }}>
                  Recents
                </Text>
                <View style={{ alignItems: 'flex-start' }}>
                  <FlatList
                    data={recentList}
                    keyExtractor={({ item, index }) => index}
                    horizontal={true}
                    showsHorizontalScrollIndicator={false}
                    renderItem={({ item, index }) => {
                      return (
                        <View
                          key={index}
                          style={{ marginTop: 8, marginBottom: 10 }}>
                          <View
                            style={{
                              marginRight: 15,
                              marginLeft: index == 0 ? 24 : 0,
                            }}>
                            <TouchableOpacity
                              onPress={() => {
                                if (freeStatus) {
                                  navigate(
                                    _appScreens.meditationMusicPage,
                                    { selectedItem: item?.recentMeditation },
                                  );
                                  setmodalcall(false);
                                } else {
                                  setmodalcall(true);
                                  setSelectedItem(item?.recentMeditation);
                                  settitle(item?.recentMeditation?.title);
                                  setsrcImage(
                                    item?.recentMeditation?.meditationImage,
                                  );
                                }
                              }}
                              style={{
                                // height: responsiveHeight(16),
                                // width: responsiveWidth(40),
                                alignItems: 'center',
                                borderWidth: 1,
                                borderRadius: 10,
                                borderColor: COLORS.WHITE,
                              }}>
                              <Image
                                source={
                                  item?.recentMeditation?.meditationImage
                                    ? {
                                      uri: item?.recentMeditation
                                        ?.meditationImage,
                                    }
                                    : IMAGES.TRAINING_SESSION_IMAGE
                                }
                                style={{
                                  height: responsiveHeight(16),
                                  width: responsiveWidth(44),
                                  borderRadius: 10,
                                }}
                                resizeMode="cover"></Image>
                            </TouchableOpacity>
                            <View
                              style={{ flexDirection: 'column', marginTop: 6 }}>
                              <Text
                                numberOfLines={1}
                                style={{
                                  fontFamily: FONTS.FONT_REGULAR,
                                  fontSize: 16,
                                  color: '#000',
                                  // borderWidth:1,
                                  width: responsiveWidth(40),

                                  // flex:1
                                }}>
                                {item?.recentMeditation?.title}
                              </Text>
                              <Text
                                style={{
                                  fontFamily: FONTS.FONT_REGULAR,
                                  fontSize: 12,
                                  color: '#000',
                                  marginTop: 2,
                                }}>
                                Vedic Meditation
                              </Text>
                            </View>
                          </View>
                        </View>
                      );
                    }}
                  />
                </View>
              </View>
            </>
          )}
          <View style={{ marginTop: 16, flex: 1 }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: 24,
            }}>
              <TouchableOpacity
                onPress={() => setSelectedCategory('All Categories')}
                style={{
                  borderWidth: 0.5,
                  borderColor: '#000',
                  backgroundColor: '#FFF6D7',
                  borderRadius: 12,
                  marginRight: 12,
                  padding: 10,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  color: selectedCategory === 'All Categories' ? '#C92F38' : COLORS.BLACK,
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                }}>
                  All Categories
                </Text>
              </TouchableOpacity>
              <View style={{
                width: 1.5,
                height: 35,
                backgroundColor: 'black',
                marginRight: 12,
              }} />
              <ScrollView
                horizontal={true}
                onScroll={() => {
                  handlePress();
                }}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: 24 }}
              >
                {['3 Minutes', '5 Minutes', '9 Minutes', '14 Minutes', '21 Minutes'].map((time, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => {
                      handlePress();
                      setSelectedCategory(time)
                    }}
                    style={{
                      borderWidth: 0.5,
                      borderColor: '#000',
                      backgroundColor: '#FFF6D7',
                      borderRadius: 12,
                      marginRight: 12,
                      padding: 10,
                      alignItems: 'center',
                      minWidth: 100,
                    }}
                  >
                    <Text style={{
                      color: selectedCategory === time ? '#C92F38' : COLORS.BLACK,
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                    }}>
                      {time}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={{ marginTop: 10 }}
          >
            <FlatList
              data={meditationList}
              keyExtractor={(item, index) => `section-${index}`}
              showsVerticalScrollIndicator={false}
              scrollEnabled={false}
              renderItem={({ item, index }) => {
                // Filter media based on selectedCategory
                const filteredMedia =
                  selectedCategory === "All Categories"
                    ? item?.meditationMedia
                    : item?.meditationMedia?.filter(
                      (media) => item?.title === selectedCategory
                    );

                if (!filteredMedia || filteredMedia.length === 0) return null;

                return (
                  <View style={{
                    marginTop: 30,
                    marginBottom: index === meditationList.length - 1 ? 60 : 0,
                  }}>
                    <View style={{
                      // borderBottomWidth: 0.6,
                      // borderColor: "#4A4A4A80",
                      // marginBottom: 12,
                      marginLeft: 24,
                    }} />
                    <Text style={{
                      color: '#000',
                      fontWeight: '600',
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      marginLeft: 24,
                      marginBottom: 5,
                    }}>
                      {item?.title}
                    </Text>
                    <Text style={{
                      color: '#000',
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 13,
                      marginLeft: 24,
                      marginBottom: 20,
                    }}>
                      START FROM BASIC THAT MATTERS
                    </Text>
                    {selectedCategory === "All Categories" ? (
                      // Horizontal scroll for All Categories
                      <ScrollView
                        horizontal
                        onScroll={() => {
                          handlePress();
                        }}
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ paddingLeft: 24, paddingRight: 24 }}
                      >
                        {filteredMedia.map((mediaItem, mediaIndex) => (
                          <View
                            key={`media-${mediaIndex}`}
                            style={{
                              marginRight: 15,
                              width: responsiveWidth(44),
                            }}>
                            <TouchableOpacity
                              onPress={() => {
                                handlePress();
                                if (freeStatus) {
                                  setmodalcall2(true);
                                  setmediaItem(mediaItem);
                                  setmodalcall(false);
                                } else {
                                  setmodalcall(true);
                                  setSelectedItem(mediaItem);
                                  settitle(mediaItem?.title);
                                  setsrcImage(mediaItem?.meditationImage);
                                }
                              }}
                              style={{
                                borderWidth: 1,
                                borderRadius: 10,
                                borderColor: COLORS.WHITE,
                              }}>
                              <Image
                                source={
                                  mediaItem?.meditationImage
                                    ? { uri: mediaItem?.meditationImage }
                                    : IMAGES.TRAINING_SESSION_IMAGE
                                }
                                style={{
                                  height: responsiveHeight(16),
                                  width: '100%',
                                  borderRadius: 10,
                                }}
                              />
                            </TouchableOpacity>
                            <View style={{ marginTop: 12, marginLeft: 10, flexDirection: 'row', alignItems: 'center' }}>
                              <Image
                                source={IMAGES.MEDITATION_PLAY_BACK_ICON}
                                style={{ height: 20, width: 20, marginRight: 15 }}
                                resizeMode="contain"
                              />
                              <Text
                                numberOfLines={1}
                                style={{
                                  fontFamily: FONTS.FONT_REGULAR,
                                  fontSize: 14,
                                  color: COLORS.BLACK,
                                }}>
                                {mediaItem?.title}
                              </Text>
                              {/* <Text
                          style={{
                            fontFamily: FONTS.FONT_REGULAR,
                            fontSize: 12,
                            color: "rgba(74, 74, 74, 0.50)",
                            marginTop: 2,
                          }}>
                          Vedic Meditation
                        </Text> */}
                            </View>
                          </View>
                        ))}
                      </ScrollView>
                    ) : (
                      // Grid layout for specific categories
                      <View style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        paddingHorizontal: 24,
                        justifyContent: 'space-between'
                      }}>
                        {filteredMedia.map((mediaItem, mediaIndex) => (
                          <View
                            key={`media-${mediaIndex}`}
                            style={{
                              width: responsiveWidth(42),
                              marginBottom: 5,
                            }}>
                            <TouchableOpacity
                              onPress={() => {
                                if (freeStatus) {
                                  setmodalcall2(true);
                                  setmediaItem(mediaItem);
                                  setmodalcall(false);
                                  setmodalcall(false);
                                } else {
                                  setmodalcall(true);
                                  setSelectedItem(mediaItem);
                                  settitle(mediaItem?.title);
                                  setsrcImage(mediaItem?.meditationImage);
                                }
                              }}
                              style={{
                                borderWidth: 1,
                                borderRadius: 10,
                                borderColor: COLORS.WHITE,
                              }}>
                              <Image
                                source={
                                  mediaItem?.meditationImage
                                    ? { uri: mediaItem?.meditationImage }
                                    : IMAGES.TRAINING_SESSION_IMAGE
                                }
                                style={{
                                  height: responsiveHeight(16),
                                  width: '100%',
                                  borderRadius: 10,
                                }}
                              />
                            </TouchableOpacity>
                            <View style={{ marginTop: 12, flexDirection: 'row', }}>
                              <Image
                                source={IMAGES.MEDITATION_PLAY_BACK_ICON}
                                style={{ height: 20, width: 20, marginRight: 8 }}
                                resizeMode="contain"
                              />
                              <Text
                                numberOfLines={1}
                                style={{
                                  fontFamily: FONTS.FONT_REGULAR,
                                  fontSize: 14,
                                  color: COLORS.BLACK,
                                }}>
                                {mediaItem?.title}
                              </Text>
                              {/* <Text
                          style={{
                            fontFamily: FONTS.FONT_REGULAR,
                            fontSize: 12,
                            color: "rgba(74, 74, 74, 0.50)",
                            marginTop: 2,
                          }}>
                          Vedic Meditation
                        </Text> */}
                            </View>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                );
              }}
            />
          </ScrollView>
        </ScrollView>
      </View>
      <Modal animationType="slide" transparent={true} visible={modalcall}>
        <TouchableWithoutFeedback
          onPress={() => {
            handlePress();
            setmodalcall(false);
          }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              backgroundColor: '#4A4A4A30',
            }}>
            <View style={styles.modalView}>
              <LinearGradient
                colors={['#FFF1C1', '#FFFBEB']}
                style={styles.linearGradientModal}
                start={{ x: 0, y: 1 }}
                end={{ x: 0, y: 0 }}>
                <View
                  style={{
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexDirection: 'row',
                    marginHorizontal: 24,
                  }}>
                  <View />
                  <Text
                    style={{
                      color: '#4A4A4A',
                      fontFamily: FONTS.FONT_MEDIUM,
                      fontSize: 16,
                      marginTop: 20,
                      marginLeft: responsiveWidth(4),
                    }}>
                    Vedic Meditation
                  </Text>
                  <TouchableOpacity
                    style={{ marginTop: 22 }}
                    onPress={() => {
                      handlePress();
                      setmodalcall(false);
                    }}>
                    <Image
                      source={IMAGES.CLOSE_ICON}
                      style={{ width: 19, height: 19 }}
                    />
                  </TouchableOpacity>
                </View>

                <View
                  style={{
                    height: 1,
                    backgroundColor: '#4A4A4A80',
                    marginTop: 15,
                  }}
                />

                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 16,
                    color: '#4A4A4A',
                    marginTop: 16,
                    textAlign: 'center',
                    marginHorizontal: 35,
                  }}>
                  {`Unlock each for ${charges?.meditationChages?.single || 0
                    } coins or get complete access at just ${charges?.meditationChages?.full || 0
                    } coins`}
                </Text>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginTop: 35,
                    marginHorizontal: 23,
                    justifyContent: 'space-evenly',
                  }}>
                  <View
                    style={{
                      flexDirection: 'column',
                      alignItems: 'center',
                      marginRight: 20,
                    }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{ height: 24, width: 24, marginRight: 8 }}
                      />
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_MEDIUM,
                          fontSize: 20,
                          color: '#4A4A4A',
                          marginRight: 4,
                        }}>
                        {charges?.meditationChages?.single || 0}
                      </Text>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_REGULAR,
                          fontSize: 16,
                          color: '#4A4A4A',
                        }}>
                        coins
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={{
                        backgroundColor: '#C92F38',
                        height: 40,
                        width: 130,
                        marginTop: 8,
                        borderRadius: 8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 30,
                      }}
                      onPress={() => {
                        // deductBalance({reason:title,amount:charges?.meditationChages?.single})
                        setmodalcall(false), historyRef.current.open();
                      }}>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_REGULAR,
                          color: '#FFF',
                          fontSize: 16,
                        }}>
                        Unlock
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View
                    style={{
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{ height: 24, width: 24, marginRight: 8 }}
                      />
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_MEDIUM,
                          fontSize: 20,
                          color: '#4A4A4A',
                          marginRight: 4,
                        }}>
                        {charges?.meditationChages?.full || 0}
                      </Text>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_REGULAR,
                          fontSize: 16,
                          color: '#4A4A4A',
                        }}>
                        coins
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate(NAVIGATION_KEYS.MEMBERSHIP_SCREEN)
                      }
                      style={{
                        backgroundColor: '#C92F38',
                        height: 40,
                        width: 130,
                        marginTop: 8,
                        borderRadius: 8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 30,
                      }}>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_REGULAR,
                          color: '#FFF',
                          fontSize: 16,
                        }}>
                        Full Access
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </LinearGradient>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
      <Modal animationType="slide" transparent={true} visible={modalcall2}>
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            backgroundColor: '#4A4A4A30',
          }}>
          <View style={styles.modalView2}>
            <View
              style={{
                alignItems: 'center',
                justifyContent: 'space-between',
                flexDirection: 'row',
                marginHorizontal: 24,
              }}>
              <View />
              <Text
                style={{
                  color: '#4A4A4A',
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 16,
                  marginTop: 20,
                  marginLeft: responsiveWidth(4),
                }}>
                Enjoy 3 Free Unlocks!
              </Text>
              <TouchableOpacity
                style={{ marginTop: 22 }}
                onPress={() => {
                  setmodalcall2(false);
                }}>
                <Image
                  source={IMAGES.CLOSE_ICON}
                  style={{ width: 19, height: 19 }}
                />
              </TouchableOpacity>
            </View>

            <View
              style={{
                height: 1,
                backgroundColor: '#4A4A4A80',
                marginTop: 15,
              }}
            />
            <Text style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: '#4A4A4A',
              textAlign: 'center',
              marginHorizontal: 24,
              marginTop: 16,
            }}>
              You’re about to use {freeCountLeft + 1} of your 3 free unlocks.After this, you’ll have {2 - freeCountLeft} free unlocks remaining. Make the most of your free access! </Text>

            <TouchableOpacity
              onPress={() => {
                console.log("selectedItem", selectedItem)
                setmodalcall2(false);
                navigate(
                  _appScreens.meditationMusicPage,
                  { selectedItem: mediaItem }
                );
                setmodalcall2(false);
              }}
              style={{
                marginTop: 30,
                padding: 10,
                backgroundColor: '#c92f38',
                borderRadius: 8,
                width: '30%',
                alignItems: 'center',
                alignSelf: 'center',
              }}>
              <Text style={{ color: 'white', fontWeight: '500' }}>Unlock Now</Text>
            </TouchableOpacity>


          </View>

        </View>
      </Modal>
      <RBSheet
        ref={historyRef}
        animationType="slide"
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
            paddingTop: 10,
          },
        }}>
        <View style={{ paddingTop: 10, paddingBottom: 24 }}>
          <Text
            style={{
              textAlign: 'center',
              color: '#4A4A4A',
              fontFamily: FONTS.FONT_MEDIUM,
              fontSize: 20,
              marginBottom: 17,
            }}>
            Vedic Meditation
          </Text>

          {/* <View
            style={{ borderBottomWidth: 0.5, borderBottomColor: '#4A4A4A80' }}
          />
          <View
            style={{
              borderBottomWidth: 0.5,
              borderBottomColor: '#4A4A4A80',
              marginTop: 12,
            }}
          /> */}

          <View style={{ flexDirection: 'row' }}>
            <View
              style={{
                marginTop: 27,
                flexDirection: 'row',
                alignItems: 'center',
                marginLeft: 40,
                width: '40%',
              }}>
              <FastImage
                source={
                  srcImage ? { uri: srcImage } : IMAGES.TRAINING_SESSION_IMAGE
                }
                style={{ height: 60, width: 62 }}
                resizeMode="cover"
              />
              <Text
                style={{
                  color: '#4A4A4A',
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  marginLeft: 12,
                  width: '50%',
                }}
                numberOfLines={2}>
                {title}
              </Text>
            </View>
            <View
              style={{
                marginTop: 27,
                flexDirection: 'column',
                alignItems: 'center',
                marginLeft: 90,
              }}>
              <Image
                source={IMAGES.VEDIC_COIN}
                style={{ height: 38, width: 38 }}
                resizeMode="cover"
              />
              <Text
                style={{
                  color: '#4A4A4A',
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  marginTop: 10,
                }}>
                {charges?.meditationChages?.single} coins
              </Text>
            </View>
          </View>

          <View
            style={{
              borderBottomWidth: 0.7,
              borderColor: '#4A4A4A',
              marginTop: 25,
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginHorizontal: 25,
              marginVertical: 11,
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 16,
                color: COLORS.GRAY_29,
              }}>
              Vedic Meet Wallet :{' '}
            </Text>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center' }}
              onPress={() => {
                navigation.navigate(NAVIGATION_KEYS.MY_WALLET_SCREEN),
                  historyRef.current.close();
              }}>
              <Image
                source={IMAGES.VEDIC_COIN}
                style={{ height: 20, width: 20, marginRight: 5 }}
                resizeMode="contain"
              />
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: COLORS.GRAY_29,
                }}>
                {availableCoin.toFixed(2)} coins
              </Text>
              <Image
                source={IMAGES.RIGHT_ICON}
                style={{
                  height: 12,
                  width: 12,
                  marginLeft: 8,
                  marginTop: Platform.OS == 'android' ? 3 : 2,
                }}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
          <View style={{ borderBottomWidth: 0.7, borderColor: '#4A4A4A' }} />
          <View style={{ marginLeft: 24, marginRight: 24, marginTop: 12 }}>
            <Text
              style={{
                color: '#4A4A4A',
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 12,
              }}>
              By tapping "Unlock", you accept the following Vedic Meet Payments.
            </Text>
          </View>

          <MainButton
            title={'Unlock'}
            containerStyle={{
              marginHorizontal: 25,
              marginTop: 22,
              paddingVertical: 9,
              borderRadius: 50,
            }}
            onPress={() =>
              deductBalance({
                reason: title,
                amount: charges?.meditationChages?.single,
              })
            }
          />
        </View>
      </RBSheet>

      {/* <View style={styles.boxShadow} /> */}
      <BlurView
        style={[
          {
            position: 'absolute',
            height: 50,
            left: 0,
            bottom: 0,
            right: 0,
            backgroundColor: 'rgba(255, 241, 193, 0.90)',
          },
          styles.boxShadow,
        ]}
        blurType="light"
        blurAmount={2}
      />
    </View>
  );
};

// Create a separate MediaItem component for reusability
const MediaItem = ({
  item,
  index,
  freeStatus,
  navigation,
  setmodalcall,
  setSelectedItem,
  settitle,
  setsrcImage,
  horizontal
}) => (
  <View
    style={{
      marginTop: 8,
      marginBottom: 10,
      marginLeft: horizontal ? (index === 0 ? 24 : 0) : 0,
      width: horizontal ? undefined : responsiveWidth(42),
    }}
  >
    <View style={{ marginRight: horizontal ? 15 : 0 }}>
      <TouchableOpacity
        onPress={() => {
          if (freeStatus) {
            navigation.navigate(
              NAVIGATION_KEYS.MEDITATION_MUSIC_PAGE,
              { selectedItem: item }
            );
            setmodalcall(false);
          } else {
            setmodalcall(true);
            setSelectedItem(item);
            settitle(item?.title);
            setsrcImage(item?.meditationImage);
          }
        }}
        style={{
          borderWidth: 1,
          borderRadius: 10,
          borderColor: COLORS.WHITE,
        }}
      >
        <Image
          source={
            item?.meditationImage
              ? { uri: item?.meditationImage }
              : IMAGES.TRAINING_SESSION_IMAGE
          }
          style={{
            height: responsiveHeight(16),
            width: horizontal ? responsiveWidth(44) : '100%',
            borderRadius: 10,
          }}
        />
      </TouchableOpacity>
      <View style={{ flexDirection: "column", marginTop: 6 }}>
        <Text
          numberOfLines={1}
          style={{
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 16,
            color: "#5D5D5D",
            width: horizontal ? responsiveWidth(40) : '100%',
          }}
        >
          {item?.title}
        </Text>
        <Text
          style={{
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 12,
            color: "rgba(74, 74, 74, 0.50)",
            marginTop: 2,
          }}
        >
          Vedic Meditation
        </Text>
      </View>
    </View>
  </View>
);

export default MeditationHomePage;

const styles = StyleSheet.create({
  linearGradient: {
    width: '100%',
    height: '100%',
  },
  linearGradientModal: {
    width: '95%',
    height: '100%',
    // justifyContent:'space-between',
    // alignItems:'center',
    borderRadius: 16,
  },
  modalView: {
    // backgroundColor: '#FFF',
    borderRadius: 16,
    height: 250,
  },
  modalView2: {
    backgroundColor: '#FFF',
    height: 250,
    width: '90%',
    borderRadius: 16,
  },
  boxShadow: {
    backgroundColor: 'rgba(255, 241, 193, 0.90)',
    height: 50,

    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.10)',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
      },
      android: {
        elevation: 20,
      },
    }),
  },
});
