import {
  StyleSheet,
  Text,
  View,
  Image,
  FlatList,
  TouchableOpacity,
  ScrollView,
  ImageBackground,
  TextInput,
  ActivityIndicator,
  TouchableWithoutFeedback,
  Platform,
  Animated,
} from 'react-native';
import React, { useEffect, memo, useRef, useState, useCallback, useMemo } from 'react';
import CustomHeader from '../../components/customHeader';
import FONTS from '../../constants/Fonts.ts';
import COLORS from '../../constants/Colors';
import { CallSVG, ChatSVG, VideoCallSVG } from '../../assets/icons/components';
import IMAGES from '../../constants/Images.js';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import ConsultantCard from '../PopularConsultant/smallComponent.js';
import DropdownComponent from '../../components/DropdownComponent/index.js';
import DropdownConsult from '../../components/DropdownComponent/DropdownConsult.tsx';
import SwitchToggle from 'react-native-switch-toggle';
import MainButton from '../../components/ButtonComponent/MainButton.js';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys.js';
import { getBannerList } from '../HomeScreen/HomeScreenAPI.js';
import {
  appliedCoupon,
  checkAvailability,
  getConsultantList,
} from '../PopularConsultant/PopularConsultantAPI.js';
import { useSelector } from 'react-redux';
import RBSheet from 'react-native-raw-bottom-sheet';
import { useIsFocused } from '@react-navigation/native';
import { getTopConsultantList } from './ConsultancyScreenApi.js';
import { StarRatingDisplay } from 'react-native-star-rating-widget';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import CallAttendPopup from '../../components/PopupCall/CallAttendPopup.js';
import {
  checkCameraPermission,
  checkMicrophonePermission,
} from '../../components/checkPermission';
import { useAnalytics } from '../../hooks/useAnalytics.js';
import { cleanSingle } from 'react-native-image-crop-picker';
import { handlePress } from '../HomeScreen/index.js';
import LinearGradient from 'react-native-linear-gradient';
import { APP_SOCKET_URI } from '../../utils/constant.js';
import { showLog } from '../../utils/functions/commons.js';
import useSocketInit from '../../hooks/useSocketInit.js';
import { _appScreens } from '../_names.js';
import { openDrawer } from '../_index.js';
import controller from '../../utils/controller/_index';
import ConsultantCardSkeleton from '../../components/SkeletonLoader/ConsultantCardSkeleton';
import HeaderSkeleton from '../../components/SkeletonLoader/HeaderSkeleton';
import { HeaderCMP } from '../../components/commonHeader.js';

const DATA = [
  {
    id: 1,
    title: 'First Item',
  },
  {
    id: 2,
    title: 'Second Item',
  },
  {
    id: 3,
    title: 'Third Item',
  },
  {
    id: 4,
    title: 'Fourth Item',
  },
  {
    id: 5,
    title: 'Fifth Item',
  },
  {
    id: 6,
    title: 'Fifth Item',
  },
  {
    id: 7,
    title: 'Fifth Item',
  },
  {
    id: 8,
    title: 'Fifth Item',
  },
  {
    id: 9,
    title: 'Fifth Item',
  },
  {
    id: 10,
    title: 'Fifth Item',
  },
];

const DATA1 = [
  {
    id: 1,
    title: 'First Item',
  },
  {
    id: 2,
    title: 'Second Item',
  },
  {
    id: 3,
    title: 'Third Item',
  },
  {
    id: 4,
    title: 'Fourth Item',
  },
];

const ConsultancyScreen = ({ navigation, route }) => {
  const { logEvent } = useAnalytics(NAVIGATION_KEYS.CONSULTANCY_MAIN_SCREEN);
  const { socket, isConnected } = useSocketInit(`${APP_SOCKET_URI}/app`);

  const [fromScreen, setFromScreen] = useState(true);
  const [bannerList, setBannerList] = useState([]);
  const [category, setCategory] = useState('');
  // const [language,setLanguage]=useState('');
  const [on, setOn] = useState(false);
  const [visible, setVisible] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('');
  // const [off,setOff]=useState(()=>{false});
  const [data, setData] = useState([]);
  const [count, setCount] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [status, setStatus] = useState(false);
  const [userMembership, setuserMemberhip] = useState();
  const isFocused = useIsFocused();
  const [consultantAvailable, setConsultantAvailable] = useState(true);
  // Removed duplicate getbanner call - it's called in the main useEffect below

  // Fetch recent consultant data - find first online consultant
  useEffect(() => {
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
    
    findOnlineRecentConsultant();
  }, [userSeedInfo?.alreadyTakenConsultancies]);
  useEffect(() => {
    if (isFocused && socket) {
      setTimeout(() => {
        socket.on('userWaitlist', event => {
          let typeOfConsult =
            event?.result?.userWaitingList?.formdata?.callDetail?.typeOfConsult;
          let isConsultantProvideOfflineSession =
            event?.result?.userWaitingList?.formdata?.callDetail
              ?.isConsultantProvideOfflineSession;
          let isEmergency =
            event?.result?.userWaitingList?.formdata?.callDetail?.isEmergency;
          if (
            (typeOfConsult === 'chat' &&
              (event?.result?.consltantStatus?.isChatLive ||
                isConsultantProvideOfflineSession)) ||
            (typeOfConsult === 'audio' &&
              (event?.result?.consltantStatus?.isCallLive ||
                isConsultantProvideOfflineSession)) ||
            (typeOfConsult === 'video' &&
              (event?.result?.consltantStatus?.isVideoLive ||
                isConsultantProvideOfflineSession))
          ) {
            setConsultantAvailable(true);
          } else {
            setConsultantAvailable(false);
          }
          setWaitlistData(event?.result);
          // showLog('userWaitlist', JSON.stringify(event?.result));
          setCount(it => it + 1);
        });
        socket.on('userCancelWaitlist', event => {
          // showLog('waitList', event);
          setWaitlistData('');
        });
        socket.on('internalServer_error', event => {
          showLog('internalServer_error', event);
        });
        socket.on('invalidData', event => {
          showLog('invalidData', event);
        });
      }, 1000);
      setTimeout(() => {
        socket.emit('userWaitlist');
      }, 2000);
      const intervalId = setInterval(() => {
        // showLog('Hit hua....');
        socket.emit('userWaitlist');
      }, 15000);
      return () => {
        clearInterval(intervalId);
        socket.off('userWaitlist');
        socket.off('userCancelWaitlist');
        socket.off('internalServer_error');
        socket.off('invalidData');
        // showLog('Unmount Screen here');
      };
    }
  }, [isFocused, socket]);
  const selectScreen = route?.params?.selectScreen;
  const [isSigningOut, setIsSigningOut] = useState(false);
  const goBack = route?.params?.onGoBack;
  const userSeedInfo = useSelector(item => item?.user);

  const getbanner = useCallback(() => {
    return getBannerList()
      .then(item => {
        // showLog('12345678987665432', item);
        setData(item?.result?.list);
        setuserMemberhip(item?.result?.userMembership);
      })
      .catch(err => {
        showLog(err);
      });
  }, []);

  const RenderWaitlist = memo(() => {
    const [secondsRemaining, setSecondsRemaining] = useState(0);
    const [intervalId, setIntervalId] = useState(null);
    useEffect(() => {
      const setData = () => {
        let typeOfConsult =
          waitlistData?.userWaitingList?.formdata?.callDetail?.typeOfConsult;
        let isConsultantProvideOfflineSession =
          waitlistData?.userWaitingList?.formdata?.callDetail
            ?.isConsultantProvideOfflineSession;
        let isEmergency =
          waitlistData?.userWaitingList?.formdata?.callDetail?.isEmergency;
        //  showLog("Qwedrfdsdfgs",typeOfConsult,isConsultantProvideOfflineSession,JSON.stringify(waitlistData));
        if (waitlistData?.userWaitingList?.formdata?.waitingTime === 0) {
          if (
            (typeOfConsult === 'chat' &&
              (waitlistData?.consltantStatus?.isChatLive ||
                isConsultantProvideOfflineSession)) ||
            (typeOfConsult === 'audio' &&
              (waitlistData?.consltantStatus?.isCallLive ||
                isConsultantProvideOfflineSession)) ||
            (typeOfConsult === 'video' &&
              (waitlistData?.consltantStatus?.isVideoLive ||
                isConsultantProvideOfflineSession))
          ) {
            setSecondsRemaining(0);
            setOpenModal(true);
            setCurrentData(waitlistData?.userWaitingList);
            setWaitlistData('');
            return;
          } else if (isEmergency) {
            setSecondsRemaining(0);
            setOpenModal(true);
            setCurrentData(waitlistData?.userWaitingList);
            setWaitlistData('');
          }
        }
        const initialDate = dayjs(
          waitlistData?.userWaitingList?.formdata?.callDetail?.createdAt,
        );

        // Add 316667 seconds
        const updatedDate = initialDate?.add(
          waitlistData?.userWaitingList?.formdata?.waitingTime,
          'seconds',
        );

        // Another date to subtract
        const anotherDate = dayjs(waitlistData?.currentDate);

        // Subtract the other date from the updated date
        const difference = updatedDate.diff(anotherDate, 'seconds');
        setSecondsRemaining(
          waitlistData?.userWaitingList?.formdata?.waitingTime,
        );
      };
      setData();
    }, [count]);

    return null;
  });

  const consultMeRef = useRef();
  const [searchKey, setSearchKey] = useState('');
  const [consultantList, setConsultantList] = useState([]);
  const [consultantdetails, setConsultantdetails] = useState([]);
  const [hover, setHover] = useState('1');
  const [coupon, setCoupon] = useState('');
  const [priceData, setPriceData] = useState('');
  const [filterApply, setFilterApply] = useState(false);
  let [gender, setGender] = useState([]);
  let [language, setLanguage] = useState([]);
  let [skills, setSkills] = useState([]);
  let [expertise, setExpertise] = useState([]);
  let [popular, setPopular] = useState();
  let [experience, setExperience] = useState();
  let [price, setPrice] = useState();
  let [orders, setOrders] = useState();
  let [rating, setRating] = useState();
  const [openModal, setOpenModal] = useState(false);
  const [currentData, setCurrentData] = useState('');
  let [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loader, setLoader] = useState(true);
  const [waitlistData, setWaitlistData] = useState('');
  const [topConsultant, setTopConsultant] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(1);
  const [totalConsultants, setTotalConsultants] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [recentConsultant, setRecentConsultant] = useState(null);

  // Function to fetch recent consultant data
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
        }
      }
      return false; // Consultant is offline or not found
    } catch (error) {
      console.log('Error fetching recent consultant:', error);
      return false; // Error occurred, continue searching
    }
  }, []);

  // const scrollViewRef = useRef();
  useEffect(() => {
    // setFilterApply(false);
    if (selectedLanguage.length > 0 || category.length > 0) {
      setFilterApply(false);
    }
    page = 1;
    setLoader(true);
    setPage(page);
    setHasMore(true);
    
    // Call getList with proper parameters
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
    
    getTopConsultant();
    getbanner();

    // showLog("asddd",route?.params)
    // Removed functions from dependencies to prevent infinite loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hover, category, selectedLanguage, on, isRefreshing]);

  const handleRefresh = useCallback(() => {
    page = 1;
    setPage(page);
    setLoader(true);
    setFilterApply(false);
    setCategory('');
    setSelectedLanguage('');
    setHasMore(true);
    setIsRefreshing(it => it + 1);
  }, []);

  const textInputRef = useRef(null);
  const handleUnfocus = () => {
    if (textInputRef.current) {
      textInputRef.current.blur();
    }
  };

  // showLog("progrss+++++++",progress*100)
  const getList = useCallback((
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
    const data = {
      page: page?.toString(),
      limit: '10',
      search: searchKey ? searchKey : undefined,
      filter: {
        gender: gender?.length > 0 ? gender : undefined,
        skills: category ? [category] : skills?.length > 0 ? skills : undefined,
        language: selectedLanguage
          ? [selectedLanguage]
          : language?.length > 0
            ? language
            : undefined,
        expertise: expertise?.length > 0 ? expertise : undefined,
        isOnline: on,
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

      boostType: hover === '1' ? 'CHAT' : hover === '2' ? 'CALL' : 'VIDEO',
      // "search":search,
    };

    // if (loading || !hasMore) return;

    // setLoading(true);
    // setLoader(true);
    getConsultantList(data)
      .then(item => {
        if (item?.success) {
          // Check if this is the first page (page 1) or loading more
          if (page === 1) {
            setConsultantList(item?.result?.list);
          } else {
            // Append new data to existing list
            setConsultantList(prevList => [...prevList, ...item?.result?.list]);
          }

          // Store total count for pagination
          setTotalConsultants(item?.result?.total || 0);

          // Check if there are more pages
          const currentTotal = (page === 1 ? item?.result?.list?.length : consultantList?.length + item?.result?.list?.length);
          setHasMore(currentTotal < (item?.result?.total || 0));
        } else if (item?.code == 404 && !isSigningOut) {
          signOut({ navigation });
          setIsSigningOut(true);
          return;
        }
        // showToast(item?.message)
      })
      .catch(err => {
        showLog({ err });
        setHasMore(false); // Stop trying to load more on error
        isLoadingMoreRef.current = false; // Reset loading ref on error
      })
      .finally(() => {
        setLoader(false);
        setLoading(false); // Make sure loading is set to false after API call completes
        isLoadingMoreRef.current = false; // Reset loading ref when done
      });
  }, [page, searchKey, category, selectedLanguage, on, hover]);
  
  const getTopConsultant = useCallback(() => {
    let data = {
      page: '1',
      limit: '4',
    };

    getTopConsultantList(data)
      .then(it => {
        setTopConsultant(it?.result?.list);
      })
      .catch(err => {
        showLog(err);
      });
  }, []);
  
  // Memoize problemsList
  const problemsList = useMemo(() => [
    {
      id: 1,
      title: 'All',
      image: IMAGES.HOME_CONSULTANT_ICON,
      colors: ['#C92F38', "#F36971"],
    },
    {
      id: 2,
      title: 'Career',
      image: IMAGES.CAREER_IMAGE,
      colors: ['#1E78DE', '#78F4FF'],
    },
    {
      id: 3,
      title: 'Finance',
      image: IMAGES.FINANCE_IMAGE,
      colors: ['#55C482', '#1F5A6C'],
    },
    {
      id: 4,
      title: 'Health',
      image: IMAGES.HEALTH_IMAGE,
      colors: ['#43E099', '#3BB6B4'],
    },
    {
      id: 5,
      title: 'Relationship',
      image: IMAGES.RELATIONSHIP_IMAGE,
      colors: ['#F7529E', '#FE737A'],
    },
    {
      id: 6,
      title: 'Marriage',
      image: IMAGES.MARRIAGE_IMAGE,
      colors: ['#682872', '#C13365'],
    },
    {
      id: 7,
      title: 'Exam',
      image: IMAGES.EXAM_IMAGE,
      colors: ['#20C0D6', '#533986'],
    },
    {
      id: 8,
      title: 'Family',
      image: IMAGES.FAMILY_IMAGE,
      colors: ['#FBDA88', '#F38A82'],
    },
  ], []);
  
  useEffect(() => {
    if (page > 1) {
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
    // Removed functions from dependencies to prevent infinite loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  // Ref to track if we're already loading to prevent duplicate calls
  const isLoadingMoreRef = useRef(false);
  const lastScrollYRef = useRef(0);

  //for loadmore data in flatlist - with pre-fetching on scroll
  const loadMoreData = useCallback(() => {
    // Prevent duplicate calls
    if (isLoadingMoreRef.current || loading || !hasMore || consultantList?.length < 10) {
      return;
    }

    isLoadingMoreRef.current = true;
    setLoading(true);
    setPage(prev => prev + 1);
    // getList will be called automatically by the useEffect that watches 'page'
  }, [loading, hasMore, consultantList?.length]);

  // Pre-fetch handler for scroll events - loads data before user reaches end
  const handleScroll = useCallback((event) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const scrollY = contentOffset.y;
    const contentHeight = contentSize.height;
    const scrollViewHeight = layoutMeasurement.height;
    
    // Calculate how far user has scrolled (0 to 1)
    const scrollPercentage = scrollY / (contentHeight - scrollViewHeight);
    
    // Pre-fetch when user has scrolled 60% and is scrolling down
    const isScrollingDown = scrollY > lastScrollYRef.current;
    lastScrollYRef.current = scrollY;
    
    // Trigger pre-fetch at 60% scroll if scrolling down and not already loading
    if (scrollPercentage >= 0.6 && isScrollingDown && !isLoadingMoreRef.current && !loading && hasMore && consultantList?.length >= 10) {
      loadMoreData();
    }
  }, [loading, hasMore, consultantList?.length, loadMoreData]);

  // Reset loading ref when loading completes
  useEffect(() => {
    if (!loading) {
      isLoadingMoreRef.current = false;
    }
  }, [loading]);

  const filteritems = useCallback((data) => {
    // showLog('hsfsgshs', data);
    page = 1;
    setPage(1);
    setCategory('');
    setOn(false);

    setSelectedLanguage('');
    setFilterApply(true);
    setHasMore(true);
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
  }, [getList]);

  const RenderSkeletonLoader = memo(() => {
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 65 }}>
        <HeaderSkeleton />
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((item) => (
          <View key={item} style={{ marginHorizontal: 24 }}>
            <ConsultantCardSkeleton />
          </View>
        ))}
      </ScrollView>
    );
  });

  const RenderHeader = memo(() => {
    const problems = useMemo(() => [
      'Which career should I opt for?', 
      'I do a lot of over thinking....', 
      'what do i do to make more money?', 
      'My relationship is not going well'
    ], []);
    const [currentIndex, setCurrentIndex] = useState(0);
    const fadeAnim = useRef(new Animated.Value(1)).current;
    const translateY = useRef(new Animated.Value(0)).current;
    const animationRef = useRef(null);
    const intervalRef = useRef(null);

    const getNextIndex = useCallback((currentIdx) => {
      // Generate random index that's different from current
      let nextIdx;
      do {
        nextIdx = Math.floor(Math.random() * problems.length);
      } while (nextIdx === currentIdx);
      return nextIdx;
    }, [problems.length]);

    useEffect(() => {
      // Only run animation when screen is focused
      if (!isFocused) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        if (animationRef.current) {
          animationRef.current.stop();
        }
        return;
      }

      const cycleWords = () => {
        if (animationRef.current) {
          animationRef.current.stop();
        }

        animationRef.current = Animated.sequence([
          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 0,
              duration: 300, // Reduced from 500
              useNativeDriver: true,
            }),
            Animated.timing(translateY, {
              toValue: -40,
              duration: 300, // Reduced from 1000
              useNativeDriver: true,
            }),
          ]),
        ]);

        animationRef.current.start(() => {
          // Use getNextIndex to ensure we get a different word
          setCurrentIndex(prevIndex => getNextIndex(prevIndex));

          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 300, // Reduced from 500
              useNativeDriver: true,
            }),
            Animated.timing(translateY, {
              toValue: 0,
              duration: 300, // Reduced from 500
              useNativeDriver: true,
            }),
          ]).start();
        });
      };

      // Start interval after initial delay
      intervalRef.current = setInterval(cycleWords, 5000); // Increased from 3000 to reduce frequency

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        if (animationRef.current) {
          animationRef.current.stop();
        }
      };
    }, [isFocused, fadeAnim, translateY, getNextIndex]);

    return (
      <>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginHorizontal: 24,
            gap: 20,
          }}>
          <TouchableOpacity
            onPress={() => navigation.navigate(NAVIGATION_KEYS.GLOBAL_SEARCH_SCREEN)}
            style={[
              styles.searchView,
              {
                flex: 1,
                overflow: 'hidden',
              }
            ]}>
            <Image
              source={IMAGES.SEARCH_ICON}
              style={{ height: 16, width: 16, marginRight: 7 }}
              tintColor={COLORS.BLACK}
            />
            <Animated.Text
              style={{
                ...styles.searchText,
                opacity: fadeAnim,
                transform: [{ translateY }]
              }}
              numberOfLines={1}
              ellipsizeMode="tail">
              {problems[currentIndex]}
            </Animated.Text>
          </TouchableOpacity>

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
                  fromScreen: 'Consults',
                },
              )
            }
            style={{
              borderWidth: 0.5,
              borderColor: '#4A4A4A',
              backgroundColor: '#F6F6F6',
              borderRadius: 25,
              paddingVertical: 12,
              paddingHorizontal: 15,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Image
              resizeMode="contain"
              source={IMAGES.FILTER_ICON}
              style={{ height: 11, width: 14 }}
              tintColor={COLORS.BLACK}

            />
          </TouchableOpacity>
        </View>
        <View style={{ marginVertical: 8, marginLeft: 20, }}>
          <FlatList
            data={problemsList}
            keyExtractor={(item, index) => item?.id?.toString() || `problem-${index}`}
            renderItem={renderProblemItem}
            horizontal={true}
            showsHorizontalScrollIndicator={false}
            removeClippedSubviews={true}
            maxToRenderPerBatch={5}
            windowSize={5}
            initialNumToRender={4}
          />
        </View>
      </>
    );
  });

  // Memoized render functions for FlatList optimization
  const renderConsultantItem = useCallback(({ item, index }) => {
    // Skip the item if it's the recent consultant to avoid duplication
    if (recentConsultant && item?._id === recentConsultant?._id) {
      return null;
    }
    
    // Insert recent consultant as second item (index 1)
    if (index === 1 && recentConsultant) {
      return (
        <>
          {/* Recent Consultant Card */}
          <View style={{ marginHorizontal: 24, marginTop: 12 }}>
            <ConsultantCard
              {...{
                consultMeRef,
                navigation,
                item: recentConsultant,
                setData: setConsultantdetails,
                index: 'recent',
                selectScreen,
                goBack,
                coupon,
                setCoupon,
                priceData,
                setPriceData,
                userMembership,
                alreadyTakenConsultancies: userSeedInfo?.alreadyTakenConsultancies
              }}
            />
          </View>
          {/* Regular Consultant Card */}
          <View style={{ marginHorizontal: 24 }}>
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
                userMembership,
                alreadyTakenConsultancies: userSeedInfo?.alreadyTakenConsultancies
              }}
            />
          </View>
        </>
      );
    }
    
    return (
      <View style={{ marginHorizontal: 24 }}>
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
            userMembership,
            alreadyTakenConsultancies: userSeedInfo?.alreadyTakenConsultancies
          }}
        />
      </View>
    );
  }, [recentConsultant, consultMeRef, navigation, setConsultantdetails, selectScreen, goBack, coupon, setCoupon, priceData, setPriceData, userMembership, userSeedInfo?.alreadyTakenConsultancies]);

  const renderListFooter = useCallback(() => {
    // Show loader when loading more data (page > 1) and there's more to load
    // Check both loading state and page > 1 to show footer loader
    if (loading && page > 1) {
      return (
        <View style={{ paddingVertical: 20, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#c92f38" />
          <Text style={{ marginTop: 10, color: COLORS.GRAY, fontSize: 14, fontFamily: FONTS.FONT_REGULAR }}>
            Loading more consultants...
          </Text>
        </View>
      );
    }
    // Show message when no more data
    if (!hasMore && consultantList?.length > 0 && !loading) {
      return (
        <View style={{ paddingVertical: 20, alignItems: 'center' }}>
          <Text style={{ color: COLORS.GRAY, fontSize: 14, fontFamily: FONTS.FONT_REGULAR }}>
            No more consultants to load
          </Text>
        </View>
      );
    }
    return null;
  }, [loading, page, hasMore, consultantList?.length]);

  const renderProblemItem = useCallback(({ item, index }) => {
    return (
      <TouchableOpacity
        onPress={() => {
          navigation.navigate(
            _appScreens.PopularConsultant,
            { CONSULT_SCREEN: true, CONSULT_EXPERTISE: item?.title },
          );
        }}
        key={index}
      >
        <LinearGradient
          colors={item.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 20,
            padding: 6,
            alignItems: 'center',
            minWidth: 90,
            marginLeft: 10,
          }}>
          <Text style={{
            color: COLORS.WHITE,
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 16,
          }}>
            {item?.title}
          </Text>
        </LinearGradient>
      </TouchableOpacity>
    );
  }, [navigation]);



  return (
    <>
    <HeaderCMP
      title="Consultants"
    />
      {loader && page === 1 && (
        <RenderSkeletonLoader />
      )}

      {consultantList?.length === 0 && !loader && (
        <ScrollView>
          <RenderHeader />
          <Text
            style={{
              color: COLORS.GRAY_29,
              fontSize: 20,
              alignSelf: 'center',
              marginTop: 30,
              fontFamily: FONTS.FONT_BOLD,
              // marginBottom:400
            }}>
            No Results
          </Text>
        </ScrollView>
      )}

      {consultantList?.length > 0 && !loader && (
        <FlatList
          contentContainerStyle={{ paddingBottom: 65 }}
          data={consultantList}
          refreshing={loader && page === 1}
          onRefresh={handleRefresh}
          ListHeaderComponent={RenderHeader}
          keyExtractor={(item, index) => item?._id || `consultant-${index}`}
          renderItem={renderConsultantItem}
          ListFooterComponent={renderListFooter}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.5}
          onScroll={handleScroll}
          scrollEventThrottle={400}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={Platform.OS === 'android'}
          maxToRenderPerBatch={3}
          windowSize={5}
          initialNumToRender={5}
          updateCellsBatchingPeriod={100}
        />
      )}

      {waitlistData && <RenderWaitlist />}
      {!status && (
        <CallAttendPopup
          open={openModal}
          data={currentData}
          navigation={navigation}
          setOpenModal={setOpenModal}
          fromScreen={fromScreen}
        />
      )}

    </>
  );
};

export default ConsultancyScreen;

const styles = StyleSheet.create({
  imageShadow: {
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(62, 62, 62, 0.25)',
        shadowOffset: {
          width: 3,
          height: -1,
        },
        shadowOpacity: 1,
        shadowRadius: 5,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  boxShadow1: {
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.10)',
        shadowOffset: {
          width: -1,
          height: 1,
        },
        shadowOpacity: 1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  popularConsultantsStyle: {
    // borderWidth: 0.8,
    // borderColor: '#4A4A4A80',
    // borderRadius: 12,
    // ...Platform.select({
    //   ios: {
    //     shadowColor: 'rgba(0, 0, 0, 0.10)',
    //     shadowOffset: {
    //       width: 1,
    //       height: 1,
    //     },
    //     shadowOpacity: 1,
    //     shadowRadius: 5,
    //   },
    //   android: {
    //     elevation: 2,
    //   },
    // }),
  },
  onoffButtonShadow: {
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.39)',
        shadowOffset: {
          width: 0,
          height: 0,
        },
        shadowOpacity: 1,
        shadowRadius: 1,
        shadowOffset: {
          width: 0,
          height: 0,
        },
      },
      android: {
        elevation: 1,
      },
    }),
  },
  snackbarShadow: {
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.10)',
        shadowOffset: {
          width: 1,
          height: 1,
        },
        shadowOpacity: 1,
        shadowRadius: 1,
      },
      android: {
        elevation: 1,
      },
    }),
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
        shadowRadius: 5,
      },
      android: {
        elevation: 5,
      },
    }),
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
  footer: {
    marginTop: 20,
    marginBottom: 40,
  },
  searchView: {
    flexDirection: 'row',
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 15,
    marginVertical: 10,
    alignItems: 'center',
    borderColor: '#F6F6F6',
    backgroundColor: '#F6F6F6',
    borderRadius: 25,
  },
  searchText: {
    flex: 1,
    paddingVertical: 0,
    color: COLORS.BLACK,
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
    fontWeight: '500',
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
});
