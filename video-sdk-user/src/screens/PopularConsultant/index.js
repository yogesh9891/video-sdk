import {
  StyleSheet,
  Text,
  View,
  Image,
  TextInput,
  Platform,
  ImageBackground,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  TouchableWithoutFeedback,
} from 'react-native';
import React, { useRef, useState, useMemo } from 'react';
import COLORS from '../../constants/Colors';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import ConsultantCard from './smallComponent';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
import CompassHeading from 'react-native-compass-heading';
import RBSheet from 'react-native-raw-bottom-sheet';
import MainButton from '../../components/ButtonComponent/MainButton';
import { appliedCoupon, checkAvailability, getConsultantList } from './PopularConsultantAPI';

import { useEffect } from 'react';
import { getBannerList } from '../HomeScreen/HomeScreenAPI';
import { useSelector } from 'react-redux';
import { getTopConsultantList } from '../ConsultancyScreen/ConsultancyScreenApi';
import { checkCameraPermission, checkMicrophonePermission } from '../../components/checkPermission';
import useUnifiedAnalytics from '../../hooks/useUnifiedAnalytics';
import { showLog, showToast, signOut } from '../../utils/functions/commons';
import CommonHeader from '../../components/commonHeader';
import { useIsFocused } from '@react-navigation/native';
const PopularConsultant = ({ navigation, route, screen1 }) => {
  const { logScreenView } = useUnifiedAnalytics();
  
  // Log screen view on mount
  useEffect(() => {
    logScreenView('PopularConsultant');
  }, []);
  
  // const [screen1, setscreen1] = useState
  const [data, setData] = useState([]);
  useEffect(() => {
    getbanner();
  }, []);

  const selectScreen = route?.params?.selectScreen;
  const [isSigningOut, setIsSigningOut] = useState(false);
  const goBack = route?.params?.onGoBack;
  const { wallet: availableCoin } = useSelector(it => it?.user?.user);

  const getbanner = () => {
    getBannerList()
      .then(item => {
        // showLog('12345678987665432', item?.result);
        setData(item?.result?.list);
      })
      .catch(err => {
        showLog(err);
      });
  };
  const [progress, setProgress] = useState(0);
  const flatListRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      if (data?.length > 1) {
        const nextIndex = (currentIndex + 1) % data.length;
        setCurrentIndex(nextIndex);
        try {
          flatListRef?.current?.scrollToIndex({
            animated: true,
            index: nextIndex,
          });
        } catch (error) {
          console.log('ScrollToIndex error:', error);
          // Fallback: use scrollToOffset if scrollToIndex fails
          const offset = nextIndex * responsiveWidth(85);
          flatListRef?.current?.scrollToOffset({
            animated: true,
            offset: offset,
          });
        }
      }
    }, 3000); // Auto-scroll every 3 seconds

    return () => clearInterval(interval);
  }, [currentIndex, data?.length]);
  const consultMeRef = useRef();
  const [consultantList, setConsultantList] = useState([]);
  const [consultantdetails, setConsultantdetails] = useState([]);
  const [hover, setHover] = useState('1');
  const [coupon, setCoupon] = useState('');
  const [priceData, setPriceData] = useState('');
  let [gender, setGender] = useState([]);
  let [language, setLanguage] = useState([]);
  let [skills, setSkills] = useState([]);
  let [expertise, setExpertise] = useState([]);
  let [popular, setPopular] = useState();
  let [experience, setExperience] = useState();
  let [price, setPrice] = useState();
  let [orders, setOrders] = useState();
  let [rating, setRating] = useState();

  const [userMembership, setuserMemberhip] = useState([]);

  let [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedConsultant, setSelectedConsultant] = useState('');
  const [searchKey, setSearchKey] = useState('');
  const [loader, setLoader] = useState(true); // Start with true for initial load
  const [couponCode, setCouponCode] = useState("");
  const CONSULT_SCREEN = route?.params?.CONSULT_SCREEN;
  const CONSULT_EXPERTISE = route?.params?.CONSULT_EXPERTISE;
  const topConsultant = route?.params?.topConsultant;
  const [isapply, setIsapply] = useState(false);
  const isFocused = useIsFocused();
  // showLog("jdncjncdj",CONSULT_SCREEN,CONSULT_EXPERTISE)


  const handlePress = () => {
    navigation.navigate(NAVIGATION_KEYS.MY_WALLET_SCREEN);
    // setShowQuickRecharge(true); // Show the QuickRecharge component on button press
  };



  useEffect(() => {
    page = 1;
    setPage(page);
    getList();
    // showLog("asddd",route?.params)
  }, [searchKey, hover, CONSULT_EXPERTISE, isFocused]);
  useEffect(() => {
    const interval = setInterval(() => {
      if (progress < 1) {
        setProgress(prevProgress => prevProgress + 0.01);
      } else {
        clearInterval(interval);
      }
    }, 2); // Adjust interval for smoother animation
    return () => clearInterval(interval);
  }, [progress]);
  // showLog("progrss+++++++",progress*100)
  const getList = (
    expertise,
    gender,
    language,
    skills,
    popular,
    experience,
    price,
    orders,
    rating,
  ) => {
    // Only set loader to true if it's the first page (initial load)
    if (page === 1) {
      setLoader(true);
    }
    const data = {
      page: page?.toString(),
      limit: '10',
      search: searchKey ? searchKey : undefined,
      filter: {
        gender: gender?.length > 0 ? gender : undefined,
        skills: skills?.length > 0 ? skills : undefined,
        language: language?.length > 0 ? language : undefined,
        expertise: CONSULT_EXPERTISE
          ? [CONSULT_EXPERTISE]
          : expertise?.length > 0
            ? expertise
            : undefined,
        // price:price?price
      },
      sort: {
        experienceYear: experience
          ? experience == 'Low to High'
            ? 1
            : -1
          : undefined,
        price: price ? (price == 'Low to High' ? 1 : -1) : undefined,
        rating: rating ? (rating == 'Low to High' ? 1 : -1) : undefined,
        order: orders ? (orders == 'Low to High' ? 1 : -1) : undefined,
      },
      consType: topConsultant
        ? undefined
        : CONSULT_EXPERTISE
          ? 'Astrologer'
          : selectScreen
            ? undefined
            : route?.params?.screen1 == 'popular'
              ? undefined
              : route?.params?.screen1 == 'Astrologer'
                ? 'Astrologer'
                : 'TaroReader',
      boostType: hover === '1' ? 'CHAT' : hover === '2' ? 'CALL' : 'VIDEO',
      // "search":search,
    };
    // console.log("data", JSON.stringify(data,null,2));
    // if (loading || !hasMore) return;

    setLoading(true);
    if (topConsultant) {
      getTopConsultantList(data)
        .then(item => {
          showLog('dsjh123456', item);

          if (item?.success) {
            if (consultantList?.length > 0 && page > 1) {
              setConsultantdetails(item?.result);
              setConsultantList(it => [...it, ...item?.result?.list]);
            } else {
              setConsultantdetails(item?.result);
              setConsultantList(item?.result?.list);
            }

            // setConsultantList(item?.result?.list);
          } else if (item?.code == 404 && !isSigningOut) {
            signOut({ navigation });
            setIsSigningOut(true);
            return;
          }
          // showToast(item?.message)
        })
        .catch(err => {
          showLog({ err });
        })
        .finally(() => {
          setLoader(false);
          setLoading(false);
        });
    } else {
      getConsultantList(data)
        .then(item => {
          if (item?.success) {
            if (consultantList?.length > 0 && page > 1) {
              setConsultantdetails(item?.result);
              setuserMemberhip(item?.result?.userMembership);
              setConsultantList(it => [...it, ...item?.result?.list]);
            } else {
              setConsultantdetails(item?.result);
              setConsultantList(item?.result?.list);
              setuserMemberhip(item?.result?.userMembership);
              // showLog("wkjedghh",userMembership);
            }

            // setConsultantList(item?.result?.list);
          } else if (item?.code == 404 && !isSigningOut) {
            signOut({ navigation });
            setIsSigningOut(true);
            return;
          }
          // showToast(item?.message)
        })
        .catch(err => {
          showLog({ err });
        })
        .finally(() => {
          setLoader(false);
          setLoading(false);
        });
    }
  };

  const renderFooter = () => {
    if (!loading) return null;

    return (
      <ActivityIndicator style={styles.footer} size="large" color="gray" />
    );
  };
  //for loadmore data in flatlist
  const loadMoreData = item => {
    if (
      page <= Math.ceil(consultantdetails?.total / 10) &&
      consultantList?.length >= 10
    ) {
      page = page + 1;
      setPage(page);
      getList(
        expertise,
        gender,
        language,
        skills,
        popular,
        experience,
        price,
        orders,
        rating,
      );
    }
  };

  const filteritems = data => {
    showLog('hsfsgshs', data);
    page = 1;
    setPage(page);
    (gender = data?.gender), setGender(gender);
    (language = data?.language), setLanguage(language);
    (expertise = data?.expertise), setExpertise(expertise);
    (skills = data?.skills),
      setSkills(skills),
      (popular = data?.popular),
      setPopular(popular),
      (experience = data?.experience),
      setExperience(experience),
      (price = data?.price),
      setPrice(price),
      (orders = data?.orders),
      setOrders(orders),
      (rating = data?.rating),
      setRating(rating);
    getList(
      data?.expertise,
      data?.gender,
      data?.language,
      data?.skills,
      data?.popular,
      data?.experience,
      data?.price,
      data?.orders,
      data?.rating,
    );
  };
  const renderItem = ({ item, index }) => {
    let idx = index;
    // showLog('cbdcbdshcdhbch', item);
    return (
      <TouchableWithoutFeedback
        onPress={() => {
          navigation.navigate(NAVIGATION_KEYS.POPULAR_CONSULTANT_SCREEN, {
            CONSULT_SCREEN: true,
            CONSULT_EXPERTISE: item?.categoryId?.title,
          });
        }}>
        <View style={{ width: responsiveWidth(85), alignItems: 'center' }}>
          <Image
            source={{ uri: item?.bannerImage }}
            style={{ width: responsiveWidth(84), height: 142, borderRadius: 16 }}
          />
          <View
            style={{
              flexDirection: 'row',
              flex: 1,
              bottom: 15,
              justifyContent: 'center',
            }}>
            {/* {data.map((item, index) => {
              return idx === index ? (
                <View style={styles.container}>
                  <View
                    style={[
                      styles.seekBar,
                      {
                        width: `${progress * 100}%`,
                        backgroundColor: COLORS.WHITE,
                        // borderWidth:1
                      },
                    ]}
                  />
                </View>
              ) : idx > index ? (
                <View
                  style={[styles.container, { backgroundColor: COLORS.WHITE }]}
                />
              ) : (
                <View style={[styles.container]} />
              );
            })} */}
          </View>
          <Text
            style={{
              position: 'absolute',
              color: COLORS.WHITE,
              alignSelf: 'center',
              top: '35%',
              fontSize: 25,
              fontFamily: FONTS.FONT_MEDIUM,
            }}>
            {item?.title}
          </Text>
        </View>
      </TouchableWithoutFeedback>
    );
  };

  const renderHorizontalList = useMemo(
    () =>
      data.length > 0 && (
        <View
          style={{
            height: 142,
            width: responsiveWidth(85),
            marginTop: 20,
            alignSelf: 'center',
          }}>
          <FlatList
            ref={flatListRef}
            data={data}
            renderItem={renderItem}
            horizontal
            pagingEnabled
            onScroll={() => setProgress(0)}
            showsHorizontalScrollIndicator={false}
            keyExtractor={item => item.id.toString()}
            onMomentumScrollEnd={(event) => {
              const index = Math.round(event.nativeEvent.contentOffset.x / responsiveWidth(85));
              setCurrentIndex(index);
            }}
            onScrollToIndexFailed={(info) => {
              console.log('ScrollToIndex failed:', info);
              // Fallback: scroll to the closest available index
              const wait = new Promise(resolve => setTimeout(resolve, 500));
              wait.then(() => {
                flatListRef.current?.scrollToIndex({
                  index: Math.min(info.index, data.length - 1),
                  animated: true,
                });
              });
            }}
          />
        </View>
      ),
    [data, flatListRef, renderItem, setProgress],

  );

  const textInputRef = useRef(null);
  const handleUnfocus = () => {
    if (textInputRef.current) {
      textInputRef.current.blur();
    }
  };

  const getPriceDetail = ({ id, couponCode }) => {
    handleUnfocus()
    let formData = new FormData();
    if (couponCode.length < 6) {
      showToast('Please enter valid coupon');
      return;
    }
    formData.append('consultantId', id);
    formData.append('couponCode', couponCode);

    appliedCoupon(formData)
      .then(it => {
        // showToast(it?.message)
        if (it?.success) {
          setIsapply(true);
          showToast(it?.message)
          setPriceData(it?.result);
        }
      })
      .catch(err => {
        showLog(err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  // const renderConsultantCard = useMemo(
  //   () => (item, index) =>
  //     consultantCard({
  //       consultMeRef,
  //       navigation,
  //       item,
  //       setData: setConsultantdetails,
  //       index,
  //       selectScreen,
  //       goBack,
  //       coupon,
  //       setCoupon,
  //       priceData,
  //       setPriceData,
  //       userMembership
  //     }),
  //   [
  //     consultMeRef,
  //     navigation,
  //     setConsultantdetails,
  //     selectScreen,
  //     goBack,
  //     coupon,
  //     setCoupon,
  //     priceData,
  //     setPriceData,
  //   ],
  // );

  // const renderItemWrapper = useMemo(
  //   () =>
  //     ({item, index}) => {
  //       if (
  //         (index === 5 && consultantList.length >= 5) ||
  //         (index === 0 && consultantList.length < 3)
  //       ) {
  //         return (
  //           <View>
  //             {renderHorizontalList}
  //             {renderConsultantCard(item, index)}
  //           </View>
  //         );
  //       }
  //       return renderConsultantCard(item, index);
  //     },
  //   [consultantList.length, renderHorizontalList, renderConsultantCard],
  // );

  const checkPermissionForCall = async (item) => {
    if (item?.title === 'Call') {
      let microphone = await checkMicrophonePermission();
      showLog(microphone);
      if (!microphone) {
        showToast("Please provide microphone access for call.");
        return
      } else {
        checkAvailabilityOfConsultant(item)
      }

    } else if (item?.title === 'Video Call') {
      let microphone = await checkMicrophonePermission();
      let camera = await checkCameraPermission();
      if (!microphone || !camera) {
        showToast("Please provide microphone and camera access for video call.");
        return
      } else {
        checkAvailabilityOfConsultant(item)
      }
    } else {
      checkAvailabilityOfConsultant(item)
    }
  }


  const checkAvailabilityOfConsultant = (item) => {
    checkAvailability({ consultantId: consultantdetails?._id, callType: item?.title === 'Chat' ? 'chat' : item?.title === 'Call' ? 'call' : 'video' }).then(it => {
      showLog("asdfgh", it);
      if (it?.success) {
        if (it?.result?.isAvailable) {
          consultMeRef.current.close();
          navigation.navigate(NAVIGATION_KEYS.CONSULT_ME_FORM, {
            consultantDetails: consultantdetails,
            priceData,
            title: item?.title,
            mediaData: route?.params?.mediaData,
          });
        } else {
          showToast("Consultant is not available for video call");
        }
      } else {
        showToast(item?.message);
      }
    }).catch(err => {
      show
    })
  }
  return (
    <>
      <CommonHeader navigation={navigation} title="Popular Consultant" />
      <View style={styles.mainContainer}>
        {/* {data.length > 0 && (
            <View
              style={{
                height: 142,
                width: responsiveWidth(85),
                marginTop: 20,
                alignSelf: 'center',
              }}>
              <FlatList
                ref={flatListRef}
                data={data}
                renderItem={renderItem}
                horizontal
                pagingEnabled
                onScroll={() => setProgress(0)}
                showsHorizontalScrollIndicator={false}
                keyExtractor={item => item.id.toString()}
              />
            </View>
          )} */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            // marginHorizontal: 24,
            marginVertical: 13,
            gap: 10,
          }}>
          <View style={styles.searchView}>
            <Image
              source={IMAGES.SEARCH_ICON}
              style={{ height: 16, width: 16, marginRight: 7 }}
            />
            <TextInput
              placeholder="Search"
              placeholderTextColor={COLORS.GRAY_29}
              style={styles.searchText}
              value={searchKey}
              onChangeText={value => {
                setSearchKey(value);
              }}
            />
            {/* <Text style={styles.searchText}>Search</Text> */}
          </View>
          {!selectScreen && (
            <TouchableOpacity
              onPress={() =>
                navigation.navigate(
                  NAVIGATION_KEYS.FILTER_POPULAR_CONSULTANT_SCREEN,
                  {
                    Goback: filteritems,
                    skills: skills,
                    gender: gender,
                    language: language,
                    expertise: expertise,
                    popular: popular,
                    experience: experience,
                    price: price,
                    orders: orders,
                    rating: rating,
                    showExpertise: CONSULT_EXPERTISE,
                  },
                )
              }
              style={{ marginLeft: 15 }}>
              <Image
                source={IMAGES.CONS_FILTER_ICON}
                style={{ height: 40, width: 40 }}
                resizeMode="contain"
              />
            </TouchableOpacity>
          )}
        </View>
        {loader ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={COLORS.PRIMARY_COLOR} />
            <Text style={styles.loaderText}>Loading consultants...</Text>
          </View>
        ) : consultantList?.length > 0 ? (
          <FlatList
            contentContainerStyle={{ paddingBottom: 65 }}
            data={consultantList}
            keyExtractor={({ item, index }) => item?._id}
            renderItem={({ item, index }) => {
              return index === 5 && consultantList?.length >= 5 ? (
                <View>
                  {data?.length > 0 && (
                    <View
                      style={{
                        height: 142,
                        width: responsiveWidth(85),
                        marginTop: 20,
                        alignSelf: 'center',
                      }}>
                      <FlatList
                        ref={flatListRef}
                        data={data}
                        renderItem={renderItem}
                        horizontal
                        pagingEnabled
                        onScroll={() => setProgress(0)}
                        showsHorizontalScrollIndicator={false}
                        keyExtractor={item => item.id.toString()}
                        onMomentumScrollEnd={(event) => {
                          const index = Math.round(event.nativeEvent.contentOffset.x / responsiveWidth(85));
                          setCurrentIndex(index);
                        }}
                        onScrollToIndexFailed={(info) => {
                          console.log('ScrollToIndex failed:', info);
                          // Fallback: scroll to the closest available index
                          const wait = new Promise(resolve => setTimeout(resolve, 500));
                          wait.then(() => {
                            flatListRef.current?.scrollToIndex({
                              index: Math.min(info.index, data.length - 1),
                              animated: true,
                            });
                          });
                        }}
                      />
                    </View>
                  )}

                  <ConsultantCard
                    {...{
                      consultMeRef,
                      navigation,
                      item: item,
                      setData: setConsultantdetails,
                      index,
                      selectScreen,
                      goBack,
                      coupon,
                      setCoupon,
                      priceData,
                      setPriceData,
                      userMembership
                    }}
                  />
                </View>
              ) : index === 0 && consultantList?.length < 3 ? (
                <View>
                  {data?.length > 0 && (
                    <View
                      style={{
                        height: 142,
                        width: responsiveWidth(85),
                        marginTop: 20,
                        alignSelf: 'center',
                      }}>
                      <FlatList
                        ref={flatListRef}
                        data={data}
                        renderItem={renderItem}
                        horizontal
                        pagingEnabled
                        onScroll={() => setProgress(0)}
                        showsHorizontalScrollIndicator={false}
                        keyExtractor={item => item.id.toString()}
                        onMomentumScrollEnd={(event) => {
                          const index = Math.round(event.nativeEvent.contentOffset.x / responsiveWidth(85));
                          setCurrentIndex(index);
                        }}
                        onScrollToIndexFailed={(info) => {
                          console.log('ScrollToIndex failed:', info);
                          // Fallback: scroll to the closest available index
                          const wait = new Promise(resolve => setTimeout(resolve, 500));
                          wait.then(() => {
                            flatListRef.current?.scrollToIndex({
                              index: Math.min(info.index, data.length - 1),
                              animated: true,
                            });
                          });
                        }}
                      />
                    </View>
                  )}

                  <ConsultantCard
                    {...{
                      consultMeRef,
                      navigation,
                      item: item,
                      setData: setConsultantdetails,
                      index,
                      selectScreen,
                      goBack,
                      coupon,
                      setCoupon,
                      priceData,
                      setPriceData,
                      userMembership
                    }}
                  />
                </View>
              ) : (
                <ConsultantCard
                  {...{
                    consultMeRef,
                    navigation,
                    item: item,
                    setData: setConsultantdetails,
                    index,
                    selectScreen,
                    goBack,
                    coupon,
                    setCoupon,
                    priceData,
                    setPriceData,
                    userMembership
                  }}
                />
              );
            }}
            onEndReached={() => loadMoreData('hlo')}
            onEndReachedThreshold={0.1}
            ListFooterComponent={renderFooter}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <Text
            style={{
              color: COLORS.GRAY_29,
              fontSize: 20,
              alignSelf: 'center',
              marginTop: 30,
              fontFamily: FONTS.FONT_BOLD,
            }}>
            No Results
          </Text>
        )}
        {!selectScreen && (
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
                width: '100%',
                bottom: 30,
              },
              styles.navigateComponent,
            ]}>
            <TouchableOpacity
              style={{
                backgroundColor: hover === '1' ? '#C92F38' : '#FFF',
                height: '100%',
                flex: 1,
                borderTopLeftRadius: 77,
                borderBottomLeftRadius: 77,
                marginLeft: 2,
              }}
              onPress={() => {
                setHover('1');
              }}>
              <View
                style={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 6,
                  marginLeft: 2,
                }}>
                <Image
                  source={IMAGES.CHAT_ICON_IMAGE}
                  resizeMode="contain"
                  style={{ height: 16, width: 21 }}
                  tintColor={hover === '1' ? '#FFF' : '#484848'}
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 12,
                    color: hover === '1' ? '#FFF' : '#484848',
                    marginTop: 3,
                  }}>
                  Chat
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                backgroundColor: hover === '2' ? '#C92F38' : '#FFF',
                height: '100%',
                flex: 1,
              }}
              onPress={() => {
                setHover('2');
              }}>
              <View
                style={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 6,
                }}>
                <Image
                  source={IMAGES.CALL_ICON}
                  resizeMode="contain"
                  style={{ height: 16, width: 16 }}
                  tintColor={hover === '2' ? '#FFF' : '#484848'}
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 12,
                    color: hover === '2' ? '#FFF' : '#484848',
                    marginTop: 3,
                  }}>
                  Call
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                backgroundColor: hover === '3' ? '#C92F38' : '#FFF',
                height: '100%',
                flex: 1,
                borderTopRightRadius: 77,
                borderBottomRightRadius: 77,
                marginRight: 2,
              }}
              onPress={() => {
                setHover('3');
              }}>
              <View
                style={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 6,
                }}>
                <Image
                  source={IMAGES.VIDEO_CALL_ICON}
                  resizeMode="contain"
                  style={{ height: 16, width: 21 }}
                  tintColor={hover === '3' ? '#FFF' : '#484848'}
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 12,
                    color: hover === '3' ? '#FFF' : '#484848',
                    marginTop: 3,
                  }}>
                  Video
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        )}
      </View>
      {/* {showLog("+++++++++++",consultantdetails)} */}
      <RBSheet
        ref={consultMeRef}
        onClose={() => { setCouponCode(""), setIsapply(false) }}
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
            borderTopStartRadius: 16,
            borderTopEndRadius: 16,
            height: 'auto',
            paddingTop: 10,
            paddingBottom: 20,
            // paddingBottom: 12,
            // minHeight:200
            // backgroundColor: '#0A0A0A',
          },
        }}>
        <View
          style={{
            paddingHorizontal: 24,
            marginTop: 8,
            flexDirection: 'row',
            justifyContent: 'space-between',
            borderBottomWidth: 0.7,
            paddingBottom: 16,
            borderColor: '#4A4A4A80',
          }}>
          <View style={{ flexDirection: 'row' }}>
            <Image
              style={{ height: 40, width: 40, borderRadius: 20 }}
              resizeMode="cover"
              source={{ uri: consultantdetails?.profileImage }}
            />
            <View style={{ justifyContent: 'space-between', marginLeft: 14 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: COLORS.GRAY_29,
                }}>
                {consultantdetails?.name}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Image
                  style={{ height: 14, width: 14 }}
                  source={IMAGES.VEDIC_COIN}
                />
                <Text
                  style={{
                    fontSize: 14,
                    fontFamily: FONTS.FONT_REGULAR,
                    color: COLORS.GRAY_29,
                    marginLeft: 4,
                  }}>
                  {priceData?.consultantChargeCoinMin || 0}/min
                </Text>
              </View>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[styles.greetingStyle, { color: COLORS.GRAY_29, paddingRight: 5 }]}>

              Wallet :
            </Text>
            <View
              style={{
                flexDirection: 'row',
                paddingTop: 5,
                paddingBottom: 4,
                paddingLeft: 9,
                paddingRight: 10,
                borderWidth: 1,
                borderColor: '#4A4A4A80',
                borderRadius: 6,
                alignItems: 'center',
              }}>
              <Image
                source={IMAGES.VEDIC_COIN}
                style={{ height: 16, width: 16 }}
              />
              <Text
                style={{
                  fontSize: 16,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: COLORS.GRAY_29,
                  marginLeft: 2,
                }}>
                {Number(availableCoin || 0).toFixed(2)}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => { consultMeRef.current.close(), setIsapply(false) }}
              style={{ padding: 5, marginLeft: 10 }}>
              <Image
                source={IMAGES.CLOSE_ICON}
                resizeMode="contain"
                style={{ height: 15, width: 15 }}
              />
            </TouchableOpacity>
          </View>
        </View>
        <View style={{ marginTop: 9, marginHorizontal: 24 }}>
          {[
            { id: 1, image: IMAGES.CHAT_ICON_IMAGE, title: 'Chat' },
            { id: 2, image: IMAGES.CALL_ICON, title: 'Call' },
            // {id: 3, image: IMAGES.VIDEO_CALL_ICON, title: 'Video Call'},
          ]?.map((item, index) => {
            return (
              <TouchableOpacity
                onPress={() => {
                  // consultMeRef.current.close();
                  // navigation.navigate(NAVIGATION_KEYS.CONSULT_ME_FORM, {
                  //   consultantDetails: consultantdetails,
                  //   priceData,
                  //   title: item?.title,
                  //   mediaData: route?.params?.mediaData,
                  // });
                  // checkAvailabilityOfConsultant(item);
                  checkPermissionForCall(item)
                }}
                key={index}
                style={styles.container2}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingTop: 15,
                    paddingBottom: 14,
                    paddingRight: 18,
                    paddingLeft: 19,
                    justifyContent: 'space-between',
                  }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Image
                      source={item?.image}
                      style={{ height: 30, width: 24 }}
                      resizeMode="contain"
                    />
                    <Text
                      style={{
                        marginLeft: 11,
                        fontSize: 16,
                        fontFamily: FONTS.FONT_REGULAR,
                        color: COLORS.GRAY_29,
                      }}>
                      {item?.title}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Image
                      style={{ height: 16, width: 16 }}
                      source={IMAGES.VEDIC_COIN}
                    />
                    {item?.id === 1 ? (
                      <>
                        <Text
                          style={{
                            fontSize: 16,
                            fontFamily: FONTS.FONT_REGULAR,
                            color: COLORS.GRAY_29,
                            marginLeft: 3,
                          }}>
                          {priceData?.isFirstChatFreeWithConsultant
                            ? 0
                            : priceData?.consultantFinalCallChargeCoinMin}
                          /min
                        </Text>
                        {isapply && ( //
                          <Text
                            style={{
                              fontSize: 12,
                              fontFamily: FONTS.FONT_BOLD,
                              color: COLORS.GRAY_29,
                              marginLeft: 3,
                              textDecorationLine: 'line-through',
                            }}>
                            {priceData?.consultantChargeCoinMin}
                            /min
                          </Text>
                        )}
                      </>
                    ) : (
                      <>
                        <Text
                          style={{
                            fontSize: 16,
                            fontFamily: FONTS.FONT_REGULAR,
                            color: COLORS.GRAY_29,
                            marginLeft: 3,
                          }}>
                          {priceData?.consultantFinalCallChargeCoinMin || 0}/min
                        </Text>
                        {isapply && ( //
                          <Text
                            style={{
                              fontSize: 12,
                              fontFamily: FONTS.FONT_BOLD,
                              color: COLORS.GRAY_29,
                              marginLeft: 3,
                              textDecorationLine: 'line-through',
                            }}>
                            {priceData?.consultantChargeCoinMin}
                            /min
                          </Text>
                        )}
                      </>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={styles.remindersHeaderContainer}>
          <Text style={[styles.greetingStyle, { color: COLORS.GRAY_29 }]}>
            Coupon Code
          </Text>
        </View>
        <View
          style={{
            flexDirection: 'row',
            borderWidth: 0.7,
            marginHorizontal: 24,
            borderRadius: 8,
            borderColor: '#4A4A4A',
            paddingRight: 14,
            paddingLeft: 16,
            marginTop: 20,
          }}>
          <TextInput
            ref={textInputRef}
            style={[styles.greetingStyle, { flex: 1, color: COLORS.GRAY_29 }]}
            placeholder="Enter code here"
            placeholderTextColor="#4a4a4a80"
            value={couponCode}
            onChangeText={setCouponCode}
            maxLength={15}
            onFocus={() => setIsapply(false)}
          />
          <MainButton
            title={isapply ? 'Applied' : 'Apply'}
            onPress={() => getPriceDetail({ id: consultantdetails?._id, couponCode: couponCode })}
            containerStyle={{
              borderRadius: 6,
              paddingTop: 6,
              paddingBottom: 5,
              paddingLeft: 18,
              paddingRight: 19,
              marginVertical: 10,
              backgroundColor: isapply ? 'grey' : COLORS.PRIMARY_COLOR
              // paddingVertical:5
            }}
            disabled={isapply ? true : false}
            textStyle={{
              fontSize: 14,
            }}
          />
        </View>
        {/* {availableCoin <= 5 * priceData?.consultantFinalCallChargeCoinMin ? 
          <MainButton
          onPress={handlePress}
          containerStyle={{
            marginVertical: 10,
            borderRadius: 10,
            borderWidth: 0.5,
            borderColor: COLORS.PRIMARY_COLOR,
            marginHorizontal:24
            
          }}
          title={'Recharge Now'}
        />
        : null}
        {/* {showQuickRecharge &&
       <QuickRecharge />
      } */}


        <Text
          style={[
            styles.greetingStyle,
            {
              color: COLORS.GRAY_29,
              fontSize: 12,
              marginHorizontal: 24,
              marginTop: 7,
            },
          ]}>
          By tapping “Consult Me” you are accepting the Vedic Meet’s terms and conditions and Privacy Policy.
        </Text>
        {/* <MainButton
          title={'Consult Me'}

          containerStyle={{
            borderRadius: 60,
            marginHorizontal: 24,
            marginTop: 13,
          }}
        /> */}
      </RBSheet>
    </>
  );
};

export default PopularConsultant;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  searchView: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    paddingVertical: Platform.OS === 'ios' ? 9 : 5,
    paddingHorizontal: 15,
    alignItems: 'center',
    borderColor: '#F6F6F6',
    backgroundColor: '#F6F6F6',
    borderRadius: 12,
  },
  searchText: {
    flex: 1,
    paddingVertical: 4,
    color: '#484848',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
  container: {
    borderRadius: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(74, 74, 74, 0.50)',
    backgroundColor: '#F5F7F6',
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
  container2: {
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: 'rgba(74, 74, 74, 0.50)',
    backgroundColor: '#FFF',
    marginVertical: 6,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.5,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  greetingStyle: {
    fontSize: 16,
    fontFamily: FONTS.FONT_REGULAR,
    color: `${COLORS.GRAY_29}80`,
    marginTop: 4,
  },
  remindersHeaderContainer: {
    backgroundColor: COLORS.BACKGROUND_COLOR,
    // marginHorizontal: -25,
    paddingTop: 13,
    paddingBottom: 12,
    paddingHorizontal: 25,
    marginTop: 6,
  },
  footer: {
    marginTop: 20,
    marginBottom: 40,
  },
  container: {
    height: 2,
    backgroundColor: 'grey',
    borderRadius: 10,
    overflow: 'hidden',
    width: 30,
    marginBottom: 34,
    marginHorizontal: 4,
    // backgroundColor:'red'
  },
  seekBar: {
    height: '100%',
    borderRadius: 10,
  },
  navigateComponent: {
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
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 100,
  },
  loaderText: {
    marginTop: 15,
    fontSize: 16,
    fontFamily: FONTS.FONT_REGULAR,
    color: COLORS.GRAY_29,
  },
});
