import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, ImageBackground, RefreshControl, Animated, FlatList, TouchableWithoutFeedback, Dimensions, Linking, ActivityIndicator } from 'react-native'
import React, { useState, useEffect, useRef, useCallback, useMemo, memo } from 'react'
import dynamicLinks from '@react-native-firebase/dynamic-links';

import { useDispatch, useSelector } from 'react-redux';
import ParentWrapper from '../../components/layouts/parent-wrapper';
import controller from '../../utils/controller/_index';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import { firebaseToken } from '../../utils/firebase';
import { getDeviceId, getDeviceName } from '../../utils/devices';
import { requestPermissions } from '../../utils/request-permissions';
import { ConsultantViewJSX } from '../../components/uniques/consultant-view';
import ConsultantCard from '../PopularConsultant/smallComponent';
import { navigate} from '../_index';
import { _appScreens } from '../_names';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';
import IMAGES from '../../constants/Images';
import FastImage from 'react-native-fast-image';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import Video from 'react-native-video';
import { FinalPriceText, getFinalPrice, getValueFromAsyncStorage, showLog } from '../../utils/functions/commons';
import { getBannerList, getNotificationCount } from './HomeScreenAPI';
import { getUserDataAsync, getUserDataGraphologyAsync } from '../../redux/features/userDetailsSlice';
import { getAvailableAmount } from '../../redux/features/paymentSlice';
import { STORAGE_KEYS } from '../../utils/constant';
import { updateToken } from '../../redux/features/AuthSlice';
import useSocketInit from '../../hooks/useSocketInit';
import { APP_SOCKET_URI } from '../../utils/constant';
import { useIsFocused } from '@react-navigation/native';
import {signOut } from '../../utils/commons';
import { useVoipToken } from '../../hooks/useVoipToken';
import useCache from '../../hooks/useCache';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
import { CongratulationsModal } from '../Feedback/Feedback';
import { Platform } from 'react-native';

const options = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: true,
};


export const handlePress = () => {
  if (ReactNativeHapticFeedback) {
    ReactNativeHapticFeedback.trigger("impactMedium", options);
  }
};


export const FormSuccess = () => {
  if (ReactNativeHapticFeedback) {
    ReactNativeHapticFeedback.trigger("notificationSuccess", options);
  }
}
const getNextIndex = (currentIdx, problemsLength) => {
  // Generate random index that's different from current
  let nextIdx;
  do {
    nextIdx = Math.floor(Math.random() * problemsLength);
  } while (nextIdx === currentIdx);
  return nextIdx;
};

export default function Screen({ navigation }) {
  // 1. All hooks must be at the top level
  const isFocused = useIsFocused();
  const dispatch = useDispatch();
  const { socket } = useSocketInit(APP_SOCKET_URI);
  // Optimize Redux selectors to prevent unnecessary re-renders
  const userData = useSelector(item => item?.userData?.userData, (prev, next) => {
    if (!prev && !next) return true;
    if (!prev || !next) return false;
    return prev === next || JSON.stringify(prev) === JSON.stringify(next);
  });
  const userSeedInfo = useSelector(item => item?.user, (prev, next) => {
    if (!prev && !next) return true;
    if (!prev || !next) return false;
    return prev === next || JSON.stringify(prev) === JSON.stringify(next);
  });
  
  const [load, setLoad] = useState(false);
  const [openCons, setOpenCons] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [recentConsultant, setRecentConsultant] = useState(null);
  const [canceledORMissedConsultant, setCanceledORMissedConsultant] = useState(null);
  const [bannerList, setBannerList] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [bannerCurrentIndex, setBannerCurrentIndex] = useState(0);
  const bannerFlatListRef = useRef(null);
  const bannerAutoScrollTimer = useRef(null);
  const bannerResumeTimer = useRef(null);
  const [explore, setexploreList] = useState([]);
  const [popularConsultantList, setPopularConsultantList] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [introVideoUrl, setIntroVideoUrl] = useState(null);
  const [modalcall, setmodalcall] = useState(false);
  const { token, error } = useVoipToken();
  const [get, set, del] = useCache()
  const [isIntroVideoReady, setIsIntroVideoReady] = useState(false);
  const [isIntroVideoLoading, setIsIntroVideoLoading] = useState(true);
  const [isIntroVideoVisible, setIsIntroVideoVisible] = useState(false);
  const [isIntroVideoPausedByUser, setIsIntroVideoPausedByUser] = useState(true); // Start paused (no autoplay)
  const introVideoRef = useRef(null);
  const introVideoContainerRef = useRef(null);
  const scrollViewRef = useRef(null);
  const introVideoLayout = useRef({ y: 0, height: 0 });
  const [videoReviewPausedStates, setVideoReviewPausedStates] = useState({});
  const [videoReviewVisibleStates, setVideoReviewVisibleStates] = useState({});
  const [currentlyPlayingVideo, setCurrentlyPlayingVideo] = useState(null);
  const [customerReviewCurrentIndex, setCustomerReviewCurrentIndex] = useState(0);
  const videoReviewRefs = useRef({});
  const videoReviewContainerRefs = useRef({});
  const customerReviewFlatListRef = useRef(null);

  // Function to fetch recent consultant data - memoized
  const fetchRecentConsultant = useCallback(async (consultantId) => {
    try {
      const { success, data } = await controller.commons.consultantDetails(consultantId);
      if (success && data.consultant) {
        const consultant = data.consultant;
        // Check if consultant is online (any of the session statuses are true)
        const isOnline = consultant?.sessionsStatus?.isChatLive || 
                         consultant?.sessionsStatus?.isVoiceLive || 
                         consultant?.sessionsStatus?.isVideoLive;
        
        if (isOnline) {
          setRecentConsultant(consultant);
          return true; // Found an online consultant
        } else {
          setRecentConsultant(null);
        }
      } else {
        setRecentConsultant(null);
      }
      return false; // Consultant is offline or not found
    } catch (error) {
      setRecentConsultant(null);
      return false; // Error occurred, continue searching
    }
  }, []);


  const findOnlineRecentConsultant = async () => {
    if (userSeedInfo?.alreadyTakenConsultancies?.length > 0) {
      // Sort by most recent consultation date (createdAt) to get the latest consultants first
      const sortedConsultancies = [...userSeedInfo.alreadyTakenConsultancies].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
      );
      
      let foundOnline = false;
      // Check each consultant sequentially until we find one that's online
      for (const consultancy of sortedConsultancies) {
        const consultantId = consultancy?.consultant_id;
        if (consultantId) {
          const found = await fetchRecentConsultant(consultantId);
          // If we found an online consultant, stop searching
          if (found) {
            foundOnline = true;
            break;
          }
        }
      }
      
      // If no online consultant was found after checking all, set to null
      if (!foundOnline) {
        setRecentConsultant(null);
      }
    } else {
      setRecentConsultant(null);
    }
  };
  // 3. All useRef hooks
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const animationRef = useRef(null);

  // Memoize problems array
  const problems = useMemo(() => ['Depression', 'Stress', 'Relationship', 'Anxiety', 'Career', 'Finance', 'Health', 'Marriage', 'Exam', 'Family'], []);

  useEffect(() => {
    const checkPermissions = async () => {
      await requestPermissions();
    };

    const alwaysRunToStayUpdated = async () => {
      const _firebaseToken = await firebaseToken();
      const _deviceId = getDeviceId();
      const _deviceName = getDeviceName();
      let res = controller.home.updateDeviceInfo({
        token: _firebaseToken,
        deviceId: _deviceId,
        deviceName: _deviceName,
        ...(token ? { voipToken: token } : {})
      });
    };

    checkPermissions();
    alwaysRunToStayUpdated();
    
    getList();
  }, [token]);

  // 5. Second useEffect for data fetching when screen is focused
  useEffect(() => {
    if (isFocused && userSeedInfo) {
      getNotifyCount();
      dispatch(getUserDataAsync());
      dispatch(getUserDataGraphologyAsync());
      dispatch(getAvailableAmount());

      setTimeout(async () => {
        if (userSeedInfo && isFocused) {
          try {
            const _continueToConsultantScreen = await getValueFromAsyncStorage(STORAGE_KEYS.continueToConsultantScreen);
            if (_continueToConsultantScreen) {
              const parsedData = JSON.parse(_continueToConsultantScreen);
              if (parsedData?.at) {
                const timeDifference = (new Date() - new Date(parsedData.at)) / 1000;
                if (timeDifference <= 10) {
                  if (parsedData?.isReallyNewUser) {
                    navigate(_appScreens.consultantDirectCall);
                    return;
                  }
                  navigate('app', {
                    screen: _appScreens.home,
                    params: { screen: 'ConsultancyScreen' }
                  });
                  return;
                }
              }
            }
          } catch (error) {
            console.error('Error checking continueToConsultantScreen:', error);
          }
        }
      }, 500);
    }
  }, [isFocused, userSeedInfo]);

  useEffect(() => {
    if (isFocused) {
      (async () => {
        const _userWaitlistStatus = await controller.sessions.waitlistStatus();
        if (_userWaitlistStatus?.success)
          if (_userWaitlistStatus?.data?.isUserAlreadyHasPlaystoreReview) {
            setmodalcall(false);
          } else {
            setmodalcall(true);
          }
      })()
    } else {
      setmodalcall(false);
    }
  }, [isFocused]);

  // Pause video when screen is not focused
  useEffect(() => {
    if (!isFocused) {
      if (introVideoRef.current) {
        setIsIntroVideoPausedByUser(true);
      }
      // Pause all video reviews when screen loses focus
      setVideoReviewPausedStates(prev => {
        const newState = {};
        Object.keys(prev).forEach(key => {
          newState[key] = true;
        });
        return newState;
      });
      setCurrentlyPlayingVideo(null);
    }
  }, [isFocused]);

  // Cleanup video refs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      // Pause all videos and clear refs on unmount
      Object.keys(videoReviewRefs.current).forEach(videoId => {
        if (videoReviewRefs.current[videoId]?.current) {
          // Video will be cleaned up automatically, but we ensure it's paused
        }
      });
      videoReviewRefs.current = {};
      videoReviewContainerRefs.current = {};
      setVideoReviewPausedStates({});
      setVideoReviewVisibleStates({});
      setCurrentlyPlayingVideo(null);
    };
  }, []);

  // Fetch recent consultant data
  useEffect(() => {
    if (userSeedInfo?.alreadyTakenConsultancies?.length > 0) {
      // Sort by most recent consultation date (createdAt) to get the latest consultant
      const sortedConsultancies = [...userSeedInfo.alreadyTakenConsultancies].sort((a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt)
      );
      const mostRecentConsultantId = sortedConsultancies[0]?.consultant_id;
      if (mostRecentConsultantId) {
        fetchRecentConsultant(mostRecentConsultantId);
      }
    };
    
    findOnlineRecentConsultant();
  }, [userSeedInfo?.alreadyTakenConsultancies]);

  // Fetch canceled or missed consultant data
  useEffect(() => {
    if (userSeedInfo?.canceledORMissedConsultancies?.length > 0) {
      const canceledORMissedData = userSeedInfo.canceledORMissedConsultancies[0];
      const consultantId = canceledORMissedData?.consultant_id;
      if (consultantId) {
        // Fetch consultant details for canceled/missed
        const fetchCanceledORMissedConsultant = async () => {
          try {
            const { success, data } = await controller.commons.consultantDetails(consultantId);
            if (success) {
              setCanceledORMissedConsultant(data.consultant);
            }
          } catch (error) {
            console.error('Error fetching canceled/missed consultant:', error);
          }
        };
        fetchCanceledORMissedConsultant();
      }
    } else {
      setCanceledORMissedConsultant(null);
    }
  }, [userSeedInfo?.canceledORMissedConsultancies]);

  // 6. Third useEffect for animation - only run when focused
  useEffect(() => {
    if (!isFocused) return;

    const cycleWords = () => {
      if (animationRef.current) {
        animationRef.current.stop();
      }

      animationRef.current = Animated.sequence([
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: -20,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
      ]);

      animationRef.current.start(() => {
        setCurrentIndex(prevIndex => getNextIndex(prevIndex, problems.length));

        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
        ]).start();
      });
    };

    const intervalId = setInterval(cycleWords, 3000);

    return () => {
      clearInterval(intervalId);
      if (animationRef.current) {
        animationRef.current.stop();
      }
    };
  }, [isFocused, fadeAnim, translateY, problems.length]);

  // 7. useEffect for deeplink
  useEffect(() => {
    const unsubscribe = dynamicLinks().onLink((link) => { });
    const navigationHndler = (screen) => {
      // Check if it's consultation with userId parameter
      if (screen.includes('consultation?userId=')) {
        const userId = screen.split('userId=')[1];
        if (userId) {
          navigate(NAVIGATION_KEYS.CONSULTANT_DETAIL_PAGE, {
            id: userId
          });
          return;
        }
      }

      if (screen === 'consultancy' || screen === 'consultation') {
        navigate('app', {
          screen: _appScreens.home,
          params: { screen: 'ConsultancyScreen' }
        });
      } else if (screen === 'support') {
        navigate('app', {
          screen: _appScreens.TicketHistoryScreen
        });
      }
    }

    dynamicLinks().getInitialLink().then((link) => {
      if (link) {
        const screenName = link.url.split('/').pop();
        navigationHndler(screenName);
      }
    });

    const handleDeepLink = (url) => {
      const screenName = url.split('/').pop();
      navigationHndler(screenName);
    };

    Linking.getInitialURL().then((url) => {
      if (url) { handleDeepLink(url); }
    });

    const linkingListener = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    return () => {
      linkingListener?.remove();
      unsubscribe();
    };
  }, []);

  // Memoize navigation handlers
  const handleNavigateToMusic = useCallback(() => {
    handlePress();
    navigation.navigate('app', { screen: _appScreens.musicWelcomePage });
  }, [navigation]);

  const handleNavigateToMeditation = useCallback(() => {
    handlePress();
    navigation.navigate("app", { screen: _appScreens.meditationWelcomePage });
  }, [navigation]);

  const handleNavigateToVastu = useCallback(() => {
    handlePress();
    navigation.navigate(_appScreens.vastuMainScreen);
  }, [navigation]);

  const handleNavigateToRemedy = useCallback(() => {
    handlePress();
    navigation.navigate("app", { screen: _appScreens.remedyScreen });
  }, [navigation]);

  // Memoize SubHead array
  const SubHead = useMemo(() => [
    {
      id: 1,
      title: 'Binurals',
      image: IMAGES.NEW_MUSIC_ICON,
      onPress: handleNavigateToMusic
    },
    {
      id: 2,
      title: 'Meditation',
      image: IMAGES.NEW_MEDITATION_ICON,
      onPress: handleNavigateToMeditation
    },
    {
      id: 3,
      title: 'V-Compass',
      image: IMAGES.NEW_COMPASS_ICON,
      onPress: handleNavigateToVastu,
    },
    {
      id: 4,
      title: 'Remedy',
      image: IMAGES.NEW_REMEDY_ICON,
      onPress: handleNavigateToRemedy
    },
  ], [handleNavigateToMusic, handleNavigateToMeditation, handleNavigateToVastu, handleNavigateToRemedy]);



  const handleRefresh = useCallback(async () => {
    // Clear cache on manual refresh to get fresh data
    const CACHE_KEYS = {
      BANNER_LIST: 'home_banner_list',
      INTRO_VIDEO: 'home_intro_video',
      VIDEO_REVIEWS: 'home_video_reviews',
      CATEGORY_LIST: 'home_category_list',
    };

    // Clear cached data
    await del(CACHE_KEYS.BANNER_LIST);
    await del(CACHE_KEYS.INTRO_VIDEO);
    await del(CACHE_KEYS.VIDEO_REVIEWS);
    await del(CACHE_KEYS.CATEGORY_LIST);

    getNotifyCount();
    dispatch(getUserDataAsync());
    dispatch(getUserDataGraphologyAsync());
    dispatch(getAvailableAmount());
    getList();

    storeToken();
  }, [dispatch, del, get, set]);

  const storeToken = async () => {
    try {
      const response = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);

      if (!response) {
        return;
      }

      if (socket && !socket.connected) {
        socket.auth = {
          token: `Bearer ${response}`,
        };
        socket.connect();
      }
      dispatch(updateToken(response));
    } catch (error) {
      showLog('Error in storeToken:', error);
    }
  };

  const getNotifyCount = () => {
    return getNotificationCount()
      .then(it => {
        if (it?.success) setNotificationCount(it?.result);
        else if (it?.code == 404) {
          signOut({ navigation });
        }
      })
      .catch(err => {
        showLog(err);
      });
  };


  const getList = async () => {
    setLoading(true);
    
    // Cache keys
    const CACHE_KEYS = {
      BANNER_LIST: 'home_banner_list',
      INTRO_VIDEO: 'home_intro_video',
      VIDEO_REVIEWS: 'home_video_reviews',
      CATEGORY_LIST: 'home_category_list',
    };

    try {
      // Try to get cached data first
      const cachedBannerList = await get(CACHE_KEYS.BANNER_LIST);
      const cachedIntroVideo = await get(CACHE_KEYS.INTRO_VIDEO);
      const cachedVideoReviews = await get(CACHE_KEYS.VIDEO_REVIEWS);

      // Set cached data if available
      if (cachedBannerList) {
        setBannerList(cachedBannerList);
      }
      if (cachedIntroVideo) {
        setIntroVideoUrl(cachedIntroVideo);
      }
      if (cachedVideoReviews) {
        setFeedbackList(cachedVideoReviews);
      }

      // Fetch fresh data from API
      const item = await getBannerList();
    
      // Set dynamic data (changes frequently)
      setexploreList(item?.result?.explore || []);
      setPopularConsultantList(item?.result?.populatConsultant || []);

      // Cache static data (doesn't change frequently)
      const bannerListData = item?.result?.list || [];
      const introVideoData = item?.result?.introVideoUrl || null;
      const videoReviewsData = item?.result?.feedbackList || [];

      // Update state with fresh data
      setBannerList(bannerListData);
      setFeedbackList(videoReviewsData);
      if (introVideoData) {
        setIntroVideoUrl(introVideoData);
      }

      // Cache the static data
      // Banner list: cache for 1 hour (60 minutes)
      if (bannerListData.length > 0) {
        await set(CACHE_KEYS.BANNER_LIST, 60, bannerListData);
      }
      
      // Intro video: cache for 24 hours (1440 minutes)
      if (introVideoData) {
        await set(CACHE_KEYS.INTRO_VIDEO, 1440, introVideoData);
      }
      
      // Video reviews: cache for 1 hour (60 minutes)
      if (videoReviewsData.length > 0) {
        await set(CACHE_KEYS.VIDEO_REVIEWS, 60, videoReviewsData);
      }

    } catch (err) {
      showLog(err);
    } finally {
      setLoading(false);
    }
  };
  const [exploreCurrentIndex, setExploreCurrentIndex] = useState(0);

  const renderExplorePaginationDots = () => {
    return (
      <View style={{
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
        gap: 8
      }}>
        {explore?.map((_, index) => (
          <View
            key={index}
            style={{
              width: index === exploreCurrentIndex ? 16 : 12,
              height: index === exploreCurrentIndex ? 16 : 12,
              backgroundColor: index === exploreCurrentIndex ? '#c92f38' : '#D9D9D9',
              borderRadius: 100,
            }}
          />
        ))}
      </View>
    );
  };

  const { width: screenWidth } = Dimensions.get('window');

  // Banner auto-scroll effect
  useEffect(() => {
    if (bannerList?.length > 1 && isFocused) {
      bannerAutoScrollTimer.current = setInterval(() => {
        setBannerCurrentIndex(prevIndex => {
          const nextIndex = (prevIndex + 1) % bannerList.length;
          try {
            bannerFlatListRef?.current?.scrollToIndex({
              animated: true,
              index: nextIndex,
            });
          } catch (error) {
            // Fallback: use scrollToOffset if scrollToIndex fails
            const offset = nextIndex * responsiveWidth(89);
            bannerFlatListRef?.current?.scrollToOffset({
              animated: true,
              offset: offset,
            });
          }
          return nextIndex;
        });
      }, 3000); // Auto-scroll every 3 seconds
    }

    return () => {
      if (bannerAutoScrollTimer.current) {
        clearInterval(bannerAutoScrollTimer.current);
        bannerAutoScrollTimer.current = null;
      }
      if (bannerResumeTimer.current) {
        clearTimeout(bannerResumeTimer.current);
        bannerResumeTimer.current = null;
      }
    };
  }, [bannerList?.length, isFocused]);

  // Pause auto-scroll on manual scroll
  const handleBannerScrollBegin = useCallback(() => {
    if (bannerAutoScrollTimer.current) {
      clearInterval(bannerAutoScrollTimer.current);
      bannerAutoScrollTimer.current = null;
    }
    // Clear any pending resume timer
    if (bannerResumeTimer.current) {
      clearTimeout(bannerResumeTimer.current);
      bannerResumeTimer.current = null;
    }
  }, []);

  // Resume auto-scroll after manual scroll ends
  const handleBannerScrollEnd = useCallback(() => {
    // Clear any existing resume timer
    if (bannerResumeTimer.current) {
      clearTimeout(bannerResumeTimer.current);
    }
    
    if (bannerList?.length > 1 && isFocused) {
      // Restart timer after a delay
      bannerResumeTimer.current = setTimeout(() => {
        if (isFocused && bannerList?.length > 1 && !bannerAutoScrollTimer.current) {
          bannerAutoScrollTimer.current = setInterval(() => {
            setBannerCurrentIndex(prevIndex => {
              const nextIndex = (prevIndex + 1) % bannerList.length;
              try {
                bannerFlatListRef?.current?.scrollToIndex({
                  animated: true,
                  index: nextIndex,
                });
              } catch (error) {
                const offset = nextIndex * responsiveWidth(89);
                bannerFlatListRef?.current?.scrollToOffset({
                  animated: true,
                  offset: offset,
                });
              }
              return nextIndex;
            });
          }, 3000);
        }
      }, 5000); // Resume after 5 seconds of inactivity
    }
  }, [bannerList?.length, isFocused]);

  // Memoized banner render item
  const renderBannerItem = useCallback(({ item, index }) => {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          handlePress();
          if (item?.categoryId) {
            navigation.navigate(_appScreens.PopularConsultant, {
              CONSULT_SCREEN: true,
              CONSULT_EXPERTISE: item?.categoryId?.title,
            });
          }
        }}
        style={{
          width: responsiveWidth(89),
          height: responsiveHeight(17),
          marginLeft: index === 0 ? 6 : 0,
          marginRight: index === bannerList.length - 1 ? 6 : 0,
        }}>
        <FastImage
          source={{ uri: item?.bannerImage }}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 32,
          }}
          resizeMode="cover"
        />
        {item?.title && (
          <View
            style={{
              position: 'absolute',
              bottom: 20,
              left: 20,
              right: 20,
            }}>
            <Text
              allowFontScaling={false}
              style={{
                color: '#FFFFFF',
                fontSize: 18,
                fontFamily: FONTS.FONT_MEDIUM,
                textShadowColor: 'rgba(0, 0, 0, 0.5)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 3,
              }}>
              {item.title}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }, [bannerList.length, navigation]);

  // Memoized pagination dots
  const renderBannerPagination = useMemo(() => {
    if (!bannerList || bannerList.length <= 1) return null;
    
    return (
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          marginTop: 20,
          gap: 8,
        }}>
        {bannerList.map((_, index) => (
          <View
            key={index}
            style={{
              width: bannerCurrentIndex === index ? 16 : 8,
              height: 8,
              backgroundColor: bannerCurrentIndex === index ? '#c92f38' : '#D9D9D9',
              borderRadius: 4,
            }}
          />
        ))}
      </View>
    );
  }, [bannerList, bannerCurrentIndex]);

  // Memoized customer reviews pagination dots
  const renderCustomerReviewPagination = useMemo(() => {
    if (!displayFeedbackList || displayFeedbackList.length <= 1) return null;
    
    return (
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          marginTop: 10,
          gap: 8,
        }}>
        {displayFeedbackList.map((_, index) => (
          <View
            key={index}
            style={{
              width: customerReviewCurrentIndex === index ? 16 : 8,
              height: 8,
              backgroundColor: customerReviewCurrentIndex === index ? '#c92f38' : '#D9D9D9',
              borderRadius: 4,
            }}
          />
        ))}
      </View>
    );
  }, [displayFeedbackList, customerReviewCurrentIndex]);

  // Memoize FlatList data
  const popularConsultantListWithViewAll = useMemo(() => 
    [...(popularConsultantList || []), { isViewAll: true }],
    [popularConsultantList]
  );

  // Memoize FlatList render functions
  const renderPopularConsultant = useCallback(({ item, index }) => {
    if (item?.isViewAll) {
      return (
        <TouchableOpacity
          style={[
            styles.viewAllCard,
            { marginLeft: index === 0 ? 24 : 12 }
          ]}
          onPress={() => {
            handlePress();
            navigate('app', {
              screen: _appScreens.home,
              params: { screen: 'ConsultancyScreen' }
            });
          }}>
          <Image
            source={IMAGES.HOME_CONSULTANT_ICON}
            style={styles.viewAllIcon}
            resizeMode="contain"
          />
          <Text style={styles.viewAllText}>View All</Text>
          <Text style={styles.viewAllSubtext}>Consultants</Text>
        </TouchableOpacity>
      );
    }

    const { isOffer, price, newPrice } = getFinalPrice({
      userSeedInfo: userSeedInfo,
      actualPrice: item?.price,
      offer: item?.offer
    });

    return (
      <TouchableOpacity
        style={[
          styles.consultantCard,
          { marginLeft: index === 0 ? 24 : 12 }
        ]}
        onPress={() => {
          handlePress();
          navigate('app', { screen: _appScreens.consultantDetailPage, params: { id: item?._id } })
        }}>
        <ImageBackground
          source={{ uri: item?.profileImage }}
          style={styles.consultantCardImage}
          imageStyle={{ borderRadius: 12 }}
          resizeMode="cover">
          <View style={styles.consultantCardFooter}>
            <View style={styles.consultantCardHeader}>
              <Text numberOfLines={1} style={styles.consultantName}>
                {item?.name}
              </Text>
              {(item?.isChatLive || item?.isCallLive) && (
                <View style={styles.liveIndicator} />
              )}
            </View>
            <View style={styles.consultantPriceContainer}>
              <FinalPriceText
                isOffer={isOffer}
                price={price}
                newPrice={newPrice}
              />
            </View>
          </View>
        </ImageBackground>
      </TouchableOpacity>
    );
  }, [userSeedInfo, navigate]);

  const renderExploreItem = useCallback(({ item, index }) => {
    return (
      <TouchableOpacity
        style={styles.exploreCard}
        onPress={() => {
          handlePress();
          navigation.navigate(_appScreens.explore, {
            exploreId: item[0]?._id,
          })
        }}>
        {item?.videoThumbnail?.length > 0 && item?.media?.[0]?.type == 'video' ? (
          <ImageBackground
            source={item?.videoThumbnail ? { uri: item?.videoThumbnail } : IMAGES.COMMUNITY_CHAT_BACKGROUND}
            imageStyle={styles.exploreVideoImageStyle}
            style={styles.exploreVideoContainer}>
            <Image source={IMAGES.PLAY_WHITE_ICON} style={styles.playIcon} />
          </ImageBackground>
        ) : (
          <Image
            source={{ uri: item?.media?.[0]?.url }}
            style={styles.exploreImage}
            resizeMode="cover"
          />
        )}
        <View style={styles.exploreTitleContainer}>
          <Text style={styles.exploreTitle}>{item?.title}</Text>
        </View>
      </TouchableOpacity>
    );
  }, [navigation]);

  const renderFeedbackItem = useCallback(({ item, index }) => {
    const feedbackListLength = displayFeedbackList?.length || 0;
    const videoId = item?._id || `video-${index}`;
    const isVisible = videoReviewVisibleStates[videoId] !== false;
    const isPausedByUser = videoReviewPausedStates[videoId] !== false; // Default to paused (true)
    const isCurrentlyPlaying = currentlyPlayingVideo === videoId;
    
    // Only play if user explicitly started it (is currently playing) and is visible
    const shouldPlay = isVisible && isCurrentlyPlaying && !isPausedByUser;
    
    // Create refs if they don't exist
    if (!videoReviewRefs.current[videoId]) {
      videoReviewRefs.current[videoId] = React.createRef();
    }
    if (!videoReviewContainerRefs.current[videoId]) {
      videoReviewContainerRefs.current[videoId] = React.createRef();
    }

    return (
      <View 
        ref={videoReviewContainerRefs.current[videoId]}
        onLayout={() => {
          // Initial visibility check
          if (videoReviewContainerRefs.current[videoId]?.current) {
            videoReviewContainerRefs.current[videoId].current.measureInWindow((x, windowY, width, windowHeight) => {
              const screenHeight = Dimensions.get('window').height;
              const margin = 50;
              const isVisible = windowY + windowHeight > -margin && windowY < screenHeight + margin;
              setVideoReviewVisibleStates(prev => ({
                ...prev,
                [videoId]: isVisible
              }));
            });
          }
        }}
        style={[
        styles.feedbackCard,
        {
          marginTop: 14,
          marginRight: index === feedbackListLength - 1 ? 20 : 12,
          marginLeft: index === 0 ? 24 : 12,
          overflow: 'hidden',
          flexDirection: 'column', // Override row layout for video
          padding: 0, // Remove any padding
          position: 'relative',
          zIndex: 1,
        }
      ]}>
        {/* Video Player */}
        <View style={{ 
          position: 'relative', 
          width: '100%', 
          height: '100%', 
          flex: 1,
          overflow: 'hidden',
          borderRadius: 15,
        }}>
          <Video
            ref={videoReviewRefs.current[videoId]}
            source={{
              uri: item?.videoUrl || item?.reviewVideo || 'https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/Vedic_Meet/explore/ea7f2735-ead0-4cb7-8ceb-4ff7f0e19784.mp4'
            }}
            style={{
              width: '100%',
              height: '100%',
            }}
            resizeMode="cover"
            repeat={true}
            paused={!shouldPlay || !isFocused}
            muted={false}
            playInBackground={false}
            playWhenInactive={false}
            ignoreSilentSwitch="ignore"
            bufferConfig={{
              minBufferMs: 3000,
              maxBufferMs: 5000,
              bufferForPlaybackMs: 1000,
              bufferForPlaybackAfterRebufferMs: 2000,
            }}
            onError={(error) => {
              // Pause on error to prevent crashes
              setVideoReviewPausedStates(prev => ({
                ...prev,
                [videoId]: true
              }));
              if (currentlyPlayingVideo === videoId) {
                setCurrentlyPlayingVideo(null);
              }
            }}
            onEnd={() => {
              // Reset to beginning when video ends (for repeat)
              if (videoReviewRefs.current[videoId]?.current) {
                videoReviewRefs.current[videoId].current.seek(0);
              }
            }}
            onLoad={() => {
              // Ensure video starts paused (no autoplay)
              setVideoReviewPausedStates(prev => ({
                ...prev,
                [videoId]: true
              }));
              
              // Mark as visible on load if in viewport
              if (videoReviewContainerRefs.current[videoId]?.current) {
                videoReviewContainerRefs.current[videoId].current.measureInWindow((x, windowY, width, windowHeight) => {
                  const screenHeight = Dimensions.get('window').height;
                  const margin = 50;
                  const isVisible = windowY + windowHeight > -margin && windowY < screenHeight + margin;
                  setVideoReviewVisibleStates(prev => ({
                    ...prev,
                    [videoId]: isVisible
                  }));
                });
              }
            }}
          />
          
          {/* Video Overlay with User Info */}
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              padding: 12,
              borderBottomLeftRadius: 15,
              borderBottomRightRadius: 15,
              zIndex: 1,
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 14,
                color: COLORS.WHITE,
                fontWeight: '600',
                marginBottom: 4,
              }}>
              {item?.userDetails?.name || 'User'}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 12,
                color: COLORS.WHITE,
                opacity: 0.9,
              }}>
              {item?.userDetails?.city || ''}{item?.userDetails?.city && item?.userDetails?.country ? ', ' : ''}{item?.userDetails?.country || ''}
            </Text>
          </View>

          {/* Play/Pause Button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              handlePress();
              if (shouldPlay) {
                // Pause this video
                setVideoReviewPausedStates(prev => ({
                  ...prev,
                  [videoId]: true
                }));
                setCurrentlyPlayingVideo(null);
              } else {
                // Pause currently playing video
                if (currentlyPlayingVideo && currentlyPlayingVideo !== videoId) {
                  setVideoReviewPausedStates(prev => ({
                    ...prev,
                    [currentlyPlayingVideo]: true
                  }));
                }
                // Play this video
                setVideoReviewPausedStates(prev => ({
                  ...prev,
                  [videoId]: false
                }));
                setCurrentlyPlayingVideo(videoId);
              }
            }}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: [{ translateX: -20 }, { translateY: -20 }],
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 2,
              elevation: 5, // Android shadow
            }}>
        <Image
              source={shouldPlay ? IMAGES.PAUSE_WHITE_ICON : IMAGES.PLAY_WHITE_ICON}
              style={{
                width: 20,
                height: 20,
                tintColor: '#FFFFFF',
              }}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  }, [displayFeedbackList, videoReviewPausedStates, videoReviewVisibleStates, currentlyPlayingVideo, isFocused]);

  // Memoize key extractors
  const keyExtractorPopular = useCallback((item, index) => 
    item?.isViewAll ? `view-all-${index}` : item?._id || `consultant-${index}`,
    []
  );

  const keyExtractorExplore = useCallback((item, index) => 
    item?._id || `explore-${index}`,
    []
  );

  const keyExtractorFeedback = useCallback((item, index) => 
    item?._id || `feedback-${index}`,
    []
  );

  // Demo video reviews to show when feedback list is empty
  const demoReviews = useMemo(() => [
    {
      _id: 'demo-1',
      videoUrl: 'https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/Vedic_Meet/explore/ea7f2735-ead0-4cb7-8ceb-4ff7f0e19784.mp4',
      userDetails: {
        name: 'Priya Sharma',
        city: 'Mumbai',
        country: 'India',
        profileImage: null
      }
    },
    {
      _id: 'demo-2',
      videoUrl: 'https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/Vedic_Meet/explore/ea7f2735-ead0-4cb7-8ceb-4ff7f0e19784.mp4',
      userDetails: {
        name: 'Rahul Kumar',
        city: 'Delhi',
        country: 'India',
        profileImage: null
      }
    },
    {
      _id: 'demo-3',
      videoUrl: 'https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/Vedic_Meet/explore/ea7f2735-ead0-4cb7-8ceb-4ff7f0e19784.mp4',
      userDetails: {
        name: 'Anjali Patel',
        city: 'Ahmedabad',
        country: 'India',
        profileImage: null
      }
    },
    {
      _id: 'demo-4',
      videoUrl: 'https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/Vedic_Meet/explore/ea7f2735-ead0-4cb7-8ceb-4ff7f0e19784.mp4',
      userDetails: {
        name: 'Vikram Singh',
        city: 'Bangalore',
        country: 'India',
        profileImage: null
      }
    },
    {
      _id: 'demo-5',
      videoUrl: 'https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/Vedic_Meet/explore/ea7f2735-ead0-4cb7-8ceb-4ff7f0e19784.mp4',
      userDetails: {
        name: 'Sneha Reddy',
        city: 'Hyderabad',
        country: 'India',
        profileImage: null
      }
    }
  ], []);

  // Use demo reviews if feedback list is empty
  const displayFeedbackList = useMemo(() => {
    return feedbackList && feedbackList.length > 0 ? feedbackList : demoReviews;
  }, [feedbackList, demoReviews]);

  return (
    <ParentWrapper load={load} label='VedicMeet' notificationCount={notificationCount} navigation={navigation} >
      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 50 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={handleRefresh} />
        }
        onScroll={() => {
          // Re-measure video position on scroll for accurate visibility detection
          if (introVideoContainerRef.current) {
            introVideoContainerRef.current.measureInWindow((x, windowY, width, windowHeight) => {
              const screenHeight = Dimensions.get('window').height;
              const videoTop = windowY;
              const videoBottom = windowY + (windowHeight || introVideoLayout.current.height);
              
              // Video is visible if it's within the viewport (with some margin for better UX)
              const margin = 100;
              const isVisible = videoBottom > -margin && videoTop < screenHeight + margin;
              
              if (isVisible !== isIntroVideoVisible) {
                setIsIntroVideoVisible(isVisible);
              }
            });
          }

          // Check visibility of video reviews and pause ones that are not visible
          const screenHeight = Dimensions.get('window').height;
          const margin = 50;
          
          Object.keys(videoReviewContainerRefs.current).forEach((videoId) => {
            const containerRef = videoReviewContainerRefs.current[videoId];
            if (containerRef?.current) {
              try {
                containerRef.current.measureInWindow((x, windowY, width, windowHeight) => {
                  const isVisible = windowY + windowHeight > -margin && windowY < screenHeight + margin;
                  
                  setVideoReviewVisibleStates(prev => {
                    const wasVisible = prev[videoId];
                    if (wasVisible && !isVisible) {
                      // Video scrolled out of view - pause it
                      setVideoReviewPausedStates(prevPaused => ({
                        ...prevPaused,
                        [videoId]: true
                      }));
                      if (currentlyPlayingVideo === videoId) {
                        setCurrentlyPlayingVideo(null);
                      }
                    }
                    return { ...prev, [videoId]: isVisible };
                  });
                });
              } catch (error) {
                // Ignore measurement errors
              }
            }
          });
        }}
        scrollEventThrottle={100}
      >
        <View style={{ borderBottomColor: '#FBFBFB', borderBottomWidth: 10 }} />
        <View style={styles.mainContainer}>
          {bannerList && bannerList.length > 0 && (
            <View>
              <FlatList
                ref={bannerFlatListRef}
                data={bannerList}
                renderItem={renderBannerItem}
                keyExtractor={(item, index) => (item?._id || item?.id)?.toString() || `banner-${index}`}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                scrollEventThrottle={16}
                onScrollBeginDrag={handleBannerScrollBegin}
                onMomentumScrollEnd={(event) => {
                  const index = Math.round(event.nativeEvent.contentOffset.x / responsiveWidth(89));
                  setBannerCurrentIndex(index);
                  handleBannerScrollEnd();
                }}
                onScrollToIndexFailed={(info) => {
                  // Fallback: scroll to the closest available index
                  const wait = new Promise(resolve => setTimeout(resolve, 500));
                  wait.then(() => {
                    bannerFlatListRef.current?.scrollToIndex({
                      index: Math.min(info.index, bannerList.length - 1),
                      animated: true,
                    });
                  });
                }}
                getItemLayout={(data, index) => ({
                  length: responsiveWidth(89),
                  offset: responsiveWidth(89) * index,
                  index,
                })}
              />
              {renderBannerPagination}
              </View>
          ) }
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 20,
              color: COLORS.BLACK,
              paddingTop: 30,
            }}>
            Your Self-Care Tools
          </Text>

          <View style={styles.subheadOuterView}>
            {SubHead.map((item, index) => {
              return (
                <TouchableOpacity
                  key={item?.id}
                  onPress={() => {
                    handlePress();
                    item.onPress();
                  }}
                  style={[
                    styles.subHeadButton,
                    // Reduce space specifically between 3rd and 4th items
                    index === 2 && { marginRight: -5 },
                    index === 3 && { marginLeft: -5 }
                  ]}>
                  <Image
                    source={item?.image}
                    style={{ height: responsiveHeight(12), width: responsiveWidth(16) }}
                  // resizeMode='contain'
                  />
                  <Text allowFontScaling={false} style={styles.subHeadText}>{item?.title}</Text>
                </TouchableOpacity>
              );
            })}
          </View>



          {openCons && <ConsultantViewJSX
            id={openCons}
            closeCons={() => { setOpenCons(null) }}
          />}

          {popularConsultantList?.length > 0 && (
            <>
              <View
                style={{
                  marginTop: 12,
                  marginHorizontal: -25,
                }}>
                <View
                  style={{
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}>
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 18,
                      color: '#4A4A4A',
                      paddingBottom: 10,
                      paddingTop: 11,
                      paddingLeft: 23,
                    }}>
                    Find a trusted expert to help you with
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      handlePress();
                      navigate('app', { screen: _appScreens.PopularConsultant, params: { CONSULT_SCREEN: true, CONSULT_EXPERTISE: problems[currentIndex] } })
                    }}
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 20,
                      color: '#4A4A4A',
                      paddingBottom: 11,
                      paddingLeft: 23,
                      flexDirection: 'row',
                      gap: 4
                    }}>
                    <Text style={{ fontSize: 20, color: COLORS.BLACK, fontWeight: '500' }}>
                      Your
                    </Text>
                    <Animated.Text
                      style={{
                        fontSize: 20,
                        color: '#c92f38',
                        fontWeight: '500',
                        opacity: fadeAnim,
                        transform: [{ translateY }]
                      }}>
                      {problems[currentIndex]}
                    </Animated.Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: 12,
                  marginHorizontal: -25,
                  backgroundColor: '#fff',
                  paddingBottom: 20,
                  // justifyContent:'flex-start'
                }}>
                <FlatList
                  data={popularConsultantListWithViewAll}
                  renderItem={renderPopularConsultant}
                  keyExtractor={keyExtractorPopular}
                  horizontal={true}
                  showsHorizontalScrollIndicator={false}
                  removeClippedSubviews={true}
                  maxToRenderPerBatch={5}
                  windowSize={5}
                  initialNumToRender={3}
                  getItemLayout={(data, index) => ({
                    length: 145 + 12, // width + margin
                    offset: (145 + 12) * index,
                    index,
                  })}
                />
              </View>
            </>
          )}

          {userSeedInfo?.alreadyTakenConsultancies?.length > 0 && (
            <View
              style={{
                width: screenWidth,
                backgroundColor: '#c92f38',
                padding: 16,
                marginBottom: 12,
                marginLeft: -20,
                marginRight: -20,
              }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 20,
                    color: COLORS.WHITE,
                    fontWeight: '500',
                  }}>
                  Recently Connected with
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    navigate('app', { screen: _appScreens.orderHistory })
                  }}>
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      fontWeight: '400',
                      fontSize: 14,
                      color: COLORS.WHITE,
                      textAlign: 'right',
                    }}>
                    View All
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Most Recent Consultant Card */}
              {recentConsultant && (
                <ConsultantCard
                  index={0}
                  item={recentConsultant}
                  navigation={navigation}
                  alreadyTakenConsultancies={userSeedInfo?.alreadyTakenConsultancies}
                  setData={() => { }}
                  fromHomeScreen={true}
                  selectScreen={false}
                  selectScreen2={false}
                  goBack={() => { }}
                  coupon={null}
                  setCoupon={() => { }}
                  priceData={null}
                  setPriceData={() => { }}
                  mediaData={null}
                  userMembership={null}
                />
              )}

            </View>
          )}

          {userSeedInfo?.canceledORMissedConsultancies?.length > 0 && (
            <View
              style={{
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 6,
                marginBottom: 12,
              }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 20,
                    color: COLORS.BLACK,
                    fontWeight: '500',
                    paddingBottom: 10,
                  }}>
                  Canceled Call
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    navigate('app', { screen: _appScreens.orderHistory })
                  }}>
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      fontWeight: '400',
                      fontSize: 14,
                      color: COLORS.GRAY,
                      textAlign: 'right',
                      paddingBottom: 10,
                    }}>
                    View All
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Most Recent Consultant Card */}
              {canceledORMissedConsultant && (
                <ConsultantCard
                  index={0}
                  item={canceledORMissedConsultant}
                  navigation={navigation}
                  canceledORMissedConsultancies={userSeedInfo?.canceledORMissedConsultancies}
                  setData={() => { }}
                  fromHomeScreen={true}
                  selectScreen={false}
                  selectScreen2={false}
                  goBack={() => { }}
                  coupon={null}
                  setCoupon={() => { }}
                  priceData={null}
                  setPriceData={() => { }}
                  mediaData={null}
                  userMembership={null}
                />
              )}

            </View>
          )}
          {/* Intro Video Section */}
          <View
            ref={introVideoContainerRef}
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;
              // Get absolute position on screen
              if (introVideoContainerRef.current) {
                introVideoContainerRef.current.measureInWindow((x, windowY, width, windowHeight) => {
                  introVideoLayout.current = { y: windowY, height: windowHeight || height };
                });
              }
            }}
            style={{
              marginTop: 12,
              marginBottom: 12,
              borderRadius: 16,
              overflow: 'hidden',
              backgroundColor: COLORS.BACKGROUND_COLOR,
              position: 'relative',
              zIndex: 0,
              height: responsiveHeight(25),
              width: '100%',
            }}>
            <Video
              ref={introVideoRef}
              source={{
                uri: introVideoUrl || 'https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/Vedic_Meet/explore/ea7f2735-ead0-4cb7-8ceb-4ff7f0e19784.mp4'
              }}
              style={{
                width: '100%',
                height: '100%',
              }}
              resizeMode="cover"
              repeat={true}
              paused={isIntroVideoPausedByUser || !isFocused}
              muted={false}
              onLoad={() => {
                setIsIntroVideoReady(true);
                setIsIntroVideoLoading(false);
                // Ensure video starts paused (no autoplay)
                setIsIntroVideoPausedByUser(true);
              }}
              onLoadStart={() => {
                setIsIntroVideoLoading(true);
              }}
              onBuffer={({ isBuffering }) => {
                if (!isBuffering && isIntroVideoReady) {
                  setIsIntroVideoLoading(false);
                } else if (isBuffering) {
                  setIsIntroVideoLoading(true);
                }
              }}
              onError={(error) => {
                setIsIntroVideoLoading(false);
                setIsIntroVideoReady(false);
              }}
              onProgress={({ currentTime }) => {
                if (currentTime > 0 && !isIntroVideoReady) {
                  setIsIntroVideoReady(true);
                  setIsIntroVideoLoading(false);
                }
              }}
              bufferConfig={{
                minBufferMs: 5000,
                maxBufferMs: 10000,
                bufferForPlaybackMs: 2500,
                bufferForPlaybackAfterRebufferMs: 5000,
              }}
              progressUpdateInterval={1000}
              playInBackground={false}
              playWhenInactive={false}
              ignoreSilentSwitch="ignore"
            />
            {isIntroVideoLoading && (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  justifyContent: 'center',
                  alignItems: 'center',
                  zIndex: 1,
                  backgroundColor: COLORS.BACKGROUND_COLOR,
                }}>
                <ActivityIndicator size="large" color="#c92f38" />
              </View>
            )}
            {/* Pause/Play Button Overlay */}
            {isIntroVideoReady && !isIntroVideoLoading && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  handlePress();
                  setIsIntroVideoPausedByUser(!isIntroVideoPausedByUser);
                }}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: [{ translateX: -25 }, { translateY: -25 }],
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  backgroundColor: 'rgba(0, 0, 0, 0.6)',
                  justifyContent: 'center',
                  alignItems: 'center',
                  zIndex: 2,
                }}>
                <Image
                  source={isIntroVideoPausedByUser || !isFocused ? IMAGES.PLAY_WHITE_ICON : IMAGES.PAUSE_WHITE_ICON}
                  style={{
                    width: 24,
                    height: 24,
                    tintColor: '#FFFFFF',
                  }}
                      resizeMode="contain"
                    />
              </TouchableOpacity>
            )}
          </View>

          {/* Customer Reviews Section */}
         

          {displayFeedbackList && displayFeedbackList.length > 0 && (
          <View
            style={{
              marginTop: 12,
                marginBottom: 12,
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 20,
                color: COLORS.BLACK,
                  fontWeight: '500',
                  marginBottom: 12,
                  paddingHorizontal: 0,
              }}>
                Customer Reviews
            </Text>
              <FlatList
                ref={customerReviewFlatListRef}
                data={displayFeedbackList}
                renderItem={renderFeedbackItem}
                keyExtractor={keyExtractorFeedback}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  paddingVertical: 8,
                }}
                removeClippedSubviews={true}
                maxToRenderPerBatch={5}
                windowSize={5}
                initialNumToRender={3}
                scrollEventThrottle={16}
                onMomentumScrollEnd={(event) => {
                  const cardWidth = responsiveWidth(85);
                  const avgMargin = 16;
                  const itemWidth = cardWidth + (avgMargin * 2);
                  const index = Math.round(event.nativeEvent.contentOffset.x / itemWidth);
                  setCustomerReviewCurrentIndex(index);
                }}
                getItemLayout={(data, index) => {
                  // Card width is responsiveWidth(85) + average margins
                  const cardWidth = responsiveWidth(85);
                  const avgMargin = 16; // Average of left and right margins
                  const itemWidth = cardWidth + (avgMargin * 2);
                  return {
                    length: itemWidth,
                    offset: itemWidth * index,
                    index,
                  };
                }}
              />
              {renderCustomerReviewPagination}
            </View>
          )}
          

          <View
            style={{
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 20,
                marginVertical: 10,
                color: COLORS.BLACK,
                fontWeight: '500'
              }}>
              Trending Just Like You
            </Text>
          </View>
          {explore?.length > 0 && (
            <>

              <View style={{ marginTop: 12, paddingTop: 12 }}>
                <FlatList
                  data={explore}
                  renderItem={renderExploreItem}
                  keyExtractor={keyExtractorExplore}
                  horizontal={true}
                  showsHorizontalScrollIndicator={false}
                  pagingEnabled
                  removeClippedSubviews={true}
                  maxToRenderPerBatch={3}
                  windowSize={3}
                  initialNumToRender={2}
                  onMomentumScrollEnd={event => {
                    const index = Math.round(event.nativeEvent.contentOffset.x / responsiveWidth(85));
                    setExploreCurrentIndex(index);
                  }}
                />
                {renderExplorePaginationDots()}
              </View>
            </>
          )}

         


          <View style={{}}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
              <View
                style={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  marginTop: 27,
                  marginBottom: 15,
                }}>
                <Image
                  source={IMAGES.FOOTER_IMAGE_1}
                  style={{ height: 78, width: 78 }}
                  resizeMode="cover"
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 11,
                    color: '#4A4A4A',
                    marginTop: 11,
                  }}>
                  India's most trusted {'\n'}
                  problem solving app
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  marginTop: 27,
                  marginBottom: 15,
                }}>
                <Image
                  source={IMAGES.FOOTER_IMAGE_2}
                  style={{ height: 78, width: 78 }}
                  resizeMode="cover"
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 11,
                    color: '#4A4A4A',
                    marginTop: 11,
                    textAlign: 'center',
                  }}>
                  10,00,000 +{'\n'} Problems solved
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  marginTop: 27,
                  marginBottom: 15,
                }}>
                <Image
                  source={IMAGES.FOOTER_IMAGE_3}
                  style={{ height: 78, width: 78 }}
                  resizeMode="cover"
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 11,
                    color: '#4A4A4A',
                    marginTop: 11,
                    textAlign: 'center',
                  }}>
                  Vedic remedies for {'\n'}
                  your problem
                </Text>
              </View>
            </View>
          </View>
          <View style={{ marginTop: 10, marginBottom: 50 }}>
            <Image source={IMAGES.HOME_FEEDBACK}
              style={{ height: responsiveHeight(40), width: "100%" }}
              resizeMode="cover"
            />
            <Text style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 22,
              color: '#4A4A4A',
              marginTop: 30,
              textAlign: 'center',
              fontWeight: '500'

            }}>
              Your experience matters!
            </Text>
            <Text style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: '#4A4A4A',
              textAlign: 'center'
            }}>
              Let us know how we made your journey special.
            </Text>
            <TouchableOpacity
              onPress={() => {
                navigation.navigate(_appScreens.feedback);
              }}
              style={{ alignItems: 'center', justifyContent: 'center', backgroundColor: '#c92f38', borderRadius: 28, padding: 10, marginTop: 24 }}>
              <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 20, color: COLORS.WHITE, textAlign: 'center', fontWeight: '500' }}>
                Feedback for us
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <CongratulationsModal
        visible={modalcall}
        onClose={() => {
          setmodalcall(false);
        }}
      />

    </ParentWrapper>

  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    marginHorizontal: 20,
    paddingVertical: 20,
  },
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa'
  },
  contentContainer: {
    padding: 12,
    gap: 12
  },
  subheadOuterView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  subHeadText: {
    fontFamily: FONTS.FONT_REGULAR,
    color: '#4A4A4A',
    marginLeft: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1
  },
  cardHeader: {
    marginBottom: 8
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#344767',
    marginBottom: 2
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#67748e'
  },
  cardBody: {
    gap: 4
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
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
        elevation: 4,
      },
    }),
  },
  infoLabel: {
    fontSize: 12,
    color: '#67748e'
  },
  infoValue: {
    fontSize: 12,
    color: '#344767',
    fontWeight: '500'
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  tag: {
    backgroundColor: '#f8f9fa',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4
  },
  tagText: {
    fontSize: 12,
    color: '#344767'
  },
  balance: {
    fontSize: 16,
    fontWeight: '600',
    color: '#344767'
  },
  explorePaginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  exploreDot: {
    marginHorizontal: 2,
  },
  // Styles for memoized FlatList render functions
  viewAllCard: {
    position: 'relative',
    marginRight: 20,
    borderRadius: 16,
    borderWidth: 0.5,
    borderColor: '#000',
    backgroundColor: '#fff',
    marginBottom: 16,
    height: 160,
    width: 145,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
        shadowColor: '#000',
      },
    }),
  },
  viewAllIcon: {
    width: 60,
    height: 60,
    marginBottom: 8,
  },
  viewAllText: {
    fontFamily: FONTS.FONT_REGULAR,
    fontWeight: '600',
    fontSize: 14,
    color: COLORS.BLACK,
    textAlign: 'center',
  },
  viewAllSubtext: {
    fontFamily: FONTS.FONT_REGULAR,
    fontWeight: '400',
    fontSize: 12,
    color: COLORS.GRAY,
    textAlign: 'center',
    marginTop: 4,
  },
  consultantCard: {
    position: 'relative',
    marginRight: 0,
    borderRadius: 16,
    backgroundColor: '#fff',
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
        shadowColor: '#000',
      },
    }),
  },
  consultantCardImage: {
    height: 160,
    width: 145,
  },
  consultantCardFooter: {
    flexDirection: 'column',
    justifyContent: 'center',
    backgroundColor: COLORS.WHITE,
    height: 50,
    width: 145,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    position: 'absolute',
    bottom: 0.2,
  },
  consultantCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  consultantName: {
    fontFamily: FONTS.FONT_REGULAR,
    fontWeight: '500',
    fontSize: 12,
    color: COLORS.BLACK,
    textAlign: 'center',
    maxWidth: '80%',
  },
  liveIndicator: {
    height: 6,
    width: 6,
    borderRadius: 3,
    backgroundColor: '#27C93F',
    borderWidth: 0.5,
    borderColor: '#FFF',
  },
  consultantPriceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  exploreCard: {
    alignSelf: 'center',
    width: responsiveWidth(85),
    marginHorizontal: responsiveWidth(2),
    backgroundColor: COLORS.WHITE,
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
  exploreVideoContainer: {
    height: responsiveHeight(25),
    width: responsiveWidth(75),
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#4A4A4A80',
  },
  exploreVideoImageStyle: {
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  playIcon: {
    height: 30,
    width: 30,
  },
  exploreImage: {
    alignSelf: 'center',
    height: responsiveHeight(30),
    width: responsiveWidth(80),
    borderRadius: 16,
  },
  exploreTitleContainer: {
    flexDirection: 'row',
    marginTop: 6,
    marginLeft: 11,
    marginRight: 19,
    justifyContent: 'center',
    marginBottom: 6,
  },
  exploreTitle: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
    color: '#4F4F4F',
  },
  feedbackCard: {
    height: 160,
    width: responsiveWidth(85),
    borderWidth: 1,
    borderColor: '#D3D3D3',
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
  },
  feedbackContent: {
    marginLeft: 15,
    marginRight: 7,
    flexDirection: 'column',
    marginTop: 13,
    flex: 1,
  },
  feedbackTextContainer: {
    height: responsiveHeight(16),
    width: responsiveWidth(50),
  },
  feedbackText: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 13,
    color: '#333333',
    textAlign: 'left',
  },
  feedbackFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
  },
  feedbackUserName: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 13,
    color: '#484848',
  },
  feedbackUserLocation: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 13,
    color: '#484848',
    marginRight: 2,
    maxWidth: '50%',
  },
  feedbackUserImage: {
    height: 160,
    width: responsiveWidth(30),
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    backgroundColor: '#b1b1b1',
  },
});