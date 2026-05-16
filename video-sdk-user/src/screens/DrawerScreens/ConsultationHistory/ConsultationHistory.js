import {
  StyleSheet,
  Text,
  View,
  Image,
  TextInput,
  TouchableOpacity,
  Platform,
  ScrollView,
  FlatList,
  TouchableWithoutFeedback,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import CustomHeader from '../../../components/customHeader';
import COLORS from '../../../constants/Colors';
import IMAGES from '../../../constants/Images';
import FONTS from '../../../constants/Fonts';
import { StarRatingDisplay } from 'react-native-star-rating-widget';
import {
  responsiveFontSize,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import MainButton from '../../../components/ButtonComponent/MainButton';
import { getConsultationHistory, getLiveConsultationHistory } from './consultationHistoryAPI';
import { showLog } from '../../../utils/functions/commons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import Share from 'react-native-share';
import dynamicLinks from '@react-native-firebase/dynamic-links';
import { useAnalytics } from '../../../hooks/useAnalytics';
import { _appScreens } from '../../_names';

const limit = 2;
const ConsultationHistory = ({ navigation }) => {
  const { logEvent } = useAnalytics("Consultation_Screen");

  const [value, setValue] = useState('');
  let [page, setPage] = useState(1);
  const [consultationHistory, setConsultationHistory] = useState([]);
  const [totalHistory, setTotalHistory] = useState(0);
  const [liveValue, setLiveValue] = useState('');
  let [livePage, setLivePage] = useState(1);
  const [liveConsultationHistory, setLiveConsultationHistory] = useState([]);
  const [liveTotalHistory, setLiveTotalHistory] = useState(0);
  const [loader, setLoader] = useState(false);
  const [hover, setHover] = useState('1');

  useEffect(() => {
    if (hover === '1') {
      page = 1;
      setPage(page);
      getOrderHistory();
    }

  }, [value, hover]);
  useEffect(() => {
    if (hover === '2') {
      livePage = 1;
      setLivePage(page);
      getLiveOrderHistory();
    }

  }, [value, hover]);
  const getLiveOrderHistory = () => {
    setLoader(true);
    getLiveConsultationHistory({ page: livePage, limit, searchKey: value })
      .then(item => {
        showLog('Datatatat', JSON.stringify(item));
        if (item?.success) {
          if (liveConsultationHistory?.length > 0 && page > 1) {
            setLiveTotalHistory(item?.result?.total);
            setLiveConsultationHistory(it => [
              ...it,
              ...item?.result?.list,
            ]);
          } else {
            setLiveTotalHistory(item?.result?.total);
            setLiveConsultationHistory(item?.result?.list);
          }
        }
      })
      .catch(err => {
        showLog(err);
      })
      .finally(() => {
        setLoader(false);
      });
  };
  const getOrderHistory = () => {
    setLoader(true);
    getConsultationHistory({ page, limit, searchKey: value })
      .then(item => {
        if (item?.success) {
          if (consultationHistory?.length > 0 && page > 1) {
            setTotalHistory(item?.result?.totalOrder);
            setConsultationHistory(it => [
              ...it,
              ...item?.result?.totalOrderList,
            ]);
          } else {
            setTotalHistory(item?.result?.totalOrder);
            setConsultationHistory(item?.result?.totalOrderList);
          }
        }
      })
      .catch(err => {
        showLog(err);
      })
      .finally(() => {
        setLoader(false);
      });
  };
  const loadMoreData = item => {
    showLog('nknjn');
    if (
      page <= Math.ceil(totalHistory / limit) &&
      consultationHistory?.length >= limit
    ) {
      page = page + 1;
      setPage(page);
      getOrderHistory();
    }
  };
  const renderItem = ({ item, index }) => {
    const shareConsultant = async team => {
      const invitationLink = await dynamicLinks()?.buildShortLink(
        {
          link: `https://vedicmeet.page.link/userApp?constHistory`,
          domainUriPrefix: 'https://vedicmeet.page.link',
          android: {
            packageName: 'com.vedicmeet.user',
          },
        },
        dynamicLinks.ShortLinkType.DEFAULT,
      );
      Share.open({
        title: `Vedic Meet`,
        message: `Hey, I personally recommend you check out the Vedic Meet app to get solutions to your daily life problems with Vedic consultations like career, health, and more. Get Vedic remedies,experience Vedic meditation, access the Vastu compass and valuable content, and join problem-solving communities. Download now! ${invitationLink}`,
      });
    };
    return (
      <TouchableWithoutFeedback
        disabled={item?.typeOfConsult != 'chat'}
        onPress={() =>
          navigation.navigate(_appScreens.chat, {
            pastChat: item?.chats?.roomId,
            name: item?.consultantDetail?.name,
            profilePicture: item?.consultantDetail?.image
              ? item?.consultantDetail.image
              : Image.resolveAssetSource(
                require('../../../assets/images/profileImage.png'),
              ),
          })
        }
      >
        <View
          style={[
            {
              borderWidth: 0.5,
              borderColor: '#4A4A4A',
              borderRadius: 12,
              marginHorizontal: 24,
              marginTop: 10,
              paddingBottom: 23,
              backgroundColor: '#fff',
              marginBottom: 21,
            },
            styles.boxShadow,
          ]}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingTop: 10,
              paddingHorizontal: 16,
              justifyContent: 'space-between',
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 14,
                color: ((item?.typeOfConsult === 'video' && item?.consultantDetail?.isVideoLive) || (item?.typeOfConsult === 'audio' && item?.consultantDetail?.isCallLive) || (item?.typeOfConsult === 'chat' && item?.consultantDetail?.isChatLive)) ? '#09AE1A' : '#C92F38',
              }}>
              {((item?.typeOfConsult === 'video' && item?.consultantDetail?.isVideoLive) || (item?.typeOfConsult === 'audio' && item?.consultantDetail?.isCallLive) || (item?.typeOfConsult === 'chat' && item?.consultantDetail?.isChatLive))
                ? 'Currently online'
                : `Currently offline`}
            </Text>
            <TouchableOpacity
              onPress={() => {
                navigation.navigate(
                  _appScreens.TechnicalSupportScreen,
                  {
                    data: {
                      id: 4,
                      title: 'Consultant',
                      src: IMAGES.CUSTOMER_SUPPORT_CONSULTANT_IMAGE,
                      key: 'CONSULTANT',
                    },
                    consultantformrequestId: item?._id,
                  },
                );
              }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 16,
                  color: '#C92F38',
                  fontWeight: 500,
                }}>
                HELP
              </Text>
            </TouchableOpacity>
          </View>
          <View
            style={{ marginTop: 6, height: 0.5, backgroundColor: '#4A4A4A' }}
          />

          <View
            style={{
              flexDirection: 'row',
              marginTop: 15,
              marginLeft: 16,
              justifyContent: 'space-between',
              marginRight: 22,
            }}>
            <View style={{ flexDirection: 'column' }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 16,
                  color: '#4A4A4A',
                  fontWeight: '500',
                  marginTop: 4,
                }}>
                {item?.consultantDetail?.name}
              </Text>

              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 14,
                  color: '#4A4A4A',
                  marginTop: 4,
                }}>
                {dayjs(item?.createdAt).format('DD MMM, YYYY | hh:mm A')}
              </Text>

              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 14,
                  color: '#09AE1A',
                  marginTop: 4,
                  textTransform: 'capitalize',
                }}>
                {item?.isConsultantCompleted}
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: 4,
                }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_MEDIUM,
                    fontSize: 14,
                    color: '#4A4A4A',
                    fontWeight: 500,
                  }}>
                  Consultation Type :
                </Text>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 14,
                    color: '#4A4A4A',
                  }}>
                  {' '}
                  {item?.isFirstChatFreeWithConsultant
                    ? `Promotional Session`
                    : `Paid Session`}
                </Text>
              </View>
              {/* added section */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: 4,
                }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_MEDIUM,
                    fontSize: 14,
                    color: '#4A4A4A',
                    fontWeight: 500,
                  }}>
                  Consultation Mode :
                </Text>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 14,
                    color: '#4A4A4A',
                    textTransform: 'capitalize'
                  }}>
                  {' '}
                  {item?.typeOfConsult}
                </Text>
              </View>

            </View>

            <View style={{ flexDirection: 'column', alignItems: 'center' }}>
              <Image
                source={
                  item?.consultantDetail?.image
                    ? { uri: item?.consultantDetail?.image }
                    : IMAGES.PROFILE_PHOTO
                }
                style={{
                  height: 56,
                  width: 56,
                  borderRadius: 56,
                  borderWidth: 0.5,
                  borderColor: '#C92F38',
                }}
                resizeMode="cover"
              />

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: 6,
                }}>
                <Image
                  source={IMAGES.VEDIC_COIN}
                  style={{ height: 16, width: 16 }}
                  resizeMode="contain"
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 14,
                    color: '#4A4A4A',
                    marginLeft: 3,
                  }}>
                  {item?.consultantFinalCallChargeCoinMin}/min
                </Text>
              </View>
            </View>
          </View>

          <View
            style={{
              marginTop: 10,
              height: 0.5,
              backgroundColor: '#4A4A4A',
              marginRight: 16,
            }}
          />

          <View style={{ marginTop: 11, marginLeft: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 14,
                  color: '#4A4A4A',
                  fontWeight: 500,
                }}>
                Rate :{' '}
              </Text>
              <Image
                source={IMAGES.VEDIC_COIN}
                style={{ height: 14, width: 14, marginTop: 1 }}
              />
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 14,
                  color: '#4A4A4A',
                  marginLeft: 2,
                }}>
                {item?.consultantFinalCallChargeCoinMin}/min
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 5,
              }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 14,
                  color: '#4A4A4A',
                  fontWeight: 500,
                }}>
                Duration :{' '}
              </Text>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 14,
                  color: '#4A4A4A',
                  marginLeft: 2,
                }}>
                {item?.totalUserUsedCallMinutes}{' '}
                {item?.totalUserUsedCallMinutes > 1 ? `minutes` : `minute`}
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 5,
              }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 14,
                  color: '#4A4A4A',
                  fontWeight: 500,
                }}>
                Deduction :{' '}
              </Text>
              <Image
                source={IMAGES.VEDIC_COIN}
                style={{ height: 14, width: 14, marginTop: 1 }}
              />
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 14,
                  color: '#4A4A4A',
                  marginLeft: 2,
                }}>
                {item?.totalAmountPayToConsultant +
                  item?.totalAmountPayToPlateform}
              </Text>
            </View>
            {item?.ratingReviewList[0]?.review && (
              <View style={{ marginTop: 5, marginLeft: -2 }}>
                <StarRatingDisplay
                  color="#FFA41C"
                  starSize={17}
                  emptyColor={COLORS.GRAY_29}
                  starStyle={{
                    height: 1,
                    width: 1,
                    marginRight: 18,
                    marginLeft: 0,
                  }}
                  rating={item?.ratingReviewList[0]?.rating}
                />
              </View>
            )}
            {item?.ratingReviewList[0]?.review && (
              <View style={{ marginTop: 20 }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_MEDIUM,
                    fontSize: 14,
                    color: '#4A4A4A',
                    fontWeight: 500,
                  }}>
                  Review :{' '}
                </Text>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: responsiveFontSize(1.7),
                    color: '#4A4A4A',
                    marginLeft: 2,
                    marginRight: 20,
                  }}>
                  {item?.ratingReviewList[0]?.review}
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={{
              borderWidth: 0.5,
              borderColor: '#4A4A4A',
              borderRadius: 6,
              marginLeft: 16,
              width: responsiveWidth(45),
              marginTop: 10,
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 5,
              paddingLeft: 10,
              paddingRight: 11,
            }}
            onPress={shareConsultant}>
            <Image
              source={IMAGES.SHARE_ICON}
              style={{ height: 12, width: 14 }}
              tintColor={'#4A4A4A'}
              resizeMode="contain"
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: responsiveFontSize(1.6),
                color: '#4A4A4A',
                marginLeft: 5,
              }}>
              Share with your friends
            </Text>
          </TouchableOpacity>

          <MainButton
            title={'Consult Me'}
            onPress={() =>
              navigation.navigate(NAVIGATION_KEYS.CONSULTANT_DETAIL_PAGE, {
                id: item?.consultantDetail?._id,
              })
            }
            disabled={!((item?.typeOfConsult === 'video' && item?.consultantDetail?.isVideoLive) || (item?.typeOfConsult === 'audio' && item?.consultantDetail?.isCallLive) || (item?.typeOfConsult === 'chat' && item?.consultantDetail?.isChatLive))}
            containerStyle={{
              paddingVertical: 8,
              marginHorizontal: 16,
              borderRadius: 27,
              marginTop: 16,
              backgroundColor: ((item?.typeOfConsult === 'video' && item?.consultantDetail?.isVideoLive) || (item?.typeOfConsult === 'audio' && item?.consultantDetail?.isCallLive) || (item?.typeOfConsult === 'chat' && item?.consultantDetail?.isChatLive))
                ? COLORS.PRIMARY_COLOR
                : '#E7E7E7',
            }}
            textStyle={{
              fontSize: 14,
              color: ((item?.typeOfConsult === 'video' && item?.consultantDetail?.isVideoLive) || (item?.typeOfConsult === 'audio' && item?.consultantDetail?.isCallLive) || (item?.typeOfConsult === 'chat' && item?.consultantDetail?.isChatLive))
                ? COLORS.WHITE
                : COLORS.GRAY_29,
            }}
          />
        </View>
      </TouchableWithoutFeedback>
    );
  };

  const liveRenderItem = ({ item, index }) => {
    console.log('=======>>>>>>>', item);
    const shareConsultant = async team => {
      const invitationLink = await dynamicLinks()?.buildShortLink(
        {
          link: `https://vedicmeet.page.link/userApp?constHistory`,
          domainUriPrefix: 'https://vedicmeet.page.link',
          android: {
            packageName: 'com.vedicmeet.user',
          },
        },
        dynamicLinks.ShortLinkType.DEFAULT,
      );
      Share.open({
        title: `Vedic Meet`,
        message: `Hey, I personally recommend you check out the Vedic Meet app to get solutions to your daily life problems with Vedic consultations like career, health and more. Get Vedic remedies,experience Vedic meditation, access the Vastu compass and valuable content, and join problem-solving communities. Download now! ${invitationLink}`,
      });
    };
    return (
      <TouchableWithoutFeedback
        disabled={item?.typeOfConsult != 'chat'}
        onPress={() => {
          navigate('app', {
            screen: _appScreens.sessions,
            params: {
              roomId: item.threadId,
              channel: 'chat',
              callStatus: item.status,
              permissions: {
                canShareFiles: false,
                canUserPost: false,
                canShareAudio: false,
                canShareVideo: false,
                canAccessGallery: true,
                canAccessEndCall: false
              }
            }
          })
        }}
      >
        <View
          style={[
            {
              borderWidth: 0.5,
              borderColor: '#4A4A4A',
              borderRadius: 12,
              marginHorizontal: 24,
              marginTop: 10,
              paddingBottom: 23,
              backgroundColor: '#fff',
              marginBottom: 21,
            },
            styles.boxShadow,
          ]}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingTop: 10,
              paddingHorizontal: 16,
              justifyContent: 'space-between',
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 14,
                color: item?.consIsOnline ? '#09AE1A' : '#C92F38',
              }}>
              {item?.consIsOnline
                ? 'Currently online'
                : `Currently offline`}
            </Text>
            <TouchableOpacity
              onPress={() => {
                navigation.navigate(
                  NAVIGATION_KEYS.CUSTOMER_SUPPORT_Technical_SUPPORT_SCREEN,
                  {
                    data: {
                      id: 4,
                      title: 'Consultant ',
                      src: IMAGES.CUSTOMER_SUPPORT_CONSULTANT_IMAGE,
                      key: 'CONSULTANT',
                    },
                    consultantformrequestId: item?._id,
                  },
                );
              }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 16,
                  color: '#C92F38',
                  fontWeight: 500,
                }}>
                HELP
              </Text>
            </TouchableOpacity>
          </View>
          <View
            style={{ marginTop: 6, height: 0.5, backgroundColor: '#4A4A4A' }}
          />

          <View
            style={{
              flexDirection: 'row',
              marginTop: 15,
              marginLeft: 16,
              justifyContent: 'space-between',
              marginRight: 22,
            }}>
            <View style={{ flexDirection: 'column' }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 16,
                  color: '#4A4A4A',
                  fontWeight: '500',
                  marginTop: 4,
                }}>
                {item?.consultantDetail?.name}
              </Text>

              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 14,
                  color: '#4A4A4A',
                  marginTop: 4,
                }}>
                {dayjs(item?.createdAt).format('DD MMM, YYYY | hh:mm A')}
              </Text>

              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 14,
                  color: '#09AE1A',
                  marginTop: 4,
                  textTransform: 'capitalize',
                }}>
                Completed
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: 4,
                }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_MEDIUM,
                    fontSize: 14,
                    color: '#4A4A4A',
                    fontWeight: 500,
                  }}>
                  Consultation Type :
                </Text>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 14,
                    color: '#4A4A4A',
                  }}>
                  {' '}
                  {`Paid Session`}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'column', alignItems: 'center' }}>
              <Image
                source={
                  item?.consultantDetail?.image
                    ? { uri: item?.consultantDetail?.image }
                    : IMAGES.PROFILE_IMAGE
                }
                style={{
                  height: 56,
                  width: 56,
                  borderRadius: 56,
                  borderWidth: 0.5,
                  borderColor: '#C92F38',
                }}
                resizeMode="cover"
              />

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: 6,
                }}>
                <Image
                  source={IMAGES.VEDIC_COIN}
                  style={{ height: 16, width: 16 }}
                  resizeMode="contain"
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 14,
                    color: '#4A4A4A',
                    marginLeft: 3,
                  }}>
                  {item?.consultantFinalCallChargeCoinMin}/min
                </Text>
              </View>
            </View>
          </View>

          <View
            style={{
              marginTop: 10,
              height: 0.5,
              backgroundColor: '#4A4A4A',
              marginRight: 16,
            }}
          />


          <TouchableOpacity
            style={{
              borderWidth: 0.5,
              borderColor: '#4A4A4A',
              borderRadius: 6,
              marginLeft: 16,
              width: responsiveWidth(45),
              marginTop: 10,
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 5,
              paddingLeft: 10,
              paddingRight: 11,
            }}
            onPress={shareConsultant}>
            <Image
              source={IMAGES.SHARE_ICON}
              style={{ height: 12, width: 14 }}
              tintColor={'#4A4A4A'}
              resizeMode="contain"
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: responsiveFontSize(1.6),
                color: '#4A4A4A',
                marginLeft: 5,
              }}>
              Share with your friends
            </Text>
          </TouchableOpacity>

          <MainButton
            title={'Consult Me'}
            onPress={() =>
              navigation.navigate(_appScreens.consultantDetailPage, {
                id: item?.consultantDetail?._id,
              })
            }
            disabled={!item?.consIsOnline}
            containerStyle={{
              paddingVertical: 8,
              marginHorizontal: 16,
              borderRadius: 27,
              marginTop: 16,
              backgroundColor: item?.consIsOnline
                ? COLORS.PRIMARY_COLOR
                : '#E7E7E7',
            }}
            textStyle={{
              fontSize: 14,
              color: item?.consIsOnline
                ? COLORS.WHITE
                : COLORS.GRAY_29,
            }}
          />
        </View>
      </TouchableWithoutFeedback>
    );
  };

  return (
    <CustomHeader
      commonHeading={'Consultation History'}
      navigation={navigation}
      style={{ backgroundColor: COLORS.WHITE }}
      rightSpace={true}
      loader={loader}>
      <View style={{ marginTop: 14, paddingBottom: 10, marginHorizontal: 24 }}>
        <View style={styles.searchView}>
          <Image
            source={IMAGES.SEARCH_ICON}
            style={{ height: 16, width: 16, marginRight: 7, marginLeft: 13 }}
          />
          <TextInput
            style={{
              flex: 1,
              paddingVertical: 0,
              color: '#484848',
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
            }}
            placeholder="Search"
            value={value}
            placeholderTextColor='#000'
            onChangeText={text => setValue(text)}
          />
          {/* <Text style={styles.searchText}>Search</Text> */}
          <TouchableOpacity
            style={{ paddingRight: 15, paddingVertical: 0, paddingLeft: 4 }}
            onPress={() => {
              value.length > 0 ? setValue('') : '';
            }}>
            {value.length > 0 ? (
              <Image
                source={IMAGES.CLOSE_ICON}
                style={{ height: 16, width: 12 }}
              />
            ) : (
              ''
            )}
          </TouchableOpacity>
        </View>
      </View>
      <View style={{ flex: 1 }}>
        {hover === '1' ?
          consultationHistory.length > 0 ? (
            <FlatList
              data={consultationHistory}
              renderItem={renderItem}
              keyExtractor={({ item, index }) => item?._id}
              showsVerticalScrollIndicator={false}
              onEndReached={loadMoreData}
              onEndReachedThreshold={0.1}
            />
          ) : (
            <Text
              style={{
                fontSize: 25,
                fontFamily: FONTS.FONT_BOLD,
                color: COLORS.GRAY_29,
                textAlign: 'center',
                marginTop: 30,
              }}>
              No History
            </Text>
          ) : liveConsultationHistory.length > 0 ? (
            <FlatList
              data={liveConsultationHistory}
              renderItem={liveRenderItem}
              keyExtractor={({ item, index }) => item?._id}
              showsVerticalScrollIndicator={false}
              onEndReached={loadMoreData}
              onEndReachedThreshold={0.1}
            />
          ) : (
            <Text
              style={{
                fontSize: 25,
                fontFamily: FONTS.FONT_BOLD,
                color: COLORS.GRAY_29,
                textAlign: 'center',
                marginTop: 30,
              }}>
              No History
            </Text>
          )}
        <View
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              height: 52,
              borderWidth: 1,
              borderColor: '#FFF',
              backgroundColor: '#FFF',
              borderRadius: 77,
              marginHorizontal: 19,
              paddingVertical: 2,
              position: 'absolute',
              width: '90%',
              bottom: 10,
            },
            {
              ...Platform.select({
                ios: {
                  shadowColor: 'rgba(0, 0, 0, 0.20)',
                  shadowOffset: {
                    width: 1,
                    height: 1,
                  },
                  shadowOpacity: 1,
                  shadowRadius: 20,
                },
                android: {
                  elevation: 2,
                },
              }),
            },
          ]}>
          <TouchableOpacity
            style={{
              backgroundColor: hover === '1' ? '#C92F38' : '#FFF',
              height: '100%',
              flex: 1,
              borderTopLeftRadius: 77,
              borderBottomLeftRadius: 77,
              marginLeft: 2,
              justifyContent: 'center',
              alignItems: 'center'
            }}
            onPress={() => {
              setHover('1');
            }}>


            <Text
              style={{
                fontFamily: FONTS.FONT_MEDIUM,
                fontSize: 16,
                color: hover === '1' ? '#FFF' : '#484848',
                // marginTop: 3,
              }}>
              Normal
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{
              backgroundColor: hover === '2' ? '#C92F38' : '#FFF',
              height: '100%',
              flex: 1,
              borderTopRightRadius: 77,
              borderBottomRightRadius: 77,
              justifyContent: 'center',
              alignItems: 'center'
            }}
            onPress={() => {
              setHover('2');
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_MEDIUM,
                fontSize: 16,
                color: hover === '2' ? '#FFF' : '#484848',
                marginTop: 3,
              }}>
              Live
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      {/* <View style={[{height: 44, backgroundColor: '#FFFFFF90'}]} /> */}

    </CustomHeader>
  );
};

export default ConsultationHistory;

const styles = StyleSheet.create({
  searchView: {
    flexDirection: 'row',
    borderWidth: 1,
    paddingVertical: Platform.OS === 'ios' ? 10 : 5,
    // paddingHorizontal: 15,
    alignItems: 'center',
    borderColor: '#A4A4A4',
    borderRadius: 48,
  },
  boxShadow: {
    ...Platform.select({
      // backgroundColor: 'red',
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.10)',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  boxShadowView: {
    ...Platform.select({
      // backgroundColor: 'red',
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.10)',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
});

