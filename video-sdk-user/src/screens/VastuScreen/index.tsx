import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Platform,
  StyleSheet,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import COLORS from '../../constants/Colors';
import FastImage from 'react-native-fast-image';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import LinearGradient from 'react-native-linear-gradient';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import { _appScreens } from '../_names';
import RBSheet from 'react-native-raw-bottom-sheet';
import MainButton from '../../components/ButtonComponent/MainButton';
import { showLog, showToast } from '../../utils/functions/commons';
import { deductionFromAccount, getVastuCampusCategory } from './VastuApi';
import { WebView } from 'react-native-webview';
import YoutubeIFrame from '../../components/YoutubeIframe/YoutubeIFrame';
import { useDispatch, useSelector } from 'react-redux';
import { getAvailableAmount } from '../../redux/features/paymentSlice';
import { useIsFocused } from '@react-navigation/native';
import { getMembershipStatus } from '../Membership/memberShipAPI';
import { useAnalytics } from '../../hooks/useAnalytics';
import CommonHeader from '../../components/commonHeader';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';

const VastuMainScreen = ({
  navigation,
  route,
  screen1,
}: {
  navigation: any;
  route: any;
  screen1: string;
}) => {
  const historyRef = useRef();
  const { logEvent } = useAnalytics('VastuCompass_HomeScreen');

  const [title, settitle] = useState('');
  const [titleId, settitleId] = useState('');
  const [modalcall, setmodalcall] = useState(false);
  const [modalcall1, setmodalcall1] = useState(false);
  const [modalcall2, setmodalcall2] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [srcImage, setsrcImage] = useState('');
  const [categoryList, setCategoryList] = useState([]);
  const [vastuYTlink, setvastuYTlink] = useState('');
  const [vastuYTlinkInfo, setvastuYTlinkInfo] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);
  const availableCoin = useSelector(it => it?.user?.user?.wallet);
  const dispatch = useDispatch();
  const [freeStatus, setFreeStatus] = useState(false);
  const [freeCountLeft, setfreeCountLeft] = useState(0);
  const [mainPageImage, setMainPageImage] = useState('');
  const [infoPageImage, setInfoPageImage] = useState('');
  // const [screen,setScreen]=useState(route?.params?.screen);
  let screen = route?.params?.screen;
  const charges = useSelector(it => it?.userData?.charges);
  const getVastuCategory = () => {
    getVastuCampusCategory()
      .then(item => {
        if (item?.success) {
          setCategoryList(item?.result?.list);
          setvastuYTlink(item?.result?.vastuYoutubeVideoLink);
          setvastuYTlinkInfo(item?.result?.vastuYoutubeVideoLinkInfo);
          setMainPageImage(item?.result?.vastuYoutubeVideoLinkImage);
          setInfoPageImage(item?.result?.vastuYoutubeVideoLinkInfoImage);
        } else if (item?.code == 404 && !isSigningOut) {
          setIsSigningOut(true);
          return;
        }
      })
      .catch(error => {
        console.log('response error : ', error)
        showLog(error);
      });
  };
  const deductBalance = ({ reason, amount }) => {
    let formData = new FormData();
    formData.append('transactionFor', 'vastu');
    formData.append('walletDeductReason', reason);
    formData.append('coins', amount);
    deductionFromAccount(formData)
      .then(item => {
        // return
        // showToast(item?.message);
        if (item?.success) {
          navigation.navigate(_appScreens.compassMainScreen, {
            data: { vastuTitle: title, titleId: titleId, type: 'capture' },
            ytlinkInfo: vastuYTlinkInfo,
            thumbnail: infoPageImage,
          });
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

  const isFocused = useIsFocused();
  useEffect(() => {
    if(isFocused){
      getVastuCategory();
      getMembership();
    }
  }, [isFocused]);
  const getMembership = () => {
    getMembershipStatus({ checkFor: 'vastu' })
      .then(it => {
        if (it?.success) {
          console.log(" vastu it====>",JSON.stringify(it));
          setfreeCountLeft(it?.result?.vastuCount);
          setFreeStatus(
            it?.result?.activePlan?.planType === 'GOLD' ||
            it?.result?.isFirstFree
          );
        } else if (it?.code == 404 && !isSigningOut) {
          setIsSigningOut(true);
          return;
        }
      })
      .catch(err => showLog(err));
  };

  return (
    <>
      <CommonHeader
        title="V-Compass"
        navigation={navigation}
      />
      <Modal animationType="slide" transparent={true} visible={modalcall1}>
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            backgroundColor: '#4A4A4A30',
          }}>
          <View style={styles.modalView1}>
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
                Vastu Compass
              </Text>
              <TouchableOpacity
                style={{ marginTop: 22 }}
                onPress={() => {
                  setmodalcall1(false);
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
              {`Unlock each for ${charges?.vastuChages?.single} coins or get complete access at just ${charges?.vastuChages?.full} coins`}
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
                    {charges?.vastuChages?.single}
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
                    setmodalcall1(false), historyRef.current.open();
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
                    {charges?.vastuChages?.full}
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
                  onPress={() => {
                    navigation.navigate(NAVIGATION_KEYS.MEMBERSHIP_SCREEN),
                      setmodalcall1(false);
                  }}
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
          </View>
        </View>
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
              You’re about to use {freeCountLeft+1} of your 3 free unlocks.After this, you’ll have {2 - freeCountLeft} free unlocks remaining. Make the most of your free access! </Text>

            <TouchableOpacity
              onPress={() => {
                console.log("selectedItem", selectedItem)
                setmodalcall2(false);
                if (selectedItem) {
                  navigation.navigate(
                    _appScreens.compassMainScreen,
                    {
                      data: {
                        vastuTitle: selectedItem.title,
                        titleId: selectedItem.titleId,
                        type: 'capture',
                      },
                      ytlinkInfo: vastuYTlinkInfo,
                      thumbnail: infoPageImage,
                    },
                  );
                }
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
            Vastu Compass
          </Text>
{/* 
          <View
            style={{ borderBottomWidth: 0.5, borderBottomColor: '#4A4A4A80' }}
          /> */}
          {/* <Text
            style={{
              color: '#4A4A4A',
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              marginLeft: 19,
              marginTop: 10,
            }}>
            Unlock Master Bedroom at just {charges?.vastuChages?.single} coins
          </Text> */}
          <View
            style={{
              borderBottomWidth: 0.5,
              borderBottomColor: '#4A4A4A80',
              marginTop: 12,
            }}
          />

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
                source={{ uri: srcImage }}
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
                {charges?.vastuChages?.single} coins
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
                navigation.navigate(_appScreens.mywallet),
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
                amount: charges?.vastuChages?.single,
              })
            }
          />
        </View>
      </RBSheet>

      <Modal animationType="slide" transparent={true} visible={modalcall}>
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            backgroundColor: '#4A4A4A30',
          }}>
          <View style={styles.modalView}>
            <View style={{ paddingTop: 10 }}>
              <TouchableOpacity
                style={{
                  alignItems: 'flex-end',
                  marginRight: 15,
                  marginBottom: 5,
                }}
                onPress={() => {
                  setmodalcall(false);
                }}>
                <Image
                  source={IMAGES.CLOSE_ICON}
                  style={{ width: 19, height: 19 }}
                  tintColor={'white'}
                />
              </TouchableOpacity>
              <YoutubeIFrame youtubelink={vastuYTlink} />
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false}>
        {screen === 'MyReport' ? (
          <View
            style={{
              backgroundColor: '#F3F3F3',
              paddingTop: 12,
              paddingBottom: 14,
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_MEDIUM,
                fontSize: 20,
                color: '#4A4A4A',
                textAlign: 'center',
              }}>
              Select a room
            </Text>
          </View>
        ) : (
          <View style={{ marginHorizontal: 10, marginTop: 11 }}>
            <TouchableOpacity onPress={() => setmodalcall(true)}>
              <FastImage
                source={{ uri: mainPageImage }}
                style={{ height: 221, borderRadius: 12 }}
                resizeMode="cover">
                <View
                  style={{
                    flexDirection: 'row-reverse',
                  }}>
                  <TouchableOpacity
                    onPress={() => {
                      navigation.navigate(NAVIGATION_KEYS.VASTU_INFO_SCREEN, {
                        data: (screen1 = 'info'),
                        ytlinkInfo: vastuYTlinkInfo,
                        thumbnail: infoPageImage,
                      });
                    }}>
                    <Image
                      source={IMAGES.RED_i_ICON}
                      style={{ height: 35, width: 50 }}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                </View>
                <View
                  style={{
                    justifyContent: 'center',
                    alignItems: 'center',
                    height: 175,
                  }}>
                  <Image
                    source={IMAGES.CURRENTLY_PLAY_ICON}
                    style={{ height: 75, width: 75 }}
                    tintColor={'#FFF'}
                    resizeMode="contain"
                  />
                </View>
              </FastImage>
            </TouchableOpacity>
          </View>
        )}
        {categoryList?.map(item => {
          return (
            <View>
              <View style={{ backgroundColor: '#F3F3F3', marginTop: 11 }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 18,
                    color: '#000',
                    fontWeight: '700',
                    marginLeft: 24,
                    paddingTop: 9,
                    // paddingBottom: 8,
                  }}>
                  {item?.category}
                </Text>
              </View>
              <View style={{ marginHorizontal: 24 }}>
                <FlatList
                  scrollEnabled={false}
                  style={{ marginBottom: 10 }}
                  contentContainerStyle={{}}
                  data={item?.titles}
                  numColumns={2}
                  renderItem={({ item, index }) => {
                    // showLog(item)
                    return (
                      <View
                        style={{
                          marginTop: 12,
                          marginRight: index % 2 == 0 ? 18 : 0,
                        }}>
                        <View>
                          <LinearGradient
                            colors={['#EAECED', '#FFFCFC']}
                            start={{ x: 0, y: 1 }}
                            end={{ x: 1, y: 0 }}
                            angle={61}
                            style={{
                              borderWidth: 0.6,
                              borderColor: '#4A4A4A',
                              borderRadius: 16,
                              height: 150,
                              width: responsiveWidth(40.6),
                            }}>
                            <TouchableOpacity
                              style={{
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                paddingTop: 10,
                              }}
                              onPress={() => {
                                if (freeStatus) {
                                  setSelectedItem(item);
                                  setmodalcall2(true);
                                  setmodalcall(false);
                                } else {
                                  setmodalcall1(true),
                                    settitle(item?.title),
                                    setsrcImage(item?.image),
                                    settitleId(item?.titleId);
                                }
                              }}>
                              <FastImage
                                source={{ uri: item?.image }}
                                style={{
                                  height: 85,
                                  width: 85,
                                }}
                                resizeMode="contain"
                              />
                              <Text
                                style={{
                                  fontFamily: FONTS.FONT_REGULAR,
                                  fontSize: responsiveFontSize(1.8),
                                  color: '#393939',
                                  textAlign: 'center',
                                  fontWeight: '600',
                                  width: '80%',
                                  numberOfLines: 2,
                                }}>
                                {item?.title}
                              </Text>
                            </TouchableOpacity>
                          </LinearGradient>
                        </View>
                      </View>
                    );
                  }}
                />
              </View>
            </View>
          );
        })}
      </ScrollView>
      <View style={{ height: 50, backgroundColor: '#FFFFFF' }} />

      {/* <View style={styles.tvscreen}>
      <View style={styles.tvscreenMain} />
      <View style={styles.tvscreenTop} />
      <View style={styles.tvscreenBottom} />
      <View style={styles.tvscreenLeft} />
      <View style={styles.tvscreenRight} />
    </View> */}
    </>
  );
};

export default VastuMainScreen;

const styles = StyleSheet.create({
  modalView: {
    backgroundColor: '#4A4A4A30',
    // borderRadius: 16,
    // height: 260,
    // alignItems:'center',

    flex: 1,
    justifyContent: 'center',
  },
  modalView1: {
    backgroundColor: '#FFF',
    height: 250,
    width: '90%',
    borderRadius: 16,
  },
  modalView2: {
    backgroundColor: '#FFF',
    height: 250,
    width: '90%',
    borderRadius: 16,
  },
});
