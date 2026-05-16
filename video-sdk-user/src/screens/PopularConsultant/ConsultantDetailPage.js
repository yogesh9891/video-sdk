import {
  StyleSheet,
  Text,
  View,
  Image,
  ImageBackground,
  Platform,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Modal,
  TouchableWithoutFeedback,
  TextInput,
  Button,
  Pressable,
  Animated,
  Dimensions,
  Alert,
  ActivityIndicator,
} from 'react-native';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import CustomHeader from '../../components/customHeader';
import IMAGES from '../../constants/Images';
import COLORS from '../../constants/Colors';
import MainButton from '../../components/ButtonComponent/MainButton';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import FONTS from '../../constants/Fonts';
import { StarRatingDisplay } from 'react-native-star-rating-widget';
import RBSheet from 'react-native-raw-bottom-sheet';
import messaging from '@react-native-firebase/messaging';
import SortModal from './SortModal';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
import {
  appliedCoupon,
  checkAvailability,
  checkConsultantFixedSession,
  followConsultant,
  getConsultantDetails,
  getReviewsList,
  requestNotificationPermissionRequest,
  sendFeedbackIndividual,
} from './PopularConsultantAPI';
import { addMinutesToTime, inAppNotify, showToast, signOut } from '../../utils/commons';
import Share from 'react-native-share';
import dynamicLinks from '@react-native-firebase/dynamic-links';
import { useDispatch, useSelector } from 'react-redux';
import { getAvailableAmount } from '../../redux/features/paymentSlice';
import { updateUser } from '../../store/slices/user';
import { deductionFromAccount } from '../VastuScreen/VastuApi';
import FastImage from 'react-native-fast-image';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import {
  checkCameraPermission,
  checkMicrophonePermission,
} from '../../components/checkPermission';
import { useModal } from '../../hooks/useModal';
import { useIsFocused } from '@react-navigation/native';
import useUnifiedAnalytics from '../../hooks/useUnifiedAnalytics';
import { CallSVG, ChatSVG } from '../../assets/icons/components';
import ImagePreview from '../ExploreScreen/ImagePreview';
import { goBack, navigate } from '../_index';
import { ConsultantViewJSX } from '../../components/uniques/consultant-view';
import { FormSuccess, handlePress } from '../HomeScreen/home';
import { _appScreens } from '../_names';
import Video from 'react-native-video';
import { FinalPriceText, getFinalPrice } from '../../utils/functions/commons';
import useFacebookEvents from '../../hooks/useFacebookAnalytics';
import CommonHeader from '../../components/commonHeader';
const { width, height } = Dimensions.get('window');

const prefilledReview = [
  { id: 1, review: 'Excellent' },
  { id: 2, review: 'Good....' },
  { id: 3, review: 'Fair------' },
];

const FAQData = [
  {
    id: 1,
    question: "What special offer do I get as a new user?",
    answer: "As a new user, you can start your first consultation at just ₹1/min for chat or ₹5/min for call and ask unlimited questions*. For your second consultation, choose ₹5/min for chat or call, or ₹99 for unlimited questions*"
  },
  {
    id: 2,
    question: "I've tried other apps, but my problems keep coming back. Why should I consult you?",
    answer: "Because we're not here to give you just a temporary solution. When you consult with us, the focus is on real, lasting solutions—so you don't keep facing the same problem again. You'll get clear, practical guidance rooted in proven Vedic wisdom that actually helps you move forward."
  },
  {
    id: 3,
    question: "How secure is my chat or call data with the app?",
    answer: "Your chats and calls are completely private and secure. We don't read your messages or track your calls—so you can ask anything freely, without any hesitation."
  },
  {
    id: 4,
    question: "How trained and professional are your consultants?",
    answer: "All our consultants have completed certified courses from reputed, government-registered institutes in India. They haven't just learned from YouTube, the internet, or private tutors—they're genuinely qualified and experienced. We only approve experts who meet our strict standards."
  },
  // Add more FAQs as needed
];

const ConsultantDetailPage = ({ navigation, route }) => {
  const { logEvent, logScreenView } = useUnifiedAnalytics();
  const { logCustomEvent, } = useFacebookEvents();

  // Log screen view on mount

  const userSeedInfo = useSelector(item => item?.user);

  const reviewsRef = useRef();
  const sendGiftRef = useRef();
  const consultMeRef = useRef();
  const feedBackRef = useRef();
  const loadingMoreRef = useRef(false);
  const reviewsFlatListRef = useRef(null);
  const scrollOffsetRef = useRef(0);
  const contentHeightRef = useRef(0);
  const scrollViewHeightRef = useRef(0);
  const lastLoadMoreCallRef = useRef(0);
  const scrollCheckTimeoutRef = useRef(null);
  const [star, setStar] = useState(0);
  const [predefined, setPredefined] = useState('');
  const [review, setReview] = useState('');
  const isFocused = useIsFocused();
  const [selectedTime, setSelectedTime] = useState(null);

  const [modalcall, setmodalcall] = useState(false);
  const [giftmodal, setgiftmodal] = useState(false);
  const [giftName, setgiftName] = useState('');
  const [leaveAmessagemodalcall, setleaveAmessagemodalcall] = useState(false);
  const [sendGiftModal, setSendGiftModal] = useState(false);
  // const [openBS1, closeBS1, ModalContentBS1] = useRAWBottomSheet();
  const [_1, openBS1, closeBS1, ModalContentBS1] = useModal();
  const [_2, openBS2, closeBS2, ModalContentBS2] = useModal();

  const [
    _3,
    openFakeAstrologerModal,
    closeFakeAstrologerModal,
    ModalFakeAstrologerModal,
  ] = useModal();
  const [sortModal, setSortModal] = useState(false);
  const [messageModal, setmessageModal] = useState(false);
  const [viewConsultantFormRequest, setViewConsultantFormRequest] = useState(null);
  const [selected, setSelected] = useState([1]); // Default to "Most helpful" (id: 1)
  let [result, setresult] = useState([]);
  let [consultantDetails, setConsultantDetails] = useState([]);
  let [giftList, setGiftList] = useState([]);
  let [similarConsultant, setSimilarConsultant] = useState([]);
  const [giftDetails, setGiftDetails] = useState('');
  const [priceData, setPriceData] = useState('');

  const [bookedSession, setBookedSession] = useState([]);

  let [idStack, setIdStack] = useState([]);
  const [couponCode, setCouponCode] = useState('');
  const scrollViewRef = useRef();
  const availableCoin = useSelector(it => it?.user?.user?.wallet);
  const [averageRating, setAverageRating] = useState();
  const [totalRating, setTotalRating] = useState(0);
  const [averageRatingWithTotal, setAverageRatingWithTotal] = useState([
    0, 0, 0, 0, 0,
  ]);
  const [ratingList, setRatingList] = useState([]);
  const [ratingFullList, setRatingFullList] = useState([]);
  const [orderDetails, setOrderDetails] = useState('');
  const [ratingPage, setRatingPage] = useState(1);
  const [ratingHasMore, setRatingHasMore] = useState(true);
  const [ratingLoadingMore, setRatingLoadingMore] = useState(false);
  const [ratingTotal, setRatingTotal] = useState(0);
  const [consultantRequestFormId, setConsultantRequestFormId] = useState('');
  const [slotStart, setSlotStart] = useState('');
  const dispatch = useDispatch();
  const scrollToTop = () => {
    !loader && scrollViewRef.current.scrollTo({ y: 0, animated: true });
  };
  const userData = useSelector(it => it?.userData?.userData);


  const [isSigningOut, setIsSigningOut] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loader, setLoader] = useState(true);
  const [membershipStatus, setMembershipStatus] = useState(false);
  //  QuickRecharge
  const [showQuickRecharge, setShowQuickRecharge] = useState(false);

  const handleRecharge = () => {
    navigation.navigate(NAVIGATION_KEYS.MY_WALLET_SCREEN);
    // setShowQuickRecharge(true); // Show the QuickRecharge component on button press
  };
  useEffect(() => {
    if (consultantDetails) {

      logScreenView('Consultant_DetailPage', {
        consultant_id: route?.params?.id,
        consultant_name: consultantDetails?.name,
      });
    }
  }, [consultantDetails]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (scrollCheckTimeoutRef.current) {
        clearTimeout(scrollCheckTimeoutRef.current);
      }
    };
  }, []);

  const handleVideoPlay = () => {
    if (videoRef.current) {
      try {
        videoRef.current.seek(0);
        setIsVideoPlaying(true);
      } catch (error) {
        console.log('Error playing video:', error);
      }
    }
  };

  const handleVideoPause = () => {
    if (videoRef.current) {
      try {
        setIsVideoPlaying(false);
      } catch (error) {
        console.log('Error pausing video:', error);
      }
    }
  };

  const handleModalClose = () => {
    if (isVideo && isVideoPlaying) {
      handleVideoPause();
    }
    setModal(false);
    setImageUrl('');
    setVideoUrl('');
    setIsVideo(false);
    setIsVideoPlaying(false);
    setIsVideoLoading(false);
    setVideoError(false);
  };

  // Gallery modal functions
  const openGalleryModal = (index) => {
    const allGalleryItems = consultantDetails?.gallery || [];
    setGalleryItems(allGalleryItems);
    setCurrentGalleryIndex(index);
    // Reset video states when opening gallery
    setIsVideoPlaying(false);
    setIsVideoLoading(true);
    setVideoError(false);
    setGalleryModal(true);
  };

  const closeGalleryModal = () => {
    setGalleryModal(false);
    setCurrentGalleryIndex(0);
    setGalleryItems([]);
  };

  // Navigation functions removed - now handled by FlatList

  const [modal, setModal] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [isVideo, setIsVideo] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isVideoLoading, setIsVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState(false);

  // Gallery modal states
  const [galleryModal, setGalleryModal] = useState(false);
  const [currentGalleryIndex, setCurrentGalleryIndex] = useState(0);
  const [galleryItems, setGalleryItems] = useState([]);

  // Touch gesture handling removed - now handled by FlatList
  const videoRef = useRef(null);

  const [userMembership, setuserMemberhip] = useState([]);

  const [isapply, setIsapply] = useState(false);

  const [consIsLive, setConsIsLive] = useState(false);
  // const idStack = [];

  const [activeTab, setActiveTab] = useState('photos'); // Add this state at the top of your component

  const BookSessionRef = useRef();

  const [expandedId, setExpandedId] = useState(null);
  const [selectedDuration, setSelectedDuration] = useState(15);
  
  // Define getReview before getList since getList depends on it
  const getReview = useCallback(({ cond, consultantId, loadMore = false }) => {
    // If loading more, don't proceed if already loading or no more data
    if (loadMore) {
      if (loadingMoreRef.current || ratingLoadingMore || !ratingHasMore) {
        return;
      }
      // Set loading state immediately
      loadingMoreRef.current = true;
      setRatingLoadingMore(true);
    }

    // Reset pagination when not loading more (initial load or sort change)
    if (!loadMore) {
      setRatingPage(1);
      setRatingHasMore(true);
      setRatingLoadingMore(false);
      loadingMoreRef.current = false;
    }

    const currentPage = loadMore ? ratingPage + 1 : 1;
    const limit = 10;

    let data = {};
    if (cond) {
      // Use the passed consultantId or fallback to consultantDetails or route params
      const id = consultantId || consultantDetails?._id || route?.params?.id;
      data = {
        consultantId: id,
        page: `${currentPage}`,
        limit: `${limit}`,
        sort: {
          rating: -1, // Default sort by newest first
        },
      };

    } else {
      // Only one filter can be active at a time - prioritize rating (Most helpful) if both are selected
      let sortObj = {};
      if (selected.includes(1)) {
        sortObj = { rating: -1 }; // Most helpful
      } else if (selected.includes(2)) {
        sortObj = { customDate:-1}; // Most recent
      
      }
      
      data = {
        consultantId: route?.params?.id,
        page: `${currentPage}`,
        limit: `${limit}`,
        sort: sortObj,
      };
    }
    getReviewsList(data)
      .then(it => {
        console.log("getReview API response:", it);
        if (it?.success) {
          const newList = it?.result?.list || [];
          const total = it?.result?.total || 0;
          console.log("Reviews fetched - count:", newList.length, "total:", total);

          if (loadMore) {
            // Append new data when loading more
            setRatingFullList(prevList => {
              const updatedList = [...prevList, ...newList];
              // Check if there's more data to load based on updated list
              const hasMoreData = updatedList.length < total;
              setRatingHasMore(hasMoreData);
              console.log("Loading more - updated list length:", updatedList.length, "hasMore:", hasMoreData);
              return updatedList;
            });
            setRatingPage(currentPage);
          } else {
            // Replace data on initial load or sort change
            setRatingFullList(newList);
            setRatingPage(1);
            // Check if there's more data to load
            const hasMoreData = newList.length < total;
            setRatingHasMore(hasMoreData);
            console.log("Initial load - list length:", newList.length, "hasMore:", hasMoreData);
          }

          setRatingTotal(total);
        } else {
          if (!loadMore) {
            setRatingFullList([]);
          }
          setRatingHasMore(false);
        }
      })
      .catch(err => {
        if (!loadMore) {
          setRatingFullList([]);
        }
        setRatingHasMore(false);
        console.log("Error fetching reviews:", err);
      })
      .finally(() => {
        setRatingLoadingMore(false);
        if (loadMore) {
          loadingMoreRef.current = false;
        }
      });
  }, [ratingHasMore, ratingLoadingMore, ratingPage, consultantDetails?._id, route?.params?.id, selected]);

  const getList = useCallback(({ id, cond }) => {
    console.log("Consultant Details======>", id, cond);
    setLoading(true);
    // Reset review lists when switching consultants
    setRatingList([]);
    setRatingPage(1);
    setRatingHasMore(true);
    setRatingTotal(0);
    setRatingLoadingMore(false);
    loadingMoreRef.current = false;
    getConsultantDetails(id)
      .then(item => {
        if (item?.success) {
          setConsultantDetails(item?.data.consultantDetails);
          setConsIsLive(item?.data?.consIsLive);
          setSimilarConsultant(item?.data?.similarConsultant);
          const inputData = item?.data?.reviewAndRatingData[0]?.averageRatingWithTotal;
          // Pass the consultant ID to getReview to avoid race condition
          getReview({ cond: true, consultantId: item?.data?.consultantDetails?._id || id });
          result = item?.result;
          setGiftList([...item?.data?.giftList]);
          setOrderDetails(item?.data?.orderDetails);
          setuserMemberhip(item?.data?.userMembership);
          if (inputData && Array.isArray(inputData)) {
            const maxRating = Math.max(
              ...inputData.map(item => item.ratings.rating),
            );
            const ratingArray = Array(maxRating).fill(0);

            const resultArray = inputData.reduce(
              (acc, { ratings: { rating, count } }) => {
                acc[rating - 1] = count;
                return acc;
              },
              ratingArray,
            );
            setAverageRatingWithTotal(resultArray);
            setTotalRating(
              item?.data?.reviewAndRatingData[0]?.averageRatingWithTotal[0]
                ?.totalRatings,
            );

            setRatingList(item?.data?.reviewAndRatingData[0]?.reviewRatingList || []);
            console.log("Reviews list======>", item?.data?.reviewAndRatingData[0]?.reviewRatingList);
          } else {
            setAverageRatingWithTotal([0, 0, 0, 0, 0]);
            setTotalRating(0);
            setRatingList([]);
          }
          setAverageRating(item?.data?.reviewAndRatingData[0]?.averageRating[0]);
          setresult(item?.result);
        } else if (item?.code == 404 && !isSigningOut) {
          signOut({ navigation });
          setIsSigningOut(true);
          return;
        }
      })
      .finally(() => {
        setLoading(false);
        setLoader(false);
      });
  }, [navigation, getReview]);


  // Helper function to check if we should load more data (with debouncing)
  const checkAndLoadMore = useCallback(() => {
    const now = Date.now();
    // Prevent rapid successive calls (minimum 500ms between calls)
    if (now - lastLoadMoreCallRef.current < 500) {
      return;
    }

    if (ratingHasMore && !ratingLoadingMore && !loadingMoreRef.current) {
      lastLoadMoreCallRef.current = now;
      const consultantId = consultantDetails?._id || route?.params?.id;
      getReview({ cond: false, consultantId: consultantId, loadMore: true });
    }
  }, [ratingHasMore, ratingLoadingMore, consultantDetails?._id, route?.params?.id, getReview]);

  // Handle scroll events to detect fast scrolling (optimized with throttling)
  const handleScroll = useCallback((event) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;

    // Update refs for use in scroll end handlers
    scrollOffsetRef.current = contentOffset.y;
    contentHeightRef.current = contentSize.height;
    scrollViewHeightRef.current = layoutMeasurement.height;

    // Clear any pending timeout
    if (scrollCheckTimeoutRef.current) {
      clearTimeout(scrollCheckTimeoutRef.current);
    }

    // Throttle the check to reduce computation during fast scrolling
    scrollCheckTimeoutRef.current = setTimeout(() => {
      // Calculate distance from bottom
      const distanceFromEnd = contentSize.height - (contentOffset.y + layoutMeasurement.height);
      const threshold = 500; // Increased threshold to preload earlier (500px from bottom)

      // Only check if we have valid measurements
      if (contentSize.height > 0 && distanceFromEnd < threshold && distanceFromEnd >= 0) {
        checkAndLoadMore();
      }
    }, 100); // Throttle to every 100ms during scroll
  }, [checkAndLoadMore]);

  // Handle scroll end to catch cases where onEndReached might miss (especially during fast scrolling)
  const handleScrollEnd = useCallback(() => {
    // Clear scroll timeout
    if (scrollCheckTimeoutRef.current) {
      clearTimeout(scrollCheckTimeoutRef.current);
      scrollCheckTimeoutRef.current = null;
    }

    const distanceFromEnd = contentHeightRef.current - (scrollOffsetRef.current + scrollViewHeightRef.current);
    const threshold = 600; // Larger threshold for scroll end to catch fast scrolling

    // Only check if we have valid measurements
    if (contentHeightRef.current > 0 && distanceFromEnd < threshold && distanceFromEnd >= 0) {
      checkAndLoadMore();
    }
  }, [checkAndLoadMore]);

  const shareConsultant = async team => {
    const invitationLink = await dynamicLinks()?.buildShortLink(
      {
        link: `https://vedicmeet.page.link/userApp?consultant=${route?.params?.id}`,
        domainUriPrefix: 'https://vedicmeet.page.link',
        android: {
          packageName: 'com.vedicmeet.user',
        },
      },
      dynamicLinks.ShortLinkType.DEFAULT,
    );
    Share.open({
      title: `Consultant Profile`,
      message: `Hey, I personally recommend you check out the Vedic Meet app to get solutions to your daily life problems with Vedic consultations like astrology, tarot, and more. I would recommend you to connect with the best Astrologer ${consultantDetails?.name} at Vedic Meet. ${invitationLink}`,
    });
  };

  const deductBalance = ({ reason, amount, consultantId, giftId, meta }) => {
    let formData = new FormData();
    formData.append('transactionFor', 'gift');
    formData.append('giftId', giftId);
    formData.append('walletDeductReason', reason);
    formData.append('coins', amount);
    formData.append('consultantId', consultantId);
    formData.append('meta', JSON.stringify(meta));

    console.log("formData=============", formData);
    console.log("meta=============", meta);
    console.log("amount=============", giftDetails);
    deductionFromAccount(formData)
      .then(item => {
        if (item?.success) {
          sendGiftRef.current.close();
          setTimeout(() => {
            setgiftmodal(true);
            setgiftName(reason);
          }, 200);
          setTimeout(() => {
            setgiftmodal(false);
          }, 3000);
          // setgiftmodal(true);
          dispatch(getAvailableAmount());

          // Update the user state wallet as well
          const currentWallet = parseFloat(availableCoin || 0);
          const newWallet = Math.max(0, currentWallet - parseFloat(amount));
          dispatch(updateUser({ key: 'wallet', value: newWallet.toFixed(2) }));
        }
      })
      .catch(error => {
        sendGiftRef.current.close();

        setTimeout(() => {
          setgiftmodal(true);
        }, 200);
      });
  };

  const handleMembershipCalculation = (userMembership, price, consultantid) => {
    if (userMembership?.planType === 'GOLD') {
      let discountRate = (userMembership?.discountPercentage * price) / 100;
      let finalPrice = price - discountRate;

      return finalPrice.toFixed(2);
    } else {
      if (userMembership?.consultantId === consultantid) {
        let discountRate = (userMembership?.discountPercentage * price) / 100;

        let finalPrice = price - discountRate;

        return finalPrice.toFixed(2);
      }
    }
  };

  const followConsult = () => {
    let formData = new FormData();
    formData.append('type', 'FOLLOW');
    formData.append('consultantId', consultantDetails?._id);
    formData.append('userId', userData?._id);
    formData.append('userType', 'user');
    followConsultant(formData)
      .then(it => {
        if (it?.success) {
          console.log("Follow it", it)
          if (!consultantDetails?.isFollowed) showToast('Follow successfully');
          getList({ id: consultantDetails?._id, cond: false });
          // getReview({cond:true})
        }
      })
      .catch(err => {
      });
  };

  const getPriceDetail = dt => {
    setLoading(true);
    handleUnfocus();
    let formData = new FormData();
    formData.append('consultantId', idStack[idStack.length - 1]);
    if (dt === 'apply') {
      if (couponCode.length < 6) {
        showToast('Please enter valid coupon');
        return;
      }

      formData.append('couponCode', couponCode);
    }
    appliedCoupon(formData)
      .then(it => {
        // showToast(it?.message);
        if (dt === 'apply') {
          showToast(it?.message);
        }
        if (it?.success) {
          if (dt === 'apply') {
            setIsapply(true);
          }
          if (dt === 'open') consultMeRef.current.open();
          setPriceData(it?.result);
        }
      })
      .catch(err => {
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const submitFeedback = () => {
    let data = {
      consultantRequestFormId: consultantRequestFormId,
      review: review,
      rating: star,
    };


    sendFeedbackIndividual(data)
      .then(it => {
        showToast(it?.message);
        if (it?.success) {
          setmodalcall(true);
          logCustomEvent('Rate', {
            rating: star,
            review: review,
          });
        } else if (item?.code == 404 && !isSigningOut) {
          signOut({ navigation });
          setIsSigningOut(true);
          return;
        }
      })
      .catch(err => {
      });
  };

  const checkPermissionForCall = async item => {
    if (item?.title === 'Call') {
      let microphone = await checkMicrophonePermission();
      if (!microphone) {
        showToast('Please provide microphone access for call.');
        return;
      } else {
        checkAvailabilityOfConsultant(item);
      }
    } else if (item?.title === 'Video Call') {
      let microphone = await checkMicrophonePermission();
      let camera = await checkCameraPermission();
      if (!microphone || !camera) {
        showToast(
          'Please provide microphone and camera access for video call.',
        );
        return;
      } else {
        checkAvailabilityOfConsultant(item);
      }
    } else {
      checkAvailabilityOfConsultant(item);
    }
  };

  const bookSessionHandler = () => {
    // check is user has enough coins 
    const discount = { 15: 0.2, 30: 0.15, 60: 0.1 }[selectedDuration] || 0,
      discountedPrice = ((consultantDetails?.price * selectedDuration) * (1 - discount)).toFixed(2);

    if (availableCoin < Math.ceil(discountedPrice)) {
      inAppNotify({
        type: 'error',
        title: 'Insufficient Coins',
        message: `Need ${Math.ceil(discountedPrice) - availableCoin} more coins to book this session`
      });
      return;
    }

    setLoading(true);
    const _day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const _screenProps = {
      mode: 'session-book',
      slotDay: _day.toLowerCase(),
      duration: selectedDuration,
      slotTime: {
        from: selectedTime,
        to: addMinutesToTime(selectedTime, selectedDuration)
      },
      consultantId: route?.params?.id
    };
    BookSessionRef.current.close();
    setSelectedTime(null);
    navigate('app', { screen: _appScreens.requestForm, params: _screenProps })
    setLoading(false);
  }

  const checkAvailabilityOfConsultant = item => {
    checkAvailability({
      consultantId: idStack[idStack.length - 1],
      callType:
        item?.title === 'Chat'
          ? 'chat'
          : item?.title === 'Call'
            ? 'call'
            : 'video',
    })
      .then(it => {
        if (it?.success) {
          if (it?.result?.isAvailable) {
            consultMeRef.current.close();
            setIsapply(false);
            navigation.navigate(NAVIGATION_KEYS.CONSULT_ME_FORM, {
              consultantDetails,
              priceData,
              title: item?.title,
              mediaData: route?.params?.mediaData,
              availableTime: consultantDetails?.consAvailable,
            });
          } else {
            showToast('Consultant is not available for video call');
          }
        } else {
          showToast(item?.message);
        }
      })
      .catch(err => {
        show;
      });
  };

  const checkConsultantFixedSessionAvailability = (id) => {
    checkConsultantFixedSession({
      consultantId: id,
    })
      .then(it => {
        setSlotStart(it?.result)
      })
      .catch(err => {
        console.log('error checkConsultantFixedSession', err);
      })
  }

  const textInputRef = useRef(null);
  const handleUnfocus = () => {
    if (textInputRef.current) {
      textInputRef.current.blur();
    }
  };

  const requestNotificationPermission = async () => {
    try {
      const permissionCheck = await messaging().requestPermission();
      if (permissionCheck == 1) {
        const FCMToken = await messaging().getToken();
        const response = await requestNotificationPermissionRequest({
          fcmToken: FCMToken
        })
        if (response?.success) {
          return true;
        }
        return false;
      }
      else {
        Alert.alert(
          'Notifications Disabled',
          'Please enable push notifications in settings to join the call.',
          [
            {
              text: 'Open Settings',
              onPress: () => Linking.openSettings(),
            },
            {
              text: 'Cancel',
              style: 'cancel',
            },
          ],
        );
        return false
      }
    } catch (error) {
      return false;
    }
  };

  useEffect(() => {
    if (isFocused)
      getList({ id: route?.params?.id, cond: true });

    // getReview is already called inside getList, so this is redundant but kept for safety
    // getReview({ cond: true, consultantId: route?.params?.id });
    // getMembership();
    checkConsultantFixedSession({
      consultantId: route?.params?.id,
    })
      .then(it => {
        // Filter sessions for today only
        const today = new Date();
        const filteredSessions = it?.result?._fixedSession?.filter(session => {
          const sessionDate = new Date(session.date);
          return sessionDate.toDateString() === today.toDateString() && session.status == 'waiting';
        });
        setBookedSession(filteredSessions);
      })
      .catch(err => {
        console.log('sesson response error : ', err)
      });
  }, [isFocused]);

  // Cleanup video when component unmounts
  useEffect(() => {
    return () => {
      if (isVideoPlaying) {
        setIsVideoPlaying(false);
      }
    };
  }, [isVideoPlaying]);

  return (
    <>
  <CommonHeader
      title="Consultants"
      icon={IMAGES.SHARE_ICON}
      iconColor={COLORS.WHITE}
      iconStyle={{ height: 20, width: 20, marginRight: 12 }}
      onPressRightButton={shareConsultant}
    />

      <ModalContentBS2>
        <View
          style={{
            paddingVertical: 24,
            paddingHorizontal: 12,
            position: 'relative',
          }}>
          <Pressable
            onPress={() => {
              closeBS2();
            }}
            style={{
              width: 24,
              height: 24,
              backgroundColor: '#e2e2e2',
              borderRadius: 100,
              justifyContent: 'center',
              alignItems: 'center',
              position: 'absolute',
              right: 12,
              top: 12,
            }}>
            <Image
              source={IMAGES.CLOSE_ICON}
              style={{
                height: 20,
                width: 20,
                borderRadius: 14,
              }}
              resizeMode="cover"
            />
          </Pressable>
          <Text style={{ fontSize: 16, marginTop: 24, color: '#0A0A0A' }}>
            Astrology needs time 🌟 The astrologer will answer one question in your 5-min free trail.
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: COLORS.BG_ONLINE_OFFLINES[2],
              marginTop: 20,
              borderRadius: 100,
            }}
            onPress={() => {
              closeBS2(_item => {
                checkPermissionForCall(_item);
              });
            }}>
            <Text
              style={{
                textAlign: 'center',
                color: '#fff',
                paddingVertical: 12,
                fontSize: 18,
              }}>
              Got it
            </Text>
          </TouchableOpacity>
        </View>
      </ModalContentBS2>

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
              <Text
                style={{
                  color: '#4A4A4A',
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 16,
                  marginTop: 17,
                  textAlign: 'center',
                  fontWeight: 500,
                }}>
                How Gift Works
              </Text>

              <View
                style={{ height: 1, backgroundColor: '#4A4A4A80', marginTop: 10 }}
              />

              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: '#4A4A4A',
                  marginTop: 10,
                  marginHorizontal: 20,
                  marginBottom: 20,
                }}>
                {`Choose from a Variety of Virtual Gifts.
  
Your Gifts, Your Choice - They're Voluntary & Non-refundable.
  
Purely About Sharing - No Services Guaranteed in Return.
  
Flexible Enjoyment - Consultants Can Convert 
Gifts to Monetary Value.
  
Monetary terms subject to company  policies.`}
              </Text>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <Modal animationType="slide" transparent={true} visible={giftmodal}>
        <TouchableWithoutFeedback
          onPress={() => {
            handlePress();
            setgiftmodal(false);
          }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#4A4A4A30',
              flex: 1,
            }}>
            <View style={styles.GiftmodalView}>
              <FastImage
                source={IMAGES.POPULAR_CONSULTANT_GIFT_SENT_GIF}
                style={{ height: 250, width: 300, alignSelf: 'center' }}
                resizeMode="contain"
              />
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <Modal animationType="slide" transparent={true} visible={sendGiftModal}>
        <TouchableWithoutFeedback
          onPress={() => {
            handlePress();
            setSendGiftModal(false);
          }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              backgroundColor: '#4A4A4A30',
            }}>
            <View
              style={{
                backgroundColor: '#FFF',
                borderRadius: 16,
                padding: 10,
                width: '90%',
              }}>
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexDirection: 'row',
                  marginHorizontal: 24,
                }}>
                <View />

                <TouchableOpacity
                  style={{ marginTop: 16 }}
                  onPress={() => {
                    setModal(false);
                  }}>
                  <Image
                    source={IMAGES.CLOSE_ICON}
                    style={{ width: 18, height: 18 }}
                  />
                </TouchableOpacity>
              </View>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: COLORS.GRAY_29,
                  paddingHorizontal: 25,
                  marginTop: 10,
                }}>
                Out of coins? Recharge now to send your gift and show your appreciation!
              </Text>
              <MainButton
                onPress={() => {
                  navigation.navigate(NAVIGATION_KEYS.MY_WALLET_SCREEN);
                  setModal(false);
                }}
                title={'Recharge now'}
                containerStyle={{
                  marginHorizontal: 26,
                  borderRadius: 37,
                  marginTop: 25,
                }}
              />
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {viewConsultantFormRequest && <ConsultantViewJSX
        id={viewConsultantFormRequest}
        closeCons={() => { setViewConsultantFormRequest(null) }}
      />}

      {!loader && !loading && (
        <View style={{ flex: 1 }}>
          {consIsLive && (
            <View
              style={{
                backgroundColor: COLORS.PRIMARY_COLOR,
                elevation: 2,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}>
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Image
                  source={{ uri: consultantDetails?.profileImage }}
                  style={{
                    height: 28,
                    width: 28,
                    borderRadius: 14,
                  }}
                  resizeMode="cover"
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    color: COLORS.WHITE,
                    fontSize: 12,
                    textAlign: 'center',
                  }}>
                  {consultantDetails?.name} is live now
                </Text>
              </View>
              <Text
                style={{
                  backgroundColor: '#fff',
                  paddingVertical: 4,
                  paddingHorizontal: 8,
                  borderRadius: 4,
                  fontSize: 13,
                }}>
                Watch
              </Text>
            </View>
          )}

          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 80 }}>
            <View style={{ flexDirection: 'row' }}>
              <View style={{ overflow: 'hidden', flex: 1, alignItems: 'center' }}>
                <View
                  style={{
                    // backgroundColor: 'red',

                    marginTop:
                      !consultantDetails?.topConsultantStatus?.length > 0
                        ? 20
                        : 0,
                    // paddingTop: consultantDetails?.name >= 'R' ? 0 : 30,
                  }}>
                  <View
                    style={{
                      height: 105,
                      width: 105,
                      borderRadius: 100,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 0.5,
                      borderColor: 'rgba(8, 7, 7, 0.5)',
                      marginTop: 10,
                    }}

                  >
                    <TouchableWithoutFeedback
                      onPress={() => {
                        // For profile image, we'll use the old modal since it's not part of gallery
                        setImageUrl(consultantDetails?.profileImage);
                        setModal(true);
                      }}>
                      <Image
                        source={{ uri: consultantDetails?.profileImage }}
                        style={{
                          height: 100,
                          width: 100,
                          borderRadius: 100,
                        }}
                        resizeMode="cover"
                      />
                    </TouchableWithoutFeedback>

                    {consultantDetails?.greenTick && (
                      <View
                        style={{
                          height: 20,
                          width: 20,
                          borderRadius: 10,
                          position: 'absolute',
                          backgroundColor: COLORS.WHITE,
                          top: 6,
                          right: 2,

                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                        <Image
                          source={IMAGES.VERIFY_ICON_ICON}
                          style={{ height: 25, width: 25, marginLeft: 4 }}
                        />

                      </View>
                    )}
                  </View>
                </View>

              </View>
              {/* <View
                style={{
                  borderWidth: 1,
                  marginVertical: 32,
                  backgroundColor: '#4A4A4A',
                  borderRadius: 2,
                }}
              /> */}
              <View style={{ flex: 2, marginTop: 3, marginBottom: 24 }}>
                <View
                  style={{
                    marginHorizontal: 24,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      width: '80%',
                      alignItems: 'center',
                    }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 20,
                        fontFamily: FONTS.FONT_REGULAR,
                        color: COLORS.GRAY_29,
                        maxWidth: '90%',
                        fontWeight: '500',
                      }}>
                      {consultantDetails?.name}
                    </Text>
                    {(consultantDetails?.isCallLive ||
                      consultantDetails?.isChatLive
                      // || consultantDetails?.isActive == 'online' ||
                      // consultantDetails?.isVideoLive
                    ) && (
                        <View
                          style={{
                            height: 12,
                            width: 12,
                            marginLeft: 8,
                            borderRadius: 9,
                            backgroundColor: Boolean(consIsLive)
                              ? COLORS.BG_ONLINE_OFFLINES[0]
                              : COLORS.BG_ONLINE_OFFLINES[1],
                          }}
                        />
                      )}
                  </View>
                  <View>
                    <Image
                      source={
                        consultantDetails?.topConsultantStatus === 'top'
                          ? IMAGES.TAGS_IMAGE
                          : consultantDetails?.topConsultantStatus === 'second'
                            ? IMAGES.TAGS_SILVER_IMAGE
                            : consultantDetails?.topConsultantStatus === 'third'
                              ? IMAGES.TAGS_BRONZE_IMAGE
                              : ''
                      }
                      style={{ height: 20, width: 30, marginBottom: 2 }}
                    />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', marginHorizontal: 24 }}>
                  {consultantDetails?.expertise
                    ?.slice(0, 3)
                    ?.map((it, index) => {
                      return (
                        <Text
                          style={{
                            fontSize: 14,
                            fontFamily: FONTS.FONT_REGULAR,
                            color: '#5E5C5C',
                            marginTop: 4,
                          }}>
                          {`${it}${index ===
                            consultantDetails?.expertise?.slice(0, 3).length - 1
                            ? ''
                            : ','
                            } `}
                        </Text>
                      );
                    })}
                </View>


                <View style={{ flexDirection: 'row', marginHorizontal: 24 }}>
                  {consultantDetails?.language
                    ?.slice(0, 3)
                    ?.map((it, index) => {
                      return (
                        <Text
                          style={{
                            fontSize: 14,
                            fontFamily: FONTS.FONT_REGULAR,
                            color: '#5E5C5C',
                            marginTop: 4,
                          }}>
                          {`${it}${index ===
                            consultantDetails?.expertise?.slice(0, 3).length - 1
                            ? ''
                            : ','
                            } `}
                        </Text>
                      );
                    })}
                </View>

                <Text
                  style={{
                    fontSize: 14,
                    fontFamily: FONTS.FONT_REGULAR,
                    color: '#5E5C5C',
                    marginTop: 4,
                    marginHorizontal: 24,
                  }}>
                  Experience : {consultantDetails?.experienceYear} yrs
                </Text>
                <View
                  style={[
                    {
                      flexDirection: 'row',
                      marginHorizontal: 24,
                      marginTop: 2,
                    },
                  ]}>
                  {!consultantDetails?.isFollowed ? (
                    <MainButton
                      onPress={() => {
                        handlePress();
                        followConsult()
                      }}
                      title={'Follow'}
                      containerStyle={{
                        paddingVertical: 2,
                        paddingHorizontal: 14,
                        borderRadius: 8,
                        marginTop: 14,

                      }}
                      textStyle={{ fontSize: 14 }}
                    />
                  ) : (
                    <MainButton
                      onPress={followConsult}
                      title={'Following'}
                      containerStyle={{
                        paddingVertical: 6,
                        paddingHorizontal: 12,
                        borderRadius: 8,
                        marginTop: 14,
                        backgroundColor: '#EDEDEE',
                      }}
                      textStyle={{ fontSize: 10, color: '#4A4A4A' }}
                    />
                  )}
                  <View
                    style={[
                      {
                        marginHorizontal: 16,
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 5,
                        alignSelf: 'flex-start',
                        paddingHorizontal: 8,
                        marginTop: 14,
                      },
                      styles.container,
                    ]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {(() => {
                        const { text, isOffer, price, newPrice } = getFinalPrice({
                          userSeedInfo,
                          actualPrice: consultantDetails?.price,
                          offer: consultantDetails?.offer,
                        });
                        return <FinalPriceText
                          isOffer={isOffer}
                          price={price}
                          newPrice={newPrice}
                        />
                      })()}
                    </View>
                  </View>
                </View>
              </View>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginHorizontal: 24, marginTop: 14 }}>
              <TouchableOpacity
                onPress={() => setActiveTab('photos')}
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 8,
                  height: 48,
                  backgroundColor: 'transparent'
                }}>
                <Text style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: activeTab === 'photos' ? '#c92f38' : COLORS.BLACK,
                  fontWeight: "500"
                }}>
                  Photos
                </Text>
                {activeTab === 'photos' ?
                  <View style={{
                    height: 3,
                    backgroundColor: '#c92f38',
                    width: responsiveWidth(20),
                    marginTop: 10
                  }} /> : null}
              </TouchableOpacity>

              <View style={{
                width: 0.7,
                backgroundColor: '#4A4A4A80',
                marginBottom: 10,
                height: 40,
                alignSelf: "center"
              }} />

              <TouchableOpacity
                onPress={() => setActiveTab('about')}
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 8,
                  height: 48,
                  backgroundColor: 'transparent'
                }}>
                <Text style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: activeTab === 'about' ? '#c92f38' : COLORS.BLACK,
                  fontWeight: "500"
                }}>
                  About
                </Text>
                {activeTab === 'about' ?
                  <View style={{
                    height: 3,
                    backgroundColor: '#c92f38',
                    width: responsiveWidth(20),
                    marginTop: 10
                  }} /> : null}
              </TouchableOpacity>
            </View>
            <View style={{
              height: 0.7,
              backgroundColor: '#4A4A4A80',
              marginLeft: 24,
            }} />

            {/* Content based on active tab */}
            {activeTab === 'photos' ? (
              // Photos Content
              consultantDetails?.gallery?.length > 0 && (
                <View style={{ marginTop: 14 }}>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ flexDirection: 'row', marginTop: 14 }}>
                    {
                      consultantDetails?.gallery?.length > 0 && consultantDetails?.gallery?.filter(item => item?.imageType === "image")?.length > 0 ? (
                        consultantDetails?.gallery?.filter(item => item?.imageType === "image")?.map((it, index) => {
                          // Find the actual index in the full gallery array
                          const actualIndex = consultantDetails?.gallery?.findIndex(item => item === it);
                          return (
                            <TouchableWithoutFeedback
                              key={`image-${index}`}
                              onPress={() => {
                                openGalleryModal(actualIndex);
                              }}>
                              <Image
                                resizeMode="cover"
                                style={{
                                  height: 180,
                                  width: 180,
                                  borderRadius: 8,
                                  marginRight: 12,
                                  marginLeft: index === 0 ? 12 : 0,
                                }}
                                source={{ uri: it?.galleryImage }}
                              />
                            </TouchableWithoutFeedback>
                          )
                        })
                      ) : null
                    }
                    {
                      consultantDetails?.gallery?.length > 0 && consultantDetails?.gallery?.filter(item => item?.imageType === "video")?.length > 0 ? (
                        consultantDetails?.gallery?.filter(item => item?.imageType === "video")?.map((it, index) => {
                          // Find the actual index in the full gallery array
                          const actualIndex = consultantDetails?.gallery?.findIndex(item => item === it);
                          return (
                            <TouchableWithoutFeedback
                              key={`video-${index}`}
                              onPress={() => {
                                console.log('Video pressed, URL:', it?.galleryImage);
                                if (!it?.galleryImage) {
                                  showToast('Video URL is invalid');
                                  return;
                                }
                                openGalleryModal(actualIndex);
                              }}>
                              <View style={{
                                width: 180,
                                height: 180,
                                borderRadius: 8,
                                marginRight: 12,
                                marginLeft: index === 0 ? 12 : 0,
                                position: 'relative',
                                justifyContent: 'center',
                                alignItems: 'center',
                                backgroundColor: '#000',
                                overflow: 'hidden',
                              }}>
                                {/* Video Preview Thumbnail */}
                                <Video
                                  source={{ uri: it?.galleryImage }}
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    borderRadius: 8,
                                  }}
                                  resizeMode="cover"
                                  paused={true}
                                  muted={true}
                                  onLoad={() => {
                                    console.log('Video thumbnail loaded');
                                  }}
                                  onError={(error) => {
                                    console.log('Video thumbnail error:', error);
                                  }}
                                />

                                {/* Play Button Overlay */}
                                <View style={{
                                  position: 'absolute',
                                  backgroundColor: 'rgba(0,0,0,0.7)',
                                  borderRadius: 25,
                                  padding: 12,
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                }}>
                                  <Image
                                    source={IMAGES.PLAY_WHITE_ICON}
                                    style={{ width: 20, height: 20, tintColor: '#fff' }}
                                  />
                                </View>

                                {/* Video Label */}
                                <View style={{
                                  position: 'absolute',
                                  bottom: 8,
                                  left: 8,
                                  backgroundColor: 'rgba(0,0,0,0.7)',
                                  borderRadius: 4,
                                  paddingHorizontal: 6,
                                  paddingVertical: 2,
                                }}>
                                  <Text style={{
                                    color: '#fff',
                                    fontSize: 10,
                                    fontFamily: FONTS.FONT_REGULAR,
                                  }}>
                                    VIDEO
                                  </Text>
                                </View>
                              </View>
                            </TouchableWithoutFeedback>
                          )
                        })
                      ) : null
                    }



                  </ScrollView>
                </View>
              )
            ) : (
              // About Content
              <View style={{ marginTop: 14, marginHorizontal: 24 }}>

                <Text style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: COLORS.BLACK,
                  marginTop: 8,
                }}>
                  {consultantDetails?.bio || 'No bio available'}
                </Text>
              </View>
            )}

            {/* <View style={{ marginTop: 14, marginHorizontal: 24 }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: COLORS.BLACK,
                  fontWeight: "500"
                }}>
                Certification
              </Text>
              <TouchableOpacity
                style={[
                  {
                    flexDirection: 'row',
                    paddingVertical: 18,
                    paddingHorizontal: 16,
                    marginTop: 19,
                  },
                  styles.container4,
                ]}>
                <View style={{ flex: 1, flexDirection: "row", gap: 20 }}>
                  <Image
                    style={{ width: 36, height: 36 }}
                    resizeMode="contain"
                    source={IMAGES.PROFESSIONAL_CERTIFICATE_ICON}
                  />
                  <View style={{ flex: 1, flexDirection: "row", justifyContent: "space-between" }}>
                    <View style={{ flex: 1, flexDirection: "column", justifyContent: "center" }}>
                      <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: COLORS.BLACK, fontWeight: "500" }}>
                        Expert Practitioner
                      </Text>
                    </View>
                    <Image
                      style={{ width: 24, height: 24, marginTop: 8 }}
                      resizeMode="contain"
                      source={IMAGES.CERTIFICATION_ICON}
                    />
                  </View>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  {
                    flexDirection: 'row',
                    paddingVertical: 18,
                    paddingHorizontal: 16,
                    marginTop: 19,
                  },
                  styles.container4,
                ]}>
                <View style={{ flex: 1, flexDirection: "row", gap: 20 }}>
                  <Image
                    style={{ width: 36, height: 36 }}
                    resizeMode="contain"
                    source={IMAGES.LOGO_2}
                  />
                  <View style={{ flex: 1, flexDirection: "row", justifyContent: "space-between" }}>
                    <View style={{ flex: 1, flexDirection: "column", justifyContent: "center" }}>
                      <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: COLORS.BLACK, fontWeight: "500" }}>
                        Top Consultant of 2025
                      </Text>
                    </View>
                    <Image
                      style={{ width: 24, height: 24, marginTop: 8 }}
                      resizeMode="contain"
                      source={IMAGES.CERTIFICATION_ICON}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            </View> */}
            {/* <View style={{ marginTop: 14, marginLeft: 24 }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: COLORS.BLACK,
                  fontWeight: "500"
                }}>
                Skills
              </Text>
              <ScrollView
                onScroll={() => {
                  handlePress();
                }}
                showsHorizontalScrollIndicator={false}
                horizontal
                style={{ flexDirection: 'row', marginTop: 14 }}>
                {[
                  ...(consultantDetails?.otherSkills
                    ? consultantDetails?.otherSkills
                    : []),
                  ...(consultantDetails?.primarySkills
                    ? consultantDetails?.primarySkills
                    : []),
                ]?.map((item, index) => {
                  return (
                    <View
                      key={index}
                      style={[
                        {
                          paddingHorizontal: 22,
                          paddingVertical: 5,
                          marginRight: 8,
                        },
                        styles.container3,
                      ]}>
                      <Text
                        style={{
                          fontSize: 14,
                          fontFamily: FONTS.FONT_REGULAR,
                          color: '#484848',
                        }}>
                        {item}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View> */}
            {/* {consultantDetails?.expertise?.length > 0 && (
              <View style={{ marginTop: 14, marginLeft: 24 }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 16,
                    color: COLORS.BLACK,
                    fontWeight: "500"
                  }}>
                  Expertise
                </Text>

                <ScrollView
                  horizontal
                  onScroll={() => {
                    handlePress();
                  }}
                  showsHorizontalScrollIndicator={false}
                  style={{
                    flexDirection: 'row',
                    marginTop: 14,
                    alignSelf: 'flex-start',
                  }}>
                  {consultantDetails?.expertise?.map((item, index) => {
                    return (
                      <View
                        key={index}
                        style={[
                          {
                            paddingHorizontal: 22,
                            paddingVertical: 5,
                            marginRight: 8,
                          },
                          styles.container3,
                        ]}>
                        <Text
                          style={{
                            fontSize: 14,
                            fontFamily: FONTS.FONT_REGULAR,
                            color: '#484848',
                          }}>
                          {item}
                        </Text>
                      </View>
                    );
                  })}
                </ScrollView>
              </View>
            )} */}

            {ratingList.length > 0 && (
              <View style={{ marginTop: 24, marginLeft: 24 }}>
                <View
                  style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      color: COLORS.BLACK,
                      fontWeight: "500"
                    }}>
                    Reviews
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      // Clear the list before opening to ensure fresh data
                      setRatingFullList([]);
                      setRatingPage(1);
                      setRatingHasMore(true);
                      setRatingLoadingMore(false);
                      loadingMoreRef.current = false;
                      reviewsRef.current.open();
                      getReview({ cond: true, consultantId: consultantDetails?._id || route?.params?.id });
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginRight: 25,
                    }}>
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 16,
                        color: COLORS.BLACK,
                        fontWeight: "500"
                      }}>
                      View All
                    </Text>
                    <Image
                      source={IMAGES.DOWN_ICON}
                      tintColor={'#4A4A4AA4'}
                      resizeMode="contain"
                      style={{ height: 7, width: 12, marginLeft: 7 }}
                    />
                  </TouchableOpacity>
                </View>

                {ratingList?.map(item => {
                  return (

                    <View
                      style={[
                        styles.container4,
                        { marginTop: 12, marginBottom: 12, marginRight: 24 }
                      ]}>
                      <View style={{
                        marginTop: 12,
                        marginRight: 24,
                        paddingVertical: 13,
                        paddingLeft: 14,
                        borderRadius: 12,
                        flexDirection: 'row',
                      }}>
                        <Image
                          source={
                            item?.userDetails?.profileImage
                              ? { uri: item?.userDetails?.profileImage }
                              : IMAGES.PROFILE_IMAGE
                          }
                          style={{ height: 45, width: 45, borderRadius: 23 }}
                        />
                        <View style={{ flex: 1 }}>
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              marginLeft: 12,
                            }}>
                            <Text
                              style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 16,
                                color: COLORS.BLACK,
                                fontWeight: "500"
                              }}>
                              {item?.userDetails?.name || `Dear`}
                            </Text>

                          </View>
                          <StarRatingDisplay
                            color="#FFC700"
                            starStyle={{
                              height: 17,
                              width: 0,
                              marginLeft: 14,
                              marginTop: 2,
                            }}
                            rating={item?.rating}
                            starSize={14}

                          />

                        </View>
                        {/* <Text
                          style={{
                            color: COLORS.BLACK,
                            fontFamily: FONTS.FONT_REGULAR,
                            fontSize: 12,
                            position: 'absolute',
                            right: 15,
                            top: 16,
                            fontWeight: "500"
                          }}>
                          {dayjs(item?.createdAt).startOf('minutes').fromNow()}
                        </Text> */}
                      </View>

                      <View
                        style={{
                          // flexDirection: 'row',
                          // alignItems: 'center',
                          marginLeft: 14,
                          width: '90%',
                          flex: 1,
                          marginBottom: 12
                          // borderWidth:1
                        }}>
                        <View
                        >
                          <Text
                            style={{
                              fontFamily: FONTS.FONT_REGULAR,
                              fontSize: 14,
                              color: COLORS.BLACK,
                              marginLeft: 8,
                              // width:'90%'
                            }}>
                            {item?.review}
                          </Text>
                        </View>
                       
                          {/* <View
                            style={{
                              marginTop: 8,
                              marginLeft: 8,
                              alignSelf: 'flex-start',
                              backgroundColor: '#FFC700',
                              paddingHorizontal: 10,
                              paddingVertical: 4,
                              borderRadius: 12,
                            }}>
                            <Text
                              style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 11,
                                color: COLORS.BLACK,
                                fontWeight: "600"
                              }}>
                              Most Helpful
                            </Text>
                          </View> */}
                        
                      </View>
                      {item?.reviewReply &&
                        <View
                          style={{
                            // flexDirection: 'row',
                            // alignItems: 'center',
                            marginLeft: 14,
                            width: '90%',
                            flex: 1,
                            backgroundColor: '#F3F3F3',
                            borderRadius: 8,
                            padding: 10,
                            marginBottom: 12
                            // borderWidth:1
                          }}>
                          <View>
                            <Text
                              style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 16,
                                color: COLORS.BLACK,
                                marginLeft: 8,
                                fontWeight: "500"
                                // width:'90%'
                              }}>
                              Reply
                            </Text>
                            <Text
                              style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 14,
                                color: COLORS.BLACK,
                                marginTop: 8,
                                marginLeft: 8,
                              }}>
                              {item?.reviewReply?.reply}
                            </Text>
                          </View>
                        </View>}
                    </View>
                  );
                })}
              </View>
            )}

            {/* <View
              style={{
                height: 16,
                width: '100%',
                backgroundColor: '#F4F4F4',
                marginTop: 15,
              }}
            /> */}



            {/* <View style={{ marginTop: 14, marginLeft: 24 }}>

              <View
                style={{
                  flexDirection: 'row',
                  marginTop: 14,
                  marginHorizontal: 24,
                  justifyContent: 'space-between',
                }}>
                <View style={{ alignItems: 'center' }}>
                  <Text
                    style={{
                      fontSize: 40,
                      fontFamily: FONTS.FONT_REGULAR,
                      color: '#484848',
                      marginLeft: -35,
                      fontWeight: "500"
                    }}>
                    {averageRating ? (averageRating?.average < 4 ? (4 + consultantDetails?.name?.length / 10) : averageRating?.average) : 0}
                  </Text>
                  <View style={{ marginRight: 25 }}>
                    <StarRatingDisplay
                      color="#484848"
                      starSize={18}
                      starStyle={{
                        height: 1,
                        width: 1,
                        marginRight: 24,
                        marginLeft: 0,
                      }}
                      rating={averageRating ? (averageRating?.average < 4 ? (4 + consultantDetails?.name?.length / 10) : averageRating?.average) : 0}
                    />
                  </View>
                  <View
                    style={{ flexDirection: 'row', marginTop: 26, marginLeft: -25 }}>
                    <Image
                      source={IMAGES.PEOPLE_ICON_REVIEW}
                      style={{ height: 16, width: 16 }}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontFamily: FONTS.FONT_REGULAR,
                        color: '#484848',
                        marginLeft: 7,
                      }}>
                      {totalRating} Total
                    </Text>
                  </View>
                </View>
                <View
                  style={{ width: 2, backgroundColor: '#4A4A4A', borderRadius: 2 }}
                />
                <View style={{ flex: 1 }}>
                  {[1, 2, 3, 4, 5].map(item => {
                    return (
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          marginLeft: 25,
                          marginBottom: 5,
                        }}>
                        <Text
                          style={{
                            fontSize: 12,
                            fontFamily: FONTS.FONT_REGULAR,
                            color: '#484848',
                          }}>
                          {5 - item + 1}
                        </Text>
                        <View
                          style={{
                            width: '100%',
                            height: 8,
                            backgroundColor: '#C4C4C4',
                            borderRadius: 42,
                            marginLeft: 5,
                            overflow: 'hidden'
                          }}>
                          {item == 1 && (
                            <View
                              style={{
                                backgroundColor: '#14B064',
                                width: `${totalRating ? Math.min(Math.max((consultantDetails?.name?.length || 0) * 10, 40), 80) : 0}%`,
                                height: 8,
                                borderRadius: 42,
                              }}
                            />
                          )}
                          {item == 2 && (
                            <View
                              style={{
                                backgroundColor: '#14B064',
                                width: `${totalRating ? (100 - Math.min(Math.max((consultantDetails?.name?.length || 0) * 10, 40), 80)) : 0}%`,
                                height: 8,
                                borderRadius: 42,
                              }}
                            />
                          )}
                          {item == 3 && (
                            <View
                              style={{
                                backgroundColor: '#14B064',
                                width: `0%`,
                                height: 8,
                                borderRadius: 42,
                              }}
                            />
                          )}
                          {item == 4 && (
                            <View
                              style={{
                                backgroundColor: '#14B064',
                                width: `0%`,
                                height: 8,
                                borderRadius: 42,
                              }}
                            />
                          )}
                          {item == 5 && (
                            <View
                              style={{
                                backgroundColor: '#14B064',
                                width: `0%`,
                                height: 8,
                                borderRadius: 42,
                              }}
                            />
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View> */}

            {/* {consultantDetails?.emergencyCall && (
              <View>
                <View
                  style={{
                    height: 16,
                    width: '100%',
                    backgroundColor: '#F4F4F4',
                    marginTop: 15,
                  }}
                />

                <View
                  style={{
                    padding: 13,
                    borderWidth: 1,
                    marginHorizontal: 24,
                    marginTop: 16,
                    borderRadius: 12,
                    borderWidth: 0.7,
                    borderColor: COLORS.GRAY_29,
                  }}>
                  <View style={{flexDirection: 'row'}}>
                    <Image
                      source={IMAGES.EMERGENCY_ICON}
                      style={{height: 18, width: 19}}
                      resizeMode="contain"
                    />
                    <Text
                      style={{
                        fontSize: 16,
                        fontFamily: FONTS.FONT_REGULAR,
                        color: COLORS.GRAY_29,
                        marginLeft: 10,
                      }}>
                      Need Emergency Assistance
                    </Text>
                  </View>
                  <View
                    style={{
                      borderBottomWidth: 0.7,
                      marginHorizontal: -13,
                      marginTop: 10,
                      borderColor: '#4A4A4A80',
                    }}
                  />
                  <Text
                    style={{
                      marginTop: 9,
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 14,
                      color: '#4A4A4ACC',
                      marginRight: 22,
                    }}>
                    {consultantDetails?.name} considers you a VIP customer. You
                    may connect with them, even when they are offline @ INR{' '}
                    {consultantDetails?.emergencyCallPrice}
                  </Text>
                  <MainButton
                    onPress={() => {
                      handleEmergencyCall();
                    }}
                    title={'Consult Me'}
                    containerStyle={{
                      marginTop: 22,
                      borderRadius: 44,
                      // padding: 19,
                      alignSelf: 'center',
                      paddingVertical: 4,
                      paddingBottom: 6,
                      paddingHorizontal: 24,
                    }}
                  />
                </View>
              </View>
            )} */}
            {/* <View
              style={{
                height: 16,
                width: '100%',
                backgroundColor: '#F4F4F4',
                marginTop: 15,
              }}
            /> */}

            {/* <TouchableOpacity
              onPress={() => {
                handlePress();
                BookSessionRef.current.open()
                checkConsultantFixedSessionAvailability(route?.params?.id)
              }}
              style={[
                {
                  borderWidth: 1,
                  flexDirection: 'row',
                  paddingVertical: 18,
                  paddingHorizontal: 16,
                  marginHorizontal: 24,
                  marginTop: 19,
                },
                styles.container4,
              ]}>
              <View style={{ flex: 1, flexDirection: "column", gap: 20 }}>

                <View style={{ flex: 1, flexDirection: "row", gap: 20 }}>

                  <Image
                    style={{ width: 18, height: 20 }}
                    resizeMode="contain"
                    source={IMAGES.BOOKING_SESSION_ICON}
                  />
                  <View style={{ flex: 1, flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: COLORS.BLACK, fontWeight: "500" }}>
                      Fixed Session
                    </Text>
                    <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: "#c92f38" }}> Book Now</Text>
                  </View>

                </View>
                {bookedSession?.map((item, index) => {
                  return (
                    <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: "#c92f38" }}>  {item?.startTime} - {item?.timeTo}</Text>

                  )
                })}
              </View>

            </TouchableOpacity> */}



            {/* <TouchableOpacity
              onPress={() => {
                consultMeRef.current.close();
                const _screenProps = {
                  mode: 'video',
                  consultantId: consultantDetails._id,
                };
                navigate('app', { screen: _appScreens.requestForm, params: _screenProps })
              }}
              style={[
                {
                  borderWidth: 1,
                  flexDirection: 'row',
                  paddingVertical: 18,
                  paddingHorizontal: 16,
                  marginHorizontal: 24,
                  marginTop: 19,
                },
                styles.container4,
              ]}>
              <View style={{ flex: 1, flexDirection: "row", gap: 20 }}>
                <Image
                  style={{ width: 18, height: 20 }}
                  resizeMode="contain"
                  source={IMAGES.VIDEO_CALL_ICON}
                />
                <View style={{ flex: 1, flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: COLORS.BLACK, fontWeight: "500" }}>
                    Face Reading
                  </Text>
                  <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: "#c92f38" }}> Consult Now</Text>
                </View>
              </View>
            </TouchableOpacity> */}
            {/* <View
              style={{
                height: 16,
                width: '100%',
                backgroundColor: '#F4F4F4',
                marginTop: 15,
              }}
            /> */}
            <View style={{ marginTop: 14 }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: COLORS.BLACK,
                  fontWeight: "500",
                  marginLeft: 12
                }}>
                Availability Status
              </Text>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate(
                    _appScreens.AvailabilityStatus,
                    { id: consultantDetails?._id },
                  )
                }
                style={[
                  {
                    borderWidth: 1,
                    flexDirection: 'row',
                    paddingVertical: 16,
                    paddingHorizontal: 16,
                    marginHorizontal: 24,
                    marginTop: 19,
                  },
                  styles.container4,
                ]}>
                <Image
                  style={{ width: 18, height: 20 }}
                  resizeMode="contain"
                  source={IMAGES.CALENDAR_ICON_CONSULTANT}
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 16,
                    color: COLORS.GRAY_29,
                    marginLeft: 10,
                  }}>
                  Availability Status
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[
                {
                  borderWidth: 1,
                  flexDirection: 'row',
                  paddingVertical: 16,
                  paddingHorizontal: 16,
                  marginHorizontal: 24,
                  marginTop: 19,
                },
                styles.container4,
              ]}
              onPress={() => {
                handlePress();
                if (consultantDetails?.isConsultancyTaken && consultantDetails?.isConsultancyTaken > 0) {
                  navigate('app', {
                    screen: _appScreens.LeaveAMessageChatScreen,
                    params: { consultantId: consultantDetails._id }
                  })
                } else {
                  setleaveAmessagemodalcall(true);
                }
              }}>
              <Image
                style={{ width: 18, height: 20 }}
                resizeMode="contain"
                source={IMAGES.CHAT_ICON_IMAGE}
              />
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: COLORS.GRAY_29,
                  marginLeft: 10,
                }}>
                Leave a message for consultant
              </Text>
            </TouchableOpacity>

            <View
              style={{
                height: 16,
                width: '100%',
                backgroundColor: '#F4F4F4',
                marginTop: 20,
              }}
            />
            <Image
              source={IMAGES.GIFT_ICON}
              style={{ height: 24, width: 24, marginHorizontal: 26, marginTop: 14 }}
            />
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginHorizontal: 26,
                marginTop: 14,
              }}>

              <View
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>

                <Text
                  numberOfLines={1}
                  style={{
                    color: COLORS.GRAY_29,
                    fontSize: 16,
                    fontFamily: FONTS.FONT_REGULAR,
                    marginLeft: 5,
                    flex: 1,
                  }}>
                  Send a Gift to {consultantDetails?.name}
                </Text>
                <TouchableOpacity
                  style={{ marginTop: 2 }}
                  onPress={() => {
                    handlePress();
                    setmodalcall(true);
                  }}>
                  <Image
                    source={IMAGES.VASTU_INFO_ICON}
                    style={{ height: 14, width: 14 }}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginLeft: 2,
                  right: 0,
                }}>
                <Image
                  source={IMAGES.VEDIC_COIN}
                  style={{ height: 20, width: 20, marginTop: 2 }}
                />
                <Text
                  style={{
                    color: COLORS.GRAY_29,
                    fontSize: 16,
                    fontFamily: FONTS.FONT_REGULAR,
                    marginLeft: 3,
                  }}>
                  {Number(availableCoin || 0).toFixed(2)}
                </Text>
              </View>
            </View>
            <View
              style={{
                height: 0.7,
                backgroundColor: '#4A4A4A80',
                marginTop: 15,
                marginLeft: 24,
              }}
            />
            <View
              style={{
                flexDirection: 'row',
                marginHorizontal: responsiveWidth(7),
                marginTop: 20,
                flexWrap: 'wrap',
              }}>
              {giftList.map((item, index) => {
                return (
                  <TouchableOpacity
                    onPress={() => {
                      sendGiftRef.current.open();
                      setGiftDetails({
                        giftId: item?._id,
                        icon: item?.giftIcon,
                        name: item?.title,
                        price: item?.coin,
                        meta: {
                          consultantId: consultantDetails?._id,
                          consultantName: consultantDetails?.name,
                          userId: userSeedInfo?.user?._id,
                          userName: userSeedInfo?.user?.name,

                        }
                      });
                    }}
                    style={{
                      alignItems: 'center',
                      // marginRight: (index+1)% 4 === 0 ? 0 : responsiveWidth(7),
                      width: '25%',
                      marginBottom: 25,
                    }}>
                    <Image
                      source={{ uri: item?.giftIcon }}
                      style={{ height: 38, width: 38 }}
                    />
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 14,
                        color: COLORS.GRAY_29,
                      }}>
                      {item?.title}
                    </Text>
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 10,
                        color: COLORS.GRAY_29,
                      }}>
                      {item?.coin} coins
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={{ marginTop: 14 }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 18,
                  color: COLORS.BLACK,
                  marginLeft: 24,
                  fontWeight: "500"
                }}>
                FAQ's
              </Text>

              {/* FAQ Containers */}
              <View style={{ marginTop: 16 }}>
                {FAQData.map((faq) => (
                  <TouchableOpacity
                    key={faq.id}
                    style={styles.faqContainer}
                    onPress={() => setExpandedId(expandedId === faq.id ? null : faq.id)}
                  >
                    <View style={styles.faqHeader}>
                      <Text style={styles.faqQuestion}>
                        {faq.question}
                      </Text>
                      <Image
                        source={IMAGES.DOWN_ICON}
                        style={[
                          styles.arrowIcon,
                        ]}
                      />
                    </View>

                    {expandedId === faq.id && (
                      <View style={styles.faqAnswer}>
                        <Text style={styles.answerText}>
                          {faq.answer}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>


            {similarConsultant.length > 0 && (
              <View style={{ marginTop: 14 }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 18,
                    color: COLORS.BLACK,
                    marginLeft: 24,
                    fontWeight: "500"
                  }}>
                  Similar Consultants
                </Text>

                <View style={{ marginTop: 14 }}>
                  <FlatList
                    horizontal
                    data={similarConsultant}
                    showsHorizontalScrollIndicator={false}
                    renderItem={({ item, index }) => {
                      return (
                        <TouchableOpacity
                          onPress={() => {
                            setAverageRatingWithTotal([0, 0, 0, 0, 0]);
                            setTotalRating(0);
                            setRatingList([]);
                            setRatingFullList([]);
                            setAverageRating('');
                            // setLoader(true);
                            getList({ id: item._id, cond: true });
                          }}
                          style={{
                            marginLeft: index === 0 ? 24 : 12,
                            marginRight:
                              index == similarConsultant.length - 1 ? 24 : 0,
                            borderWidth: 0.8,
                            borderColor: '#4A4A4A80',
                            borderRadius: 12,
                          }}>
                          <ImageBackground
                            source={{ uri: item?.profileImage }}
                            style={[
                              { height: 170, width: 155, borderRadius: 12 },
                              styles.popularConsultantsStyle,
                            ]}
                            imageStyle={{ borderRadius: 12 }}
                            resizeMode="cover">
                            <View
                              style={{
                                flexDirection: 'column',
                                justifyContent: 'center',
                                backgroundColor: 'rgba(234, 234, 234, 0.92)',
                                height: 50,
                                width: 155,
                                // marginLeft: 2,
                                borderBottomLeftRadius: 12,
                                borderBottomRightRadius: 12,
                                position: 'absolute',
                                bottom: 0.2,
                                // alignSelf:'flex-end'
                                // marginTop: 80,
                              }}>
                              <View
                                style={{
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}>
                                <Text
                                  numberOfLines={1}
                                  style={{
                                    fontFamily: FONTS.FONT_REGULAR,
                                    fontWeight: '500',
                                    fontSize: 16,
                                    color: COLORS.BLACK,
                                    textAlign: 'center',
                                    maxWidth: '80%',
                                  }}>
                                  {item?.name}
                                </Text>
                                {/* {(item?.isCallLive ||
                                item?.isChatLive ||
                                item?.isVideoLive ||
                                item?.isOnline) && (
                                <View
                                  style={{
                                    height: 10,
                                    width: 10,
                                    borderRadius: 8,
                                    backgroundColor: '#27C93F',
                                    marginTop: responsiveHeight(1.2),
                                    marginLeft: 5,
                                    borderWidth: 0.6,
                                    borderColor: '#FFF',
                                  }}
                                />
                              )} */}
                              </View>

                              <View
                                style={{
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}>
                                <StarRatingDisplay
                                  color="#FFA41C"
                                  emptyColor={'#B8B3B3'}
                                  starStyle={{
                                    height: 12,
                                    width: 0,
                                  }}
                                  style={{
                                    marginTop: 7,
                                    alignItems: 'center',
                                    marginLeft: -5,
                                  }}
                                  rating={item?.rating}
                                  starSize={10}
                                />
                                {/* {userMembership?.isMembership &&
                              userMembership?.planType == 'GOLD' ? (
                                <View>
                                  <View
                                    style={{
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      marginLeft: 10,
                                    }}>
                                    <Image
                                      source={IMAGES.VEDIC_COIN}
                                      style={{height: 12, width: 12}}
                                      resizeMode="contain"
                                    />

                                    <Text
                                      style={{
                                        fontFamily: FONTS.FONT_MEDIUM,
                                        fontSize: 10,
                                        color: '#4A4A4A',
                                        marginLeft: 2,
                                      }}>
                                      {item?.price}/min
                                    </Text>
                                  </View>
                                  <View
                                    style={{
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      marginTop:
                                        Platform.OS == 'android' ? -3 : 0,
                                    }}>
                                    <Image
                                      source={IMAGES.VEDIC_COIN}
                                      style={{
                                        height: 12,
                                        width: 12,
                                        marginTop: 1,
                                      }}
                                      resizeMode="contain"
                                    />

                                    {item?.price !== item?.discountPrice ? (
                                      <Text
                                        style={{
                                          fontFamily: FONTS.FONT_REGULAR,
                                          fontSize: 11,
                                          color: '#4A4A4A',
                                          marginLeft: 3,
                                        }}>
                                        {handleMembershipCalculation(
                                          userMembership,
                                          item?.discountPrice,
                                          item?._id,
                                        ) || 0}
                                        /min
                                      </Text>
                                    ) : (
                                      <Text
                                        style={{
                                          fontFamily: FONTS.FONT_REGULAR,
                                          fontSize: 11,
                                          color: '#4A4A4A',
                                          marginLeft: 3,
                                        }}>
                                        {handleMembershipCalculation(
                                          userMembership,
                                          item?.price,
                                          item?._id,
                                        ) || 0}
                                        /min
                                      </Text>
                                    )}
                                  </View>
                                  <View
                                    style={{
                                      height: 1,
                                      width: responsiveWidth(14),
                                      position: 'absolute',
                                      backgroundColor: COLORS.PRIMARY_COLOR,
                                      top: 6,
                                      marginLeft: 7,
                                    }}
                                  />
                                </View>
                              ) : userMembership?.isMembership &&
                                userMembership?.planType == 'SILVER' &&
                                userMembership?.consultantId === item?._id ? (
                                <View>
                                  <View
                                    style={{
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      marginLeft: 10,
                                    }}>
                                    <Image
                                      source={IMAGES.VEDIC_COIN}
                                      style={{height: 12, width: 12}}
                                      resizeMode="contain"
                                    />

                                    <Text
                                      style={{
                                        fontFamily: FONTS.FONT_MEDIUM,
                                        fontSize: 10,
                                        color: '#4A4A4A',
                                        marginLeft: 2,
                                      }}>
                                      {item?.price}/min
                                    </Text>
                                  </View>
                                  <View
                                    style={{
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      marginTop:
                                        Platform.OS == 'android' ? -3 : 0,
                                    }}>
                                    <Image
                                      source={IMAGES.VEDIC_COIN}
                                      style={{
                                        height: 12,
                                        width: 12,
                                        marginTop: 1,
                                      }}
                                      resizeMode="contain"
                                    />

                                    {item?.price !== item?.discountPrice ? (
                                      <Text
                                        style={{
                                          fontFamily: FONTS.FONT_REGULAR,
                                          fontSize: 11,
                                          color: '#4A4A4A',
                                          marginLeft: 3,
                                        }}>
                                        {handleMembershipCalculation(
                                          userMembership,
                                          item?.discountPrice,
                                          item?._id,
                                        ) || 0}
                                        /min
                                      </Text>
                                    ) : (
                                      <Text
                                        style={{
                                          fontFamily: FONTS.FONT_REGULAR,
                                          fontSize: 11,
                                          color: '#4A4A4A',
                                          marginLeft: 3,
                                        }}>
                                        {handleMembershipCalculation(
                                          userMembership,
                                          item?.price,
                                          item?._id,
                                        ) || 0}
                                        /min
                                      </Text>
                                    )}
                                  </View>
                                  <View
                                    style={{
                                      height: 1,
                                      width: responsiveWidth(14),
                                      position: 'absolute',
                                      backgroundColor: COLORS.PRIMARY_COLOR,
                                      top: 6,
                                      marginLeft: 7,
                                    }}
                                  />
                                </View>
                              ) : item?.price !== item?.discountPrice ? (
                                <View>
                                  <View
                                    style={{
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      marginLeft: 10,
                                    }}>
                                    <Image
                                      source={IMAGES.VEDIC_COIN}
                                      style={{height: 12, width: 12}}
                                      resizeMode="contain"
                                    />

                                    <Text
                                      style={{
                                        fontFamily: FONTS.FONT_MEDIUM,
                                        fontSize: 10,
                                        color: '#4A4A4A',
                                        marginLeft: 2,
                                      }}>
                                      {item?.price}/min
                                    </Text>
                                  </View>
                                  <View
                                    style={{
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      marginTop:
                                        Platform.OS == 'android' ? -3 : 0,
                                    }}>
                                    <Image
                                      source={IMAGES.VEDIC_COIN}
                                      style={{
                                        height: 12,
                                        width: 12,
                                        marginTop: 1,
                                      }}
                                      resizeMode="contain"
                                    />

                                    <Text
                                      style={{
                                        fontFamily: FONTS.FONT_REGULAR,
                                        fontSize: 11,
                                        color: '#4A4A4A',
                                        marginLeft: 3,
                                      }}>
                                      {item?.discountPrice}/min
                                    </Text>
                                  </View>
                                  <View
                                    style={{
                                      height: 1,
                                      width: responsiveWidth(14),
                                      position: 'absolute',
                                      backgroundColor: COLORS.PRIMARY_COLOR,
                                      top: 6,
                                      marginLeft: 7,
                                    }}
                                  />
                                </View>
                              ) : (
                                <View
                                  style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    marginTop: 4,
                                  }}>
                                  <Image
                                    source={IMAGES.VEDIC_COIN}
                                    style={{
                                      height: 14,
                                      width: 14,
                                      marginTop: 1,
                                    }}
                                    resizeMode="contain"
                                  />

                                  <Text
                                    style={{
                                      fontFamily: FONTS.FONT_REGULAR,
                                      fontSize: 12,
                                      color: '#4A4A4A',
                                      marginLeft: 3,
                                    }}>
                                    {item?.price}/min
                                  </Text>
                                </View>
                              )} */}
                              </View>
                            </View>
                          </ImageBackground>
                        </TouchableOpacity>
                      );
                    }}
                  />
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      )}
      <View
        style={{
          backgroundColor: '#FFFFFF',
          position: 'absolute',
          width: '100%',
          bottom: 0,
          // opacity: 0.95,
        }}>
        <MainButton
          title={'Consult Me'}
          onPress={async () => {
            // console.log('route?.params?.id', route?.params?.id)
            // const isNotificationPermitted = await requestNotificationPermission();
            // console.log('isNotificationPermitted', isNotificationPermitted)
            // if (!isNotificationPermitted) {
            //   Alert.alert('Please enable notification permission to use this feature');
            //   return;
            // }

            setViewConsultantFormRequest(route?.params?.id)
            // getPriceDetail('open');
          }}
          containerStyle={{
            backgroundColor: COLORS.BG_ONLINE_OFFLINES[2],
            paddingVertical: 10,
            borderRadius: 60,
            marginHorizontal: 24,
            marginTop: 8,
            marginBottom: 16,
          }}
        />
      </View>
      <RBSheet
        ref={reviewsRef}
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
            height: '70%',
            paddingTop: 10,
            // minHeight:200
            // backgroundColor: '#0A0A0A',
          },
        }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginVertical: 16,
            marginHorizontal: 24,
            alignItems: 'center',
          }}>
          <TouchableOpacity
            onPress={() => reviewsRef.current.close()}
            style={{ padding: 5 }}>
            <Image
              source={IMAGES.BACK_ICON}
              resizeMode="contain"
              style={{ width: 22, height: 20 }}
            />
          </TouchableOpacity>
          <Text
            style={{
              fontSize: 16,
              fontFamily: FONTS.FONT_REGULAR,
              color: COLORS.GRAY_29,
              marginLeft: 50,
            }}>
            Ratings and Reviews
          </Text>
          <TouchableOpacity
            onPress={() => setSortModal(true)}
            style={[
              {
                borderWidth: 0.8,
                borderColor: '#CECECE',
                borderRadius: 10,
                backgroundColor: '#FFF',
                flexDirection: 'row',
                alignItems: 'center',
                marginLeft: 12,
                paddingRight: 9,
              },
              styles.boxShadow1,
            ]}>
            <Text
              style={{
                paddingLeft: 13,
                paddingVertical: 6,
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 13,
                color: '#4A4A4A',
              }}>
              Sort by
            </Text>
            <Image
              resizeMode="contain"
              source={IMAGES.FILTER_ICON}
              style={{ height: 11, width: 14, marginLeft: 4, marginTop: 3 }}
            />
          </TouchableOpacity>
        </View>
        <View style={{ borderBottomWidth: 0.7, borderColor: '#4A4A4A' }} />
        <View
          style={{
            flexDirection: 'row',
            marginTop: 14,
            marginHorizontal: 24,
            justifyContent: 'space-between',
          }}>
          <View style={{ alignItems: 'center' }}>
            <Text
              style={{
                fontSize: 40,
                fontFamily: FONTS.FONT_REGULAR,
                color: '#484848',
                marginLeft: -35,
              }}>
              {averageRating ? averageRating?.average : 0}
            </Text>
            <View style={{ marginRight: 25 }}>
              <StarRatingDisplay
                color="#484848"
                starSize={18}
                starStyle={{
                  height: 1,
                  width: 1,
                  marginRight: 24,
                  marginLeft: 0,
                }}
                rating={averageRating?.average}
              />
            </View>
            <View
              style={{ flexDirection: 'row', marginTop: 26, marginLeft: -25 }}>
              <Image
                source={IMAGES.PEOPLE_ICON_REVIEW}
                style={{ height: 16, width: 16 }}
              />
              <Text
                style={{
                  fontSize: 12,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: '#484848',
                  marginLeft: 7,
                }}>
                {totalRating} Total
              </Text>
            </View>
          </View>
          <View
            style={{ width: 2, backgroundColor: '#4A4A4A', borderRadius: 2 }}
          />
          <View style={{ flex: 1 }}>
            {[1, 2, 3, 4, 5].map(item => {
              return (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginLeft: 25,
                    marginBottom: 5,
                  }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontFamily: FONTS.FONT_REGULAR,
                      color: '#484848',
                    }}>
                    {5 - item + 1}
                  </Text>
                  <View
                    style={{
                      width: '100%',
                      height: 8,
                      backgroundColor: '#C4C4C4',
                      borderRadius: 42,
                      marginLeft: 5,
                      overflow: 'hidden',
                    }}>
                    {item == 1 && (
                      <View
                        style={{
                          backgroundColor: '#14B064',
                          width: `${(consultantDetails?.name > 'R' && totalRating) ? 70 : 0}%`,
                          height: 8,
                          borderRadius: 42,
                        }}
                      />
                    )}
                    {item == 2 && (
                      <View
                        style={{
                          backgroundColor: '#14B064',
                          width: `${(consultantDetails?.name > 'R' && totalRating) ? 30 : 0}%`,
                          height: 8,
                          borderRadius: 42,
                        }}
                      />
                    )}
                    {item == 3 && (
                      <View
                        style={{
                          backgroundColor: '#14B064',
                          width: `${totalRating === 0
                            ? 0
                            : averageRatingWithTotal[5 - item]
                              ? (averageRatingWithTotal[5 - item] /
                                totalRating) *
                              100
                              : 0
                            }%`,
                          height: 8,
                          borderRadius: 42,
                        }}
                      />
                    )}
                    {item == 4 && (
                      <View
                        style={{
                          backgroundColor: '#14B064',
                          width: `${totalRating === 0
                            ? 0
                            : averageRatingWithTotal[5 - item]
                              ? (averageRatingWithTotal[5 - item] /
                                totalRating) *
                              100
                              : 0
                            }%`,
                          height: 8,
                          borderRadius: 42,
                        }}
                      />
                    )}
                    {item == 5 && (
                      <View
                        style={{
                          backgroundColor: '#14B064',
                          width: `${totalRating === 0
                            ? 0
                            : averageRatingWithTotal[5 - item]
                              ? (averageRatingWithTotal[5 - item] /
                                totalRating) *
                              100
                              : 0
                            }%`,
                          height: 8,
                          borderRadius: 42,
                        }}
                      />
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
        <View
          style={{
            borderBottomWidth: 0.5,
            marginTop: 20,
            marginBottom: 10,
            borderBottomColor: '#4A4A4A',
          }}
        />
        <FlatList
          ref={reviewsFlatListRef}
          data={ratingFullList}
          showsVerticalScrollIndicator={false}
          keyExtractor={(item, index) => item?._id || `review-${index}`}
          extraData={ratingFullList.length}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={50}
          initialNumToRender={10}
          windowSize={10}
          onScroll={handleScroll}
          onScrollEndDrag={handleScrollEnd}
          onMomentumScrollEnd={handleScrollEnd}
          scrollEventThrottle={100}
          onEndReached={() => {
            checkAndLoadMore();
          }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={() => {
            if (ratingLoadingMore) {
              return (
                <View style={{ paddingVertical: 20, alignItems: 'center', justifyContent: 'center' }}>
                  <ActivityIndicator size="small" color={COLORS.BLACK} />
                </View>
              );
            }
            if (!ratingHasMore && ratingFullList.length > 0) {
              return (
                <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                  <Text style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 14,
                    color: COLORS.GRAY_29
                  }}>
                    No more reviews to load
                  </Text>
                </View>
              );
            }
            return null;
          }}
          renderItem={({ item, index }) => {
            console.log("item=============",item)
            return (
              <View
                style={[
                  styles.container4,
                  { marginTop: 12, marginBottom: 12 }
                ]}>
                <View style={{
                  marginTop: 12,
                  marginRight: 24,
                  paddingVertical: 13,
                  paddingLeft: 14,
                  borderRadius: 12,
                  flexDirection: 'row',
                }}>
                  <Image
                    source={
                      item?.userDetails?.profileImage
                        ? { uri: item?.userDetails?.profileImage }
                        : IMAGES.PROFILE_IMAGE
                    }
                    style={{ height: 45, width: 45, borderRadius: 23 }}
                  />
                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        marginLeft: 12,
                      }}>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_REGULAR,
                          fontSize: 16,
                          color: COLORS.BLACK,
                          fontWeight: "500"
                        }}>
                        {item?.userDetails?.name || `Dear`}
                      </Text>

                    </View>
                    <StarRatingDisplay
                      color="#FFC700"
                      starStyle={{
                        height: 17,
                        width: 0,
                        marginLeft: 14,
                        marginTop: 2,
                      }}
                      rating={item?.rating}
                      starSize={14}

                    />

                  </View>
                  {selected.includes(2) && (
                    <Text
                      style={{
                        color: COLORS.BLACK,
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 12,
                        position: 'absolute',
                        right: 15,
                        top: 16,
                        fontWeight: "500"
                      }}>
                      {dayjs(item?.displayDate).startOf('minutes').fromNow()}
                      {/* {item?.displayDate} */}
                    </Text>
                  )}
                </View>

                <View
                  style={{
                    // flexDirection: 'row',
                    // alignItems: 'center',
                    marginLeft: 14,
                    width: '90%',
                    flex: 1,
                    marginBottom: 12
                    // borderWidth:1
                  }}>
                  <View
                  >
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 14,
                        color: COLORS.BLACK,
                        marginLeft: 8,
                        // width:'90%'
                      }}>
                      {item?.review}
                    </Text>
                    {/* {
                      index <= 25 && (
                    
                    <View
                            style={{
                              marginTop: 8,
                              marginLeft: 8,
                              alignSelf: 'flex-start',
                              backgroundColor: '#FFC700',
                              paddingHorizontal: 10,
                              paddingVertical: 4,
                              borderRadius: 12,
                            }}>
                            <Text
                              style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 11,
                                color: COLORS.BLACK,
                                fontWeight: "600"
                              }}>
                              Most Helpful
                            </Text>
                          </View>
                      )} */}
                  </View>
                </View>
                {item?.reviewReply &&
                  <View
                    style={{
                      // flexDirection: 'row',
                      // alignItems: 'center',
                      marginLeft: 14,
                      width: '90%',
                      flex: 1,
                      backgroundColor: '#F3F3F3',
                      borderRadius: 8,
                      padding: 10,
                      marginBottom: 12
                      // borderWidth:1
                    }}>
                    <View>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_REGULAR,
                          fontSize: 16,
                          color: COLORS.BLACK,
                          marginLeft: 8,
                          fontWeight: "500"
                          // width:'90%'
                        }}>
                        Reply...
                      </Text>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_REGULAR,
                          fontSize: 14,
                          color: COLORS.BLACK,
                          marginTop: 8,
                          marginLeft: 8,
                        }}>
                        {item?.reviewReply?.reply}
                      </Text>
                    </View>
                  </View>}
              </View>
            );
          }}
        />

        <SortModal
          modalcall={sortModal}
          setmodalcall={setSortModal}
          selected={selected}
          setSelected={setSelected}
          onPress={() => getReview({ cond: false })}
        />
      </RBSheet>
      <RBSheet
        ref={sendGiftRef}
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
            // minHeight:200
            // backgroundColor: '#0A0A0A',
          },
        }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginVertical: 16,
            marginHorizontal: 24,
          }}>
          <View style={{ width: 22, height: 20 }} />

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Image
              source={IMAGES.GIFT_ICON}
              style={{ width: 22, height: 22, marginRight: 8 }}
            />
            <Text
              style={{
                fontSize: 20,
                fontFamily: FONTS.FONT_REGULAR,
                color: COLORS.GRAY_29,
              }}>
              Send a Gift
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              sendGiftRef.current.close();
            }}
            style={{ padding: 5 }}>
            <Image
              source={IMAGES.CLOSE_ICON}
              resizeMode="contain"
              style={{ width: 22, height: 20 }}
            />
          </TouchableOpacity>
        </View>
        <View style={{ borderBottomWidth: 0.7, borderColor: '#4A4A4A' }} />
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginHorizontal: 44,
            marginVertical: 17,
          }}>
          <View style={{ alignItems: 'center' }}>
            <Image
              source={{ uri: giftDetails?.icon }}
              style={{ height: 52, width: 52 }}
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 14,
                color: COLORS.GRAY_29,
                marginTop: 12,
              }}>
              {giftDetails?.name}
            </Text>
          </View>
          <View style={{ alignItems: 'center' }}>
            <Image
              source={IMAGES.VEDIC_COIN}
              resizeMode="contain"
              style={{ height: 38, width: 38 }}
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 14,
                color: COLORS.GRAY_29,
                marginTop: 12,
              }}>
              {giftDetails?.price} coins
            </Text>
          </View>
        </View>
        <View style={{ borderBottomWidth: 0.7, borderColor: '#4A4A4A' }} />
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
                sendGiftRef.current.close();
            }}>
            <Image
              source={IMAGES.VEDIC_COIN}
              style={{ height: 20, width: 20 }}
              resizeMode="contain"
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 16,
                color: COLORS.GRAY_29,
                marginLeft: 6,
              }}>
              {Number(availableCoin || 0).toFixed(2)}
            </Text>
            <Image
              source={IMAGES.RIGHT_ICON}
              style={{ height: 12, width: 12, marginLeft: 9, marginTop: 2 }}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>
        <View style={{ borderBottomWidth: 0.7, borderColor: '#4A4A4A' }} />
        <View
          style={{
            marginHorizontal: 25,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 10,
          }}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 12,
              color: COLORS.GRAY_29,
            }}>
            By tapping Unlock, you accept the following Vedic Meet Payments
            terms of service: Terms of Service - Buyer (India), Privacy Notice.
          </Text>
        </View>
        <View
          style={{
            marginHorizontal: 25,
            marginTop: 10,
            marginBottom: 15,
            flexDirection: 'row',
          }}>
          <MainButton
            onPress={() => {
              sendGiftRef.current.close();
              navigation.navigate(NAVIGATION_KEYS.MY_WALLET_SCREEN);
            }}
            title={'Recharge'}
            containerStyle={{ borderRadius: 25, flex: 1 }}
          />

          <MainButton
            onPress={() => {
              FormSuccess();
              if (availableCoin < giftDetails?.price) {
                sendGiftRef.current.close();
                setSendGiftModal(true)
              } else {
                sendGiftRef.current.close();
                deductBalance({
                  reason: giftDetails?.name,
                  amount: giftDetails?.price,
                  consultantId: consultantDetails?._id,
                  giftId: giftDetails?.giftId,
                  meta: giftDetails?.meta
                });
              }
            }}
            title={'Send'}
            containerStyle={{ borderRadius: 25, flex: 1, marginLeft: 20 }}
          />
        </View>
      </RBSheet>
      <RBSheet
        ref={consultMeRef}
        onClose={() => {
          setCouponCode('');
          setIsapply(false);
        }}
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
              source={{ uri: consultantDetails?.profileImage }}
            />
            <View style={{ justifyContent: 'space-between', marginLeft: 12 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 16,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: COLORS.GRAY_29,
                  maxWidth: '90%',
                }}>
                {consultantDetails?.name}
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
                {availableCoin}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                consultMeRef.current.close();
              }}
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
            {
              id: 1,
              Image: ChatSVG,
              title: 'Chat',
              isActive: consultantDetails['isChatLive'],
              isOnCall: priceData?.['isConsOnline'] || false,
            },
            {
              id: 2,
              Image: CallSVG,
              title: 'Call',
              isActive: consultantDetails['isCallLive'],
              isOnCall: priceData?.['isConsOnline'] || false,
            },
            // {
            //   id: 3,
            //   Image: VideoCallSVG,
            //   title: 'Video Call',
            //   isActive: consultantDetails['isVideoLive'],
            //   isOnCall: priceData?.['isConsOnline'] || false,
            // },
          ]?.map((item, index) => {
            const SVGImg = item.Image;
            const _activeColorState = !item.isActive
              ? COLORS.BG_ONLINE_OFFLINES[0]
              : item.isActive && item.isOnCall
                ? COLORS.BG_ONLINE_OFFLINES[2]
                : COLORS.BG_ONLINE_OFFLINES[1];
            return (
              <TouchableOpacity
                onPress={() => {
                  consultMeRef.current.close();
                  navigation.navigate(NAVIGATION_KEYS.CONSULT_ME_FORM, {
                    consultantDetails,
                    priceData,
                    title: item?.title,
                    mediaData: route?.params?.mediaData,
                    availableTime: consultantDetails?.consAvailable
                  });

                  if (consultantDetails?.isFake) {
                    openFakeAstrologerModal();
                    return;
                  }

                  // if (!item.isActive) {
                  //   openBS1(item);
                  //   return;
                  // }
                  // if(isapply){
                  //   openBS2(item);
                  //   return;
                  // }
                  checkPermissionForCall(item);
                }}
                key={index}
                style={[
                  styles.container5,
                  {
                    borderWidth: 1,
                    borderColor: _activeColorState,
                  },
                ]}>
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
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}>
                    {/* <Image
                      source={item?.image}
                      style={{ height: 30, width: 24 }}
                      resizeMode="contain"
                    /> */}
                    <SVGImg c={_activeColorState} />
                    <View style={{ flexDirection: 'row' }}>
                      <Text
                        style={{
                          marginLeft: 11,
                          fontSize: 16,
                          fontFamily: FONTS.FONT_REGULAR,
                          color: _activeColorState,
                          minWidth: 100,
                        }}>
                        {item?.title}
                      </Text>
                      {item?.isOnCall && item.isActive && (
                        <Text
                          style={{
                            backgroundColor: COLORS.PRIMARY_COLOR,
                            color: COLORS.WHITE,
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            borderRadius: 4,
                          }}>
                          Busy
                        </Text>
                      )}
                      {/* {item.isActive && <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 11, }}>
                        <CountdownTimer
                          initialTime={300}
                        />
                      </View>} */}
                    </View>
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
            onChangeText={it => setCouponCode(it)}
            maxLength={20}
            onFocus={() => setIsapply(false)}
          />
          <MainButton
            title={isapply ? 'Applied' : 'Apply'}
            onPress={() => getPriceDetail('apply')}
            containerStyle={{
              borderRadius: 6,
              paddingTop: 6,
              paddingBottom: 5,
              paddingLeft: 18,
              paddingRight: 19,
              marginVertical: 10,
              backgroundColor: isapply ? 'grey' : COLORS.PRIMARY_COLOR,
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
              marginHorizontal: 24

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
          By "Continuing" this, you are accepting the Vedic Meet's terms &
          conditions and privacy policy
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

      <RBSheet
        ref={feedBackRef}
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
        <View style={{}}>
          <View style={{ marginHorizontal: 24, marginTop: 15 }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 20,
                color: '#4A4A4A',
              }}>
              Rate your experience
            </Text>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 12,
                color: '#4A4A4A',
                marginTop: 7,
              }}>
              Rate your experience
            </Text>

            <View
              style={{ flexDirection: 'row', marginTop: 24, marginLeft: -12 }}>
              {[1, 2, 3, 4, 5].map(it => {
                return (
                  <TouchableOpacity onPress={() => setStar(it)} style={{}}>
                    {it <= star ? (
                      <Image
                        source={IMAGES.FEEDBACK_STAR_RED}
                        style={{ height: 32, width: 32, marginLeft: 12 }}
                        resizeMode="contain"
                      />
                    ) : (
                      <Image
                        source={IMAGES.FEEDBACK_STAR}
                        style={{ height: 32, width: 32, marginLeft: 12 }}
                        resizeMode="contain"
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View
            style={{ height: 1, backgroundColor: '#D9D9D9', marginTop: 26 }}
          />

          <View style={{ marginHorizontal: 24 }}>
            <View style={{ marginTop: 20, flexDirection: 'row' }}>
              {prefilledReview.map(it => {
                return (
                  <TouchableOpacity
                    style={{
                      borderWidth: 0.5,
                      borderColor:
                        predefined !== it?.review ? '#0A0A0A' : '#FFFFFF',
                      borderRadius: 32,
                      paddingHorizontal: 19,
                      backgroundColor:
                        predefined !== it?.review ? '#FFF' : '#CD2F38',
                      marginRight: 10,
                    }}
                    onPress={() => {
                      if (predefined === it?.review) {
                        setPredefined('');
                        setReview('');
                      } else {
                        setPredefined(it?.review);
                        setReview(it?.review);
                      }
                    }}>
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 12,
                        color:
                          predefined !== it?.review ? '#4A4A4A' : '#FFFFFF',
                        paddingVertical: 6,
                        textAlign: 'center',
                      }}>
                      {it?.review}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              style={{
                borderWidth: 0.5,
                borderColor: '#4A4A4A',
                backgroundColor: '#FFFFFF',
                borderRadius: 12,
                height: 200,
                marginTop: 27,
                textAlignVertical: 'top',
                paddingLeft: 20,
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 16,
                color: COLORS.GRAY_29,
              }}
              value={review}
              onChangeText={setReview}
              multiline={true}
              placeholder="Enter your review"
              placeholderTextColor="#000"
            />
          </View>
        </View>
        <View style={{ backgroundColor: '#F8F8F880', paddingTop: 6 }}>
          <MainButton
            onPress={() => {
              submitFeedback();
              // setmodalcall(true);
            }}
            title={'Submit'}
            containerStyle={{ borderRadius: 37, marginHorizontal: 24 }}
          />
        </View>
      </RBSheet>

      <Modal
        animationType="slide"
        transparent={true}
        visible={leaveAmessagemodalcall}>
        <TouchableWithoutFeedback
          onPress={() => {
            setleaveAmessagemodalcall(false);
          }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              backgroundColor: '#4A4A4A30',
            }}>
            <View style={styles.leaveAmessagemodalView}>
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
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 16,
                    marginTop: 17,
                    marginLeft: responsiveWidth(4),
                    lineHeight: 19,
                  }}>
                  Leave a message for consultant
                </Text>
                <TouchableOpacity
                  style={{ marginTop: 16 }}
                  onPress={() => {
                    setleaveAmessagemodalcall(false);
                  }}>
                  <Image
                    source={IMAGES.CLOSE_ICON}
                    style={{ width: 18, height: 18 }}
                  />
                </TouchableOpacity>
              </View>

              <View
                style={{ height: 1, backgroundColor: '#4A4A4A80', marginTop: 10 }}
              />

              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: '#4A4A4A',
                  marginTop: 27,
                  marginHorizontal: 30,
                  marginBottom: 20,
                  textAlign: 'center',
                }}>
                This feature is available to only those users who have taken a
                paid session with the consultant.
              </Text>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <ImagePreview
        openModal={modal && !isVideo}
        imageUrl={imageUrl}
        onClose={() => setModal(false)}
      />

      {/* Gallery Modal */}
      <Modal
        animationType="slide"
        transparent={false}
        visible={galleryModal}
        onRequestClose={closeGalleryModal}
      >
        <View style={{
          flex: 1,
          backgroundColor: '#000',
        }}>
          {/* Header with close button and counter */}
          <View style={{
            position: 'absolute',
            top: 50,
            left: 0,
            right: 0,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 20,
            zIndex: 10,
          }}>
            <TouchableOpacity
              onPress={closeGalleryModal}
              style={{
                backgroundColor: 'rgba(0,0,0,0.5)',
                borderRadius: 20,
                padding: 10,
              }}>
              <Image
                source={IMAGES.CLOSE_ICON}
                style={{ width: 20, height: 20, tintColor: '#fff' }}
              />
            </TouchableOpacity>

            <Text style={{
              color: '#fff',
              fontSize: 16,
              fontFamily: FONTS.FONT_REGULAR,
            }}>
              {currentGalleryIndex + 1} / {galleryItems.length}
            </Text>

            <View style={{ width: 40 }} />
          </View>

          {/* Gallery FlatList */}
          <FlatList
            data={galleryItems}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) => `${item.galleryImage}-${index}`}
            initialScrollIndex={currentGalleryIndex}
            getItemLayout={(data, index) => ({
              length: Dimensions.get('window').width,
              offset: Dimensions.get('window').width * index,
              index,
            })}
            renderItem={({ item, index }) => (
              <View style={{
                width: Dimensions.get('window').width,
                height: Dimensions.get('window').height,
                justifyContent: 'center',
                alignItems: 'center',
                paddingTop: 100,
                paddingBottom: 100,
              }}>
                {item?.imageType === 'image' ? (
                  <FastImage
                    source={{ uri: item?.galleryImage }}
                    style={{
                      width: '100%',
                      height: '100%',
                    }}
                    resizeMode="contain"
                    priority="high"
                    cache="force-cache"
                  />
                ) : (
                  <View style={{
                    width: '100%',
                    height: '100%',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}>
                    <Video
                      ref={videoRef}
                      source={{ uri: item?.galleryImage }}
                      style={{
                        width: '100%',
                        height: '100%',
                      }}
                      resizeMode="contain"
                      paused={!isVideoPlaying}
                      onLoad={() => {
                        setIsVideoLoading(false);
                      }}
                      onError={(error) => {
                        console.log('Video error:', error);
                        setVideoError(true);
                        setIsVideoLoading(false);
                      }}
                      onEnd={() => {
                        setIsVideoPlaying(false);
                      }}
                    />

                    {/* Video play/pause overlay */}
                    <TouchableOpacity
                      style={{
                        position: 'absolute',
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        borderRadius: 30,
                        padding: 15,
                      }}
                      onPress={() => {
                        setIsVideoPlaying(!isVideoPlaying);
                      }}>
                      <Image
                        source={isVideoPlaying ? IMAGES.PAUSE_WHITE_ICON : IMAGES.PLAY_WHITE_ICON}
                        style={{ width: 30, height: 30, tintColor: '#fff' }}
                      />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
            onMomentumScrollEnd={(event) => {
              const contentOffset = event.nativeEvent.contentOffset;
              const viewSize = event.nativeEvent.layoutMeasurement;
              const pageNum = Math.floor(contentOffset.x / viewSize.width);
              setCurrentGalleryIndex(pageNum);

              // Reset video states when changing items
              if (galleryItems[pageNum]?.imageType === 'video') {
                setIsVideoPlaying(false);
                setIsVideoLoading(true);
                setVideoError(false);
              }
            }}
            onScrollBeginDrag={() => {
              // Pause video when user starts scrolling
              if (isVideoPlaying) {
                setIsVideoPlaying(false);
              }
            }}
            scrollEventThrottle={16}
            decelerationRate="fast"
            snapToInterval={Dimensions.get('window').width}
            snapToAlignment="center"
            removeClippedSubviews={true}
            maxToRenderPerBatch={3}
            windowSize={5}
            initialNumToRender={3}
          />

          {/* Swipe indicator */}
          {galleryItems.length > 1 && (
            <View style={{
              position: 'absolute',
              bottom: 50,
              left: 0,
              right: 0,
              alignItems: 'center',
            }}>
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                fontSize: 12,
                fontFamily: FONTS.FONT_REGULAR,
                marginBottom: 10,
              }}>
                Swipe left/right to navigate
              </Text>

              {/* Dots indicator */}
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
              }}>
                {galleryItems.map((_, index) => (
                  <View
                    key={index}
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: index === currentGalleryIndex ? '#fff' : 'rgba(255,255,255,0.3)',
                      marginHorizontal: 4,
                    }}
                  />
                ))}
              </View>
            </View>
          )}

        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modal && isVideo}
        onRequestClose={handleModalClose}
      >
        <View style={{
          flex: 1,
          backgroundColor: '#000000',
        }}>
          {/* Header */}
          <View style={{
            position: 'absolute',
            top: 50,
            left: 0,
            right: 0,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 20,
            zIndex: 1000,
          }}>
            <Text style={{
              color: '#fff',
              fontSize: 18,
              fontFamily: FONTS.FONT_REGULAR,
              fontWeight: '600',
            }}>
              Video Preview
            </Text>

            <TouchableOpacity
              onPress={handleModalClose}
              style={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                borderRadius: 20,
                padding: 10,
              }}
            >
              <Image
                source={IMAGES.CLOSE_ICON}
                style={{ width: 20, height: 20, tintColor: '#fff' }}
              />
            </TouchableOpacity>
          </View>

          {/* Video FlatList */}
          {isVideo && (
            <FlatList
              data={[{ uri: videoUrl, id: 'single-video', title: 'Video Preview' }]}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id}
              getItemLayout={(data, index) => ({
                length: Dimensions.get('window').width,
                offset: Dimensions.get('window').width * index,
                index,
              })}
              renderItem={({ item, index }) => (
                <View style={{
                  width: Dimensions.get('window').width,
                  height: Dimensions.get('window').height,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                  <Video
                    ref={videoRef}
                    source={{ uri: item.uri }}
                    style={{
                      width: '90%',
                      height: '80%',
                      backgroundColor: '#000',
                      borderRadius: 12,
                    }}
                    resizeMode="contain"
                    paused={!isVideoPlaying}
                    onLoad={(data) => {
                      console.log('Video loaded successfully', data);
                      setIsVideoLoading(false);
                      // Auto-play the video when it loads
                      setTimeout(() => {
                        handleVideoPlay();
                      }, 500);
                    }}
                    onLoadStart={() => {
                      console.log('Video loading started');
                      setIsVideoLoading(true);
                    }}
                    onError={(error) => {
                      console.log('Video error:', error);
                      setIsVideoLoading(false);
                      setVideoError(true);
                    }}
                    onEnd={() => {
                      console.log('Video ended');
                      setIsVideoPlaying(false);
                    }}
                    onPlay={() => {
                      console.log('Video started playing');
                    }}
                    onPause={() => {
                      console.log('Video paused');
                    }}
                    onProgress={(data) => {
                      console.log('Video progress:', data);
                    }}
                    repeat={false}
                    controls={false}
                    ignoreSilentSwitch="ignore"
                    playInBackground={false}
                    playWhenInactive={false}
                  />

                  {/* Play/Pause Overlay */}
                  <TouchableOpacity
                    onPress={() => {
                      if (isVideoPlaying) {
                        handleVideoPause();
                      } else {
                        handleVideoPlay();
                      }
                    }}
                    style={{
                      position: 'absolute',
                      top: '10%',
                      left: '5%',
                      right: '5%',
                      bottom: '10%',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    {!isVideoPlaying && (
                      <View style={{
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        borderRadius: 30,
                        padding: 15,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                        <Image
                          source={IMAGES.PLAY_WHITE_ICON}
                          style={{ width: 30, height: 30, tintColor: '#fff' }}
                        />
                      </View>
                    )}
                  </TouchableOpacity>

                  {/* Loading Indicator */}
                  {isVideoLoading && (
                    <View style={{
                      position: 'absolute',
                      top: '10%',
                      left: '5%',
                      right: '5%',
                      bottom: '10%',
                      justifyContent: 'center',
                      alignItems: 'center',
                      backgroundColor: 'rgba(0,0,0,0.5)',
                      borderRadius: 12,
                    }}>
                      <ActivityIndicator size="large" color="#fff" />
                    </View>
                  )}

                  {/* Error State */}
                  {videoError && (
                    <View style={{
                      position: 'absolute',
                      top: '10%',
                      left: '5%',
                      right: '5%',
                      bottom: '10%',
                      justifyContent: 'center',
                      alignItems: 'center',
                      backgroundColor: 'rgba(0,0,0,0.8)',
                      borderRadius: 12,
                    }}>
                      <Text style={{
                        color: '#fff',
                        fontSize: 16,
                        fontFamily: FONTS.FONT_REGULAR,
                        textAlign: 'center',
                        marginBottom: 20,
                      }}>
                        Failed to load video
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          setVideoError(false);
                          setIsVideoLoading(true);
                          if (videoRef.current) {
                            videoRef.current.seek(0);
                          }
                        }}
                        style={{
                          backgroundColor: '#fff',
                          paddingHorizontal: 20,
                          paddingVertical: 10,
                          borderRadius: 8,
                        }}
                      >
                        <Text style={{
                          color: '#000',
                          fontSize: 14,
                          fontFamily: FONTS.FONT_REGULAR,
                        }}>
                          Retry
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
              onMomentumScrollEnd={(event) => {
                // Handle scroll end if you have multiple videos
                const contentOffset = event.nativeEvent.contentOffset;
                const viewSize = event.nativeEvent.layoutMeasurement;
                const pageNum = Math.floor(contentOffset.x / viewSize.width);
                console.log('Current video page:', pageNum);

                // Reset video states when changing videos
                if (pageNum !== 0) {
                  setIsVideoPlaying(false);
                  setIsVideoLoading(true);
                  setVideoError(false);
                }
              }}
              onScrollBeginDrag={() => {
                // Pause video when user starts scrolling
                if (isVideoPlaying) {
                  handleVideoPause();
                }
              }}
              scrollEventThrottle={16}
            />
          )}

          {/* Video Counter */}
          <View style={{
            position: 'absolute',
            bottom: 50,
            left: 0,
            right: 0,
            alignItems: 'center',
            zIndex: 1000,
          }}>
            <View style={{
              backgroundColor: 'rgba(0,0,0,0.7)',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 15,
            }}>
              <Text style={{
                color: '#fff',
                fontSize: 12,
                fontFamily: FONTS.FONT_REGULAR,
              }}>
                1 / 1
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      <RBSheet
        ref={BookSessionRef}
        onClose={() => { }}
        closeOnDragDown={false}
        closeOnPressMask={true}
        height={height * 0.80}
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
            height: height * 0.80,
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
              onPress={() => BookSessionRef.current.close()}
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
                Fixed Session
              </Text>
            </View>
          </View>

          {/* Minutes Options */}
          <AvailableSessions
            slotStart={slotStart}
            selectedDuration={selectedDuration}
            setSelectedDuration={setSelectedDuration}
            setSelectedTime={setSelectedTime}
            selectedTime={selectedTime}
            bookedSession={bookedSession}
          />
          <View
            style={{
              marginHorizontal: 24,
              marginBottom: 10,
              marginTop: 10,
              borderRadius: 8,
              paddingVertical: 8,
              paddingHorizontal: 14,
              minHeight: 40,
            }}
          >
            {(() => {
              const originalPrice = consultantDetails?.price * selectedDuration;
              let discount = 0;
              if (selectedDuration === 15) {
                discount = 0.20;
              } else if (selectedDuration === 30) {
                discount = 0.15;
              } else if (selectedDuration === 60) {
                discount = 0.10;
              }
              const discountedPrice = (originalPrice * (1 - discount)).toFixed(2);
              return (
                <>

                  <Text style={{ fontSize: 12, color: '#A0A0A0', marginRight: 8, marginBottom: 10 }}>
                    <Text style={{ fontWeight: 'bold' }}>NOTE: </Text>
                    <Text style={{ fontSize: 12, color: '#A0A0A0', fontWeight: '400' }}>
                      {' '} {Math.ceil(discountedPrice)} coins will be deducted on session book. if this session doesn't get booked, the amount will be refunded.
                    </Text>
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                    <Text
                      style={{
                        fontSize: 14,
                        color: '#A0A0A0',
                        textDecorationLine: 'line-through',
                        marginRight: 8,
                      }}
                    >
                      {Math.ceil(originalPrice)}
                    </Text>
                    <Text
                      style={{
                        fontSize: 15,
                        color: COLORS.BG_ONLINE_OFFLINES[2],
                        fontWeight: '700',
                        marginRight: 8,
                      }}
                    >
                      {Math.ceil(discountedPrice)} Coins
                    </Text>
                    {discount > 0 && (
                      <View
                        style={{
                          backgroundColor: '#FFEAEA',
                          borderRadius: 12,
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          marginLeft: 2,
                          alignSelf: 'center',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            color: '#C92F38',
                            fontWeight: '700',
                          }}
                        >
                          {discount * 100}% Off
                        </Text>
                      </View>
                    )}
                  </View>
                </>
              );
            })()}
          </View>
          <MainButton
            title="Book Session"
            disabled={selectedTime === null}
            onPress={() => {
              bookSessionHandler();
            }}
            containerStyle={{
              backgroundColor: COLORS.BG_ONLINE_OFFLINES[2],
              paddingVertical: 10,
              borderRadius: 60,
              marginHorizontal: 24,
            }}
          />
        </View>

      </RBSheet>
    </>
  );
};

export default ConsultantDetailPage;

const styles = StyleSheet.create({
  container: {
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: '#BCBCBC',
    backgroundColor: '#FFF',
    ...Platform.select({
      ios: {
        shadowColor: '#F3F3F3',
        shadowOffset: { width: -1, height: 1 },
        shadowOpacity: 0.5,
        shadowRadius: 5,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  container2: {
    borderRadius: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(74, 74, 74, 0.50)',
    backgroundColor: '#FFF',
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.10)',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 5,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  container3: {
    borderRadius: 18,
    borderWidth: 0.5,
    borderColor: '#4A4A4A',
    backgroundColor: '#FFF',
    // ...Platform.select({
    //   ios: {
    //     shadowColor: 'rgba(177, 177, 177, 0.14)',
    //     shadowOffset: {width: -1, height: 1},
    //     shadowOpacity: 1,
    //     shadowRadius: 4,
    //   },
    //   android: {
    //     elevation: 4,
    //   },
    // }),
  },
  container4: {
    borderRadius: 12,
    backgroundColor: '#FFF',
    ...Platform.select({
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

  modalView: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    // height: Platform.OS==="android"? 290:285,
    width: '90%',
    paddingBottom: 10,
  },
  container5: {
    overflow: 'hidden',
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

  GiftmodalView: {
    width: '88%',
    paddingBottom: 25,
  },
  leaveAmessagemodalView: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    height: Platform.OS === 'android' ? 160 : 165,
    width: '90%',
  },
  faqContainer: {
    backgroundColor: COLORS.WHITE,
    marginHorizontal: 24,
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E2E2',
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  faqQuestion: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
    color: COLORS.BLACK,
    flex: 1,
    marginRight: 16,
  },
  arrowIcon: {
    width: 10,
    height: 10,
    tintColor: COLORS.BLACK,
  },
  faqAnswer: {
    padding: 16,
    paddingTop: 0,
    backgroundColor: '#F8F8F8',
  },
  answerText: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 14,
    color: COLORS.GRAY_29,
    lineHeight: 20,
  },
  gridContainer: {
    padding: 10,


  },
  timeSlotContainer: {
    flex: 1,
    margin: 5,
    paddingTop: 12,
    backgroundColor: '#F8F8F8',
    borderRadius: 8,
    overflow: 'hidden'
  },
  timeSlotText: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 14,
    color: COLORS.GRAY_29,
    textAlign: 'center',
    paddingBottom: 4
  },
  selectedTimeSlot: {
    backgroundColor: "#c92f38",
  },
  bookedTimeSlot: {
    backgroundColor: '#E0E0E0',
    opacity: 0.6,
  },
  durationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 10,
    marginBottom: 10,
  },
  durationButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F8F8F8',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  selectedDurationButton: {
    backgroundColor: "#c92f38",
    borderColor: "#c92f38",
  },
  durationButtonText: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 14,
    color: COLORS.GRAY_29,
  },
  selectedDurationButtonText: {
    color: '#FFFFFF',
  },
  timeSlotListContainer: {
    flex: 1
  },
});



export const AvailableSessions = ({
  onDurationChange = () => { },
  selectedDuration,
  setSelectedDuration,
  setSelectedTime,
  selectedTime,
  slotStart,
  bookedSession = []
}) => {

  const generateTimeSlots = (duration) => {
    const slots = [];
    const now = new Date();

    // Get current hour and minute
    let currentHour = now.getHours();
    let currentMinute = now.getMinutes();

    // Find the next closest slot time (rounded up to the next duration)
    let remainder = currentMinute % duration;
    let startMinute = remainder === 0 ? currentMinute : currentMinute + (duration - remainder);

    // If rounding up minutes goes to next hour
    if (startMinute >= 60) {
      currentHour += Math.floor(startMinute / 60);
      startMinute = startMinute % 60;
    }

    // Start from the next available slot
    let startTimeMinutes = currentHour * 60 + startMinute;

    // Generate slots for the next 24 hours (today and tomorrow)
    const totalMinutes = 24 * 60;
    for (let i = startTimeMinutes; i < startTimeMinutes + totalMinutes; i += duration) {
      const slotMinutes = i % totalMinutes;
      const slotDayOffset = Math.floor(i / totalMinutes);

      const startHour = Math.floor(slotMinutes / 60);
      const startMin = slotMinutes % 60;
      const endMinutes = slotMinutes + duration;
      const endHour = Math.floor(endMinutes / 60);
      const endMin = endMinutes % 60;

      const startTime = `${String(startHour).padStart(2, '0')}:${String(startMin).padStart(2, '0')}`;
      const endTime = `${String(endHour).padStart(2, '0')}:${String(endMin).padStart(2, '0')}`;

      let day = slotDayOffset === 0 ? "today" : "tomorrow";

      slots.push({
        time: `${startTime} - ${endTime}`,
        day: day
      });
    }

    return slots;
  };

  const timeSlots = generateTimeSlots(selectedDuration);

  // Function to convert time string (HH:MM) to minutes
  const timeToMinutes = (timeStr) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  };

  // Function to check if a slot is booked
  const isSlotBooked = (slotStartTime, slotDuration, slotDay) => {
    // Only check today's slots since bookedSession is filtered for today
    if (slotDay !== 'today') {
      return false;
    }

    const slotStartMinutes = timeToMinutes(slotStartTime);
    const slotEndMinutes = slotStartMinutes + slotDuration;

    return bookedSession.some(session => {
      if (!session.startTime || !session.timeTo) {
        return false;
      }

      const bookedStartMinutes = timeToMinutes(session.startTime);
      const bookedEndMinutes = timeToMinutes(session.timeTo);

      // Check if slots overlap: slot starts before booked ends AND slot ends after booked starts
      return slotStartMinutes < bookedEndMinutes && slotEndMinutes > bookedStartMinutes;
    });
  };

  const renderDurationButton = (duration) => {
    const isSelected = duration === selectedDuration;
    return (
      <TouchableOpacity
        onPress={() => {
          setSelectedDuration(duration);
          onDurationChange(duration); // Call the callback when duration changes
          setSelectedTime(null);
        }}
        style={[
          styles.durationButton,
          isSelected && styles.selectedDurationButton
        ]}
      >
        <Text style={[
          styles.durationButtonText,
          isSelected && styles.selectedDurationButtonText
        ]}>
          {duration} Minutes
        </Text>
      </TouchableOpacity>
    );
  };

  const renderTimeSlot = ({ item, index }) => {
    const match = item.time.match(/^(\d{2}:\d{2})/);
    const startTime = match ? match[1] : null;
    const isSelected = startTime === slotStart;
    const isBooked = isSlotBooked(startTime, selectedDuration, item.day);
    const isDisabled = isSelected || isBooked;

    return (
      <TouchableOpacity
        onPress={() => {
          if (!isDisabled) {
            // selectSlot(startTime);
            setSelectedTime(startTime);
          }
        }}
        style={[
          styles.timeSlotContainer,
          isSelected && styles.selectedTimeSlot,
          selectedTime === startTime && styles.selectedTimeSlot,
          isBooked && styles.bookedTimeSlot
        ]}
        disabled={isDisabled}
      >
        <Text style={[
          styles.timeSlotText,
          selectedTime === startTime && { color: COLORS.WHITE },
          isBooked && { color: '#999', textDecorationLine: 'line-through' },
          { textAlign: 'center' }
        ]}>{item.time}</Text>
        <Text style={{
          textAlign: 'center', textTransform: 'capitalize', fontSize: 10, color: '#fff', backgroundColor: '#4CAF50', paddingVertical: 4,
          ...(selectedTime === startTime ? { backgroundColor: "#c92f38", color: '#fff' } : {}),
          ...(isBooked ? { backgroundColor: '#9E9E9E', color: '#fff' } : {})
        }}>{isBooked ? 'Booked' : item.day}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.durationContainer}>
        {renderDurationButton(15)}
        {renderDurationButton(30)}
        {/* {renderDurationButton(45)} */}
        {renderDurationButton(60)}
      </View>
      <View
        style={{
          backgroundColor: '#FFF8E1',
          borderRadius: 10,
          padding: 14,
          marginHorizontal: 16,
          marginVertical: 10,
          borderWidth: 1,
          borderColor: '#FFD54F',
          flexDirection: 'row',
          alignItems: 'flex-start',
        }}
      >
        <Text style={{ fontWeight: 'bold', color: '#FFA000', marginRight: 8 }}>Info:</Text>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Text style={{ color: '#6D4C00', fontSize: 14, marginBottom: 4 }}>
            Save more with longer consultations:
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginRight: 12,
              marginBottom: 2,
            }}>
              <View style={{
                width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFF3E0',
                borderWidth: 1, borderColor: '#FFD54F', alignItems: 'center', justifyContent: 'center', marginRight: 5
              }}>
                <Text style={{ fontWeight: 'bold', color: '#FFA000', fontSize: 12 }}>15</Text>
              </View>
              <Text style={{ color: '#6D4C00', fontSize: 13 }}>
                min <Text style={{ fontWeight: 'bold', color: '#388E3C' }}>20% OFF</Text>
              </Text>
            </View>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginRight: 12,
              marginBottom: 2,
            }}>
              <View style={{
                width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFF3E0',
                borderWidth: 1, borderColor: '#FFD54F', alignItems: 'center', justifyContent: 'center', marginRight: 5
              }}>
                <Text style={{ fontWeight: 'bold', color: '#FFA000', fontSize: 12 }}>30</Text>
              </View>
              <Text style={{ color: '#6D4C00', fontSize: 13 }}>
                min <Text style={{ fontWeight: 'bold', color: '#388E3C' }}>15% OFF</Text>
              </Text>
            </View>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginRight: 0,
              marginBottom: 2,
              marginTop: 12
            }}>
              <View style={{
                width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFF3E0',
                borderWidth: 1, borderColor: '#FFD54F', alignItems: 'center', justifyContent: 'center', marginRight: 5
              }}>
                <Text style={{ fontWeight: 'bold', color: '#FFA000', fontSize: 12 }}>60</Text>
              </View>
              <Text style={{ color: '#6D4C00', fontSize: 13 }}>
                min <Text style={{ fontWeight: 'bold', color: '#388E3C' }}>10% OFF</Text>
              </Text>
            </View>
          </View>
          <Text style={{ color: '#8D6E63', fontSize: 13, marginTop: 4 }}>
            Select a time slot and duration to see your final price.
          </Text>
        </View>
      </View>
      <View style={styles.timeSlotListContainer}>
        <FlatList
          data={timeSlots}
          renderItem={renderTimeSlot}
          keyExtractor={(item, index) => index.toString()}
          numColumns={3}
          contentContainerStyle={styles.gridContainer}
          showsVerticalScrollIndicator={true}
        />
      </View>
    </View>
  );
}