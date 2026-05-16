import React, {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import FONTS from '../../../constants/Fonts';
import { calculateHeight, calculateWidth } from '../../../constants/Dimensions';
import ReviewFillPin from '../../../assets/icons/ReviewFillPin.svg';
import ReviewFlag from '../../../assets/icons/ReviewFlag.svg';
import FastImage from 'react-native-fast-image';
import ReviewEmptyPin from '../../../assets/icons/ReviewEmptyPin.svg';
import Modal from 'react-native-modal';
import Button from '../../../components/Button';
import dayjs from 'dayjs';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import PinnedReview from '../../../assets/icons/PinnedReview.svg';
import RedFlag from '../../../assets/icons/RedFlag.svg';
import { ENDPOINTS, _get, _post, _put } from '../../../constants/Networking';
import ErrorToast from '../../../components/ErrorToast';
import Toast from 'react-native-toast-message';
import { useAnalytics } from '../../../hooks/useAnalytics';
import SimpleWrapper from '../../../components/simple-wrapper';
import { FullStarIcon } from '../../../assets/icons';
import { API_URL } from '../../../utils/constants';
import { _appScreens } from '../../_names';
import { navigate } from '../../_index';

const ReviewContainer = () => {
  const { logEvent } = useAnalytics('ReviewContainer');

  const navigation = useNavigation();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [filter, setFilter] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [missedCall, setMissedCall] = useState(0);
  const [offline, setoffline] = useState(0);
  const [modalVisible, setModalVisible] = useState({
    state: false,
    name: '',
    id: '',
  });
  const [reviewDetail, setReviewDetail] = useState("");
  const [reviewPercentage, setReviewPercentage] = useState(["0%", "0%", "0%", "0%", "0%"])
  const [flagCount, setFlagCount] = useState(0);
  const [onlyFlagCount, setOnlyFlagCount] = useState(0);
  const isFocused = useIsFocused();
  const balanceData = [
    [
      'Flagged Reviews\t\t' +
      (Platform.OS == 'android' ? '\t\t' : '') +
      '(Excluding PO)',
      onlyFlagCount,
    ],
    ['Offline Session', `${offline}`],
    ['Missed call and chat', `${missedCall}`],
    ['Used Balance', `${totalReviews}/60`],
  ];
  const rating = 4.5;
  const floorRating = Math.floor(rating);

  const fetchReviews = async (page, rating, cond) => {
    console.log("bcsbcsb", cond)
    if (page === 1) {
      setLoading(true);
    }
    const suffix = rating ? 6 - rating : filter;
    const url =
      API_URL +
      ENDPOINTS.mainStack.fetchReviews +
      '?filter=' +
      suffix +
      '&page=' +
      page;
    try {
      const response = await _get(url);
      const responseData = response?.data || response;
      console.log("responseData===>", responseData)
      setTotalReviews(responseData.result.flags?.totalUsed || 0);
      setMissedCall(responseData.result.flags?.missedCallCount || 0);
      setoffline(responseData?.result?.flags?.offlineSessionCount || 0);
      console.log("responseDataiiiiiiiii===>", responseData?.result?.list)
      console.log("responseData.codetotal===>", responseData.result.total)
      console.log("responseData.codemissed===>", responseData.result.totalUsed)
      if (responseData.code == 200) {
        const newData = responseData.result.list || [];
        const totalItems = responseData.result.total || 0;
        const itemsPerPage = 10;
        
        // Calculate if there are more pages
        const totalPages = Math.ceil(totalItems / itemsPerPage);
        const hasMorePages = page < totalPages;
        
        setHasMore(hasMorePages);
        
        if (cond || page === 1) {
          setData(newData);
        } else {
          setData(prevData => [...prevData, ...newData]);
        }
        setFlagCount(responseData.result.totalFlagCount);
        setOnlyFlagCount(responseData.result.flagCount);
      }
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };
  const reviewDetails = async () => {
    const url =
      API_URL +
      ENDPOINTS.mainStack.fetchReviewDetails;
    try {
      const response = await _get(url);
      console.log("response from tsx==>", response)
      if (response.code == 200) {
        setReviewDetail(response?.result);
        const defaultRatings = [1, 2, 3, 4, 5];

        // Map over the default ratings and calculate percentages or return 0% if no data for that rating
        const percentages = defaultRatings.map(rating => {
          const foundRating = response?.result.ratingCounts.find(item => item.ratings.rating === rating);

          if (foundRating) {
            const percentage = (foundRating.ratings.count / foundRating.totalCount) * 100;
            return `${Math.round(percentage)}%`; // Calculate and round percentage
          }

          return '0%'; // Return 0% if the rating is not found
        }); // Round to the nearest whole number and append '%'
        console.log(percentages)
        setReviewPercentage(percentages);
      }
    } catch (error) {
      console.log("error===>",error);
    }
  }

  const handleModal = (name, id) => {
    setModalVisible({
      state: !modalVisible.state,
      name: name ? name : '',
      id: id ? id : '',
    });
  };

  const handleFilter = (rating) => {
    setData([]);
    setFilter(rating);
    setCurrentPage(1);
    setHasMore(true);
  };

  const resetPagination = () => {
    setCurrentPage(1);
    setHasMore(true);
  };

  const onEndReached = () => {
    if (!loading && hasMore) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchReviews(nextPage);
    }
  };

  const releaseState = () => {
    setData([]);
    resetPagination();
  };

  const reload = () => {
    releaseState();
    fetchReviews(1, undefined, true);
  };

  useFocusEffect(
    useCallback(() => {
      if (isFocused) {
        resetPagination();
        fetchReviews(1);
      }
    }, [isFocused]),
  );

  useEffect(() => {
    reviewDetails();
    resetPagination();
    fetchReviews(1, filter);
  }, [filter, isFocused]);
  return <SimpleWrapper
    title="Reviews"
    hideElevation={false}
    backType="home"
    rightHeader={
      <ReviewFillPin
        style={{ marginRight: calculateWidth(5) }}
        onPress={() => {
          releaseState();
          navigate(_appScreens.PinnedReviewContainer);
        }}
      />
    }>
    {loading && data.length === 0 ? (
      <ActivityIndicator color="#CD2F38" style={{ top: calculateHeight(45) }} />
    ) : (
      <FlatList
        data={data}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Fragment>
            <View style={[styles.balanceContainer, { elevation: 10, marginHorizontal: 18, borderRadius: 18, backgroundColor: '#fff', paddingTop: 12 }]}>
              {balanceData.map((element, index) => (
                <Pressable
                  key={index}
                  onPress={() => {
                    if (index == 0) {
                      releaseState();
                      navigate(_appScreens.PinnedReviewContainer, {
                        type: 'flagged',
                      });
                    }
                  }}
                  style={[styles.balanceRecordContainer]}>
                  {element.map((childElement, childIndex) => (
                    <Text
                      key={childIndex}
                      style={[
                        styles.balanceText,
                        { color: index == 2 ? '#C92F38' : '#4A4A4A' },
                      ]}>
                      {childElement}
                    </Text>
                  ))}
                </Pressable>
              ))}
              <Text
                style={{
                  fontSize: 12,
                  color: '#4A4A4A',
                  fontFamily: FONTS.FONT_REGULAR,
                  marginTop: 12,
                  marginBottom: 20
                }}>
                "Note- The system gives you a total of 60 flags each month,
                including missed chats, calls, video calls, and emergency
                calls, for your reviews. Your used balance will reset on the
                1st day of every month."
              </Text>
            </View>



            <View style={{ marginTop: 24, paddingHorizontal: 20 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#000',
                marginBottom: 8
              }}>Ratings</Text>
    

              {/* Rating Card */}
              <View style={{
                backgroundColor: '#fff',
                borderRadius: 12,
                padding: 20,
                borderWidth: 1,
                borderColor: '#eee',
                alignItems: 'center',
                marginHorizontal: 40,
                marginVertical: 20
              }}>

                <Text style={{
                  fontSize: 14,
                  color: '#666',
                  marginBottom: 8
                }}><Text style={{
                  fontSize: 32,
                  fontWeight: '600',
                  color: '#000'
                }}>{reviewDetail?.ratingAverage?.toFixed(1)} </Text>out of 5</Text>
                <View style={{
                  flexDirection: 'row',
                  gap: 4,
                  marginBottom: 8
                }}>
                  {[1, 2, 3, 4, 5].map((star) => {
                    const rating = reviewDetail?.ratingAverage || 0;
                    const isFilled = star <= Math.floor(rating);
                    const hasPartial = star === Math.ceil(rating) && rating % 1 !== 0;
                    
                    return (
                      <FullStarIcon 
                        c={isFilled || hasPartial ? '#FFA41C' : '#D9D9D9'} 
                        key={star}
                        w={20}
                      />
                    );
                  })}
                </View>
                <Text style={{
                  fontSize: 12,
                  color: '#666'
                }}>based on {reviewDetail?.totalRating} Reviews</Text>
              </View>

            </View>


            <View style={{ marginVertical: calculateHeight(1.5) }}>
              {reviewPercentage.reverse().map((element, index) => {
                return (
                  <View key={index} style={styles.ratingBarContainer}>
                    <Text style={styles.ratingBarHeading}>
                      {Math.abs(index - 5)}.0
                    </Text>
                    <View style={styles.ratingBarEmptyContainer}>
                      <View
                        style={[
                          styles.ratingBarFillContainer,
                          { width: element },
                        ]}></View>
                    </View>
                  </View>
                );
              })}
            </View>
            <View style={styles.ratingOptionList}>
              {Array(5)
                .fill('')
                .map((element, index) => {
                  const bool = filter == index + 1;
                  return (
                    <RatingOption
                      key={index}
                      index={5 - index}
                      bool={bool}
                      handleFilter={handleFilter}
                    />
                  );
                })}
            </View>
            <Text style={styles.reviewHeading}>Reviews</Text>
          </Fragment>
        }
        renderItem={element => (
          <ReviewCard
            key={element.index}
            item={element.item}
            handleModal={handleModal}
            reload={reload}
          // flagReason={modalVisible.reason}
          // clearFlagReason={() =>
          //   setModalVisible({state: false, reason: ''})
          // }
          />
        )}
        onEndReachedThreshold={0.5}
        onEndReached={onEndReached}
        ListEmptyComponent={
          <Text style={styles.emptyComponent}>No Data Found</Text>
        }
        ListFooterComponent={
          loading && data.length > 0 ? (
            <ActivityIndicator
              animating
              color="#CD2F38"
              style={{marginVertical: 20}}
            />
          ) : null
        }
      />
    )}
    <FlagModal
      name={modalVisible.name}
      id={modalVisible.id}
      reload={reload}
      modalVisible={modalVisible.state}
      handleModal={handleModal}
    />
  </SimpleWrapper>
};

export const FlagModal = ({ name, id, reload, modalVisible, handleModal }) => {
  const [reason, setReason] = useState('');
  const reviewOperations = async () => {
    const url = API_URL + ENDPOINTS.mainStack.reviewOperations;
    const _payload = {
      type: 'FLAG',
      reviewRatingId: id,
      status: true,
      flagReason: reason,
    };
    try {
      const response = await _put(url, _payload);
      response.code == 200 && reload();
    } catch (error) {
      ErrorToast(error);
    }
  };
  return (
    <Modal
      isVisible={modalVisible}
      backdropColor="#000"
      onBackdropPress={() => handleModal()}
      onBackButtonPress={() => handleModal()}
      useNativeDriver
      useNativeDriverForBackdrop
    >
      <TouchableWithoutFeedback onPress={() => {
        Keyboard.dismiss()
      }}>
        <View style={modalStyles.container}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.heading}>Flag</Text>
          </View>
          <Text style={modalStyles.information}>
            Kindly remove the review request that {name} submitted.
          </Text>
          <Text style={modalStyles.textInputHeading}>
            Reason<Text style={{ color: '#C92F38' }}>*</Text>
          </Text>
          {/* <View style={modalStyles.textInput}> */}
          <TextInput
            style={modalStyles.textInput}
            placeholder="Mention here..."
            placeholderTextColor="rgba(74, 74, 74, 0.50)"
            multiline
            onChangeText={(value) => {
              setReason(value);
            }}
          />
          {/* </View> */}
          <View style={modalStyles.buttonContainer}>
            <Button
              value="Cancel"
              containerStyle={modalStyles.cancelButton}
              textColor="#4A4A4A"
              onPress={() => handleModal()}
            />
            <Button
              value="Submit"
              containerStyle={modalStyles.saveButton}
              textColor="#fff"
              onPress={() => {
                if (reason && typeof reason == 'string') {
                  reviewOperations();
                  handleModal();
                } else
                  Toast.show({ type: 'error', text1: 'Reason cannot be empty.' });
              }}
            />
          </View>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const RatingOption = ({
  bool,
  index,
  handleFilter,
  style,
}) => (
  <Pressable
    style={[
      styles.ratingOptionContainer,
      {
        backgroundColor: bool ? '#FFA41C' : undefined,
        borderWidth: bool ? 0 : 1,
      },
      style,
    ]}
    onPress={() => {
      handleFilter ? (!bool ? handleFilter(6 - index) : handleFilter(0)) : null;
    }}>
    <Text
      style={{
        color: bool ? '#fff' : '#4A4A4A',
        fontFamily: FONTS.FONT_REGULAR,
        marginRight: calculateWidth(1),
        paddingVertical:
          Platform.OS == 'ios' ? calculateHeight(0.5) : undefined,
      }}>
      {index}.0
    </Text>
    <FullStarIcon
      w={17}
      c={bool ? '#fff' : '#4A4A4A'}
    />
  </Pressable>
);

export const ReviewCard = ({
  item,
  handleModal,
  reload,
}) => {
  const [operation, setOperation] = useState({
    flag: item.isFlag,
    pin: item.isPin,
  });
  const [isReplyMessage, setIsReplyMessage] = useState({
    flag: item?.isReplyByConsultant,
    message: item?.reviewReply?.reply || ""
  })
  const [message, setMessage] = useState("");

  const handleSendReview = async () => {
    console.log("i am here ")
    if (message.length === 0) {
      Toast.show({
        type: 'error',
        text1: 'Empty Review not send.',
      });
      return
    }
    const url = API_URL + ENDPOINTS.mainStack.sendReviewReply;
    const _payload = {
      "reviewRatingId": item?._id,
      "reply": message
    };
    console.log("payload from sendReviewReply====>", _payload)
    try {
      const response = await _post(url, _payload);
      console.log("response from sendReviewReply====>", response)
      if (response.code == 200) {
        setMessage("");
        setIsReplyMessage({ flag: true, message: response?.result?.reply });
      }
    } catch (error) {
      console.log("error from sendReviewReply====>", error)
      ErrorToast(error);
    }

  }

  const reviewOperations = async (type, status) => {
    reload == undefined &&
      setOperation(operation => ({
        ...operation,
        [type.toLowerCase()]: !operation[type.toLowerCase()],
      }));
    const url = API_URL + ENDPOINTS.mainStack.reviewOperations;
    const _payload = {
      type: type,
      reviewRatingId: item._id,
      status: status,
    };
    try {
      const response = await _put(url, _payload);
      console.log("response from reviewOperations====>", response)
      if (response.code == 200) {
        status &&
          Toast.show({ type: 'success', text1: 'The review has been pinned.' });
        reload && reload();
      }
    } catch (error) {
      setOperation(operation => ({
        ...operation,
        [type.toLowerCase()]: !operation[type.toLowerCase()],
      }));
      ErrorToast(error);
    }
  };
  {console.log("item from reviewOperations====>", item)}

  return (
    <View style={cardStyles.container}>
      <View style={cardStyles.orderIDContainer}>
        {item?.status === false &&
          <Text style={{ color: '#C92F38' }}>DELETED </Text>
        }
        <Text style={cardStyles.orderID}></Text>
        {item?.isFlag ? (
          <Pressable style={{ flexDirection: 'row' }}>
            <View style={cardStyles.flagLine} />
            <RedFlag />
          </Pressable>
        ) : (
          <ReviewFlag
            onPress={() => handleModal(item.userDetails?.name, item._id)}
          />
        )}
      </View>
      <View style={cardStyles.personalInformationContainer}>
        <View style={cardStyles.personalInformationInnerContainer}>

          <View>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              marginBottom: 12
            }}>
              <FastImage
                source={{
                  uri: item.userDetails?.profileImage
                    ? item.userDetails?.profileImage
                    : Image.resolveAssetSource(
                      require('../../../assets/images/DummyProfilePicture.jpg'),
                    ).uri,
                }}
                style={cardStyles.profilePicture}
              />
              <View>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '500',
                  color: '#000',
                  marginBottom: 4
                }}>{item.userDetails?.name}</Text>
                <View style={{
                  flexDirection: 'row',
                  gap: 4
                }}>
                  {Array(item.rating).fill(1).map((star, index) => (
                    <FullStarIcon w={12} key={index} c="#FFA41C" />
                  ))}
                </View>
              </View>
            </View>
          </View>
        </View>
        {operation.pin ? (
          // operation.flag ? (
          //   <ReviewEmptyPin onPress={() => reviewOperations('PIN', true)} />
          // ) :
          <PinnedReview onPress={() => reviewOperations('PIN', false)} />
        ) : (
          <ReviewEmptyPin onPress={() => reviewOperations('PIN', true)} />
        )}
      </View>
      {/* <View style={cardStyles.dateContainer}>

        <Text style={cardStyles.date}>
          {dayjs(item.createdAt).format('DD MMM YYYY')}
        </Text>
      </View> */}
      <Text style={cardStyles.information}>{item.review}</Text>
      {
        (isReplyMessage?.flag ?
          <View style={{ backgroundColor: '#F3F3F3', borderRadius: 4, padding: 10 }}>
            <Text style={cardStyles.information}>{isReplyMessage?.message}</Text>
          </View>
          :
          <View style={{ borderWidth: 0.8, borderRadius: 8, paddingHorizontal: 10, paddingVertical: Platform.OS === 'ios' ? 10 : 4, flexDirection: 'row' }}>
            <TextInput
              style={{
                flex: 1,
                color: '#4A4A4A',
                fontSize: 14,
                paddingVertical: 0
              }}
              placeholder="Reply..."
              value={message}
              onChangeText={setMessage}
              // returnKeyType='done'
              // onEndEditing={handleSendReview}
              placeholderTextColor={'#4A4A4A'}
            />
            <TouchableOpacity onPress={handleSendReview}>
              <Text style={cardStyles.information}>Send</Text>
            </TouchableOpacity>
          </View>)}
    </View>
  );
};

const styles = StyleSheet.create({
  balanceContainer: {
    backgroundColor: '#F4F4F4',
    paddingHorizontal: calculateWidth(5),
    marginTop: calculateHeight(0.5),
  },
  balanceRecordContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderColor: '#4A4A4A',
    paddingVertical: calculateHeight(1),
    borderBottomWidth: 1,
  },
  balanceText: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
  balanceNote: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: Platform.OS == 'android' ? 11 : 10,
    textAlign: 'center',
    marginBottom: calculateHeight(2),
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: calculateWidth(7),
    borderTopWidth: 0.5,
    borderBottomWidth: 1.5,
    borderColor: '#4A4A4A2E',
    paddingVertical: calculateHeight(1),
  },
  ratingText: {
    color: '#4A4A4A',
    fontSize: 40,
    fontFamily: FONTS.FONT_MEDIUM,
  },
  ratingStarContainer: {
    flexDirection: 'row',
    marginVertical: calculateHeight(0.5),
  },
  reviewCountText: {
    color: '#4A4A4A',
    fontSize: 13,
    fontFamily: FONTS.FONT_MEDIUM,
    textAlign: 'right',
  },
  ratingBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: calculateWidth(5),
  },
  ratingBarHeading: {
    width: calculateWidth(10),
    textAlign: 'center',
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 18,
    marginRight: calculateWidth(3),
  },
  ratingBarEmptyContainer: {
    width: calculateWidth(75),
    height: calculateHeight(1.3),
    backgroundColor: '#D9D9D978',
    borderRadius: 100,
    overflow: 'hidden'
  },
  ratingBarFillContainer: {
    height: calculateHeight(1.3),
    backgroundColor: '#FFA41C',
    borderRadius: 100,
  },
  ratingOptionList: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingVertical: calculateHeight(2),
    paddingHorizontal: calculateWidth(5),
    backgroundColor: '#F4F4F4',
  },
  ratingOptionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#4A4A4A',
    alignSelf: 'center',
    paddingHorizontal: calculateWidth(1.5),
    borderRadius: 5,
    marginHorizontal: calculateWidth(5),
  },
  reviewHeading: {
    color: '#4A4A4A',
    fontSize: 20,
    fontFamily: FONTS.FONT_REGULAR,
    marginLeft: calculateWidth(5),
    marginTop: calculateHeight(1),
  },
  emptyComponent: {
    color: '#000',
    fontFamily: FONTS.FONT_BOLD,
    fontSize: 20,
    alignSelf: 'center',
    marginTop: calculateHeight(Platform.OS == 'android' ? 30 : 25),
  },
});

const cardStyles = StyleSheet.create({
  container: {
    paddingVertical: calculateHeight(2),
    paddingHorizontal: calculateWidth(5),
    marginVertical: calculateHeight(1.5),
    marginHorizontal: calculateWidth(5),
    borderRadius: 10,
    elevation: 10,
    backgroundColor: '#fff'
  },
  orderIDContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: calculateHeight(0.5),
  },
  orderID: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontWeight: '600'
  },
  flagLine: {
    width: calculateWidth(0.5),
    height: calculateHeight(2),
    borderLeftWidth: 0.5,
    borderColor: 'red',
    marginRight: calculateWidth(-0.5),
  },
  personalInformationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: calculateHeight(1.5),
  },
  personalInformationInnerContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  profilePicture: {
    width: Platform.OS == 'android' ? calculateWidth(8) : calculateWidth(8.5),
    height: calculateHeight(4),
    borderRadius: 100,
    marginRight: calculateWidth(2),
  },
  name: {
    color: '#4A4A4A',
    fontSize: 16,
    fontFamily: FONTS.FONT_REGULAR,
  },
  dateContainer: {
    flexDirection: 'row',
    marginVertical: calculateHeight(0.5),
  },
  date: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    marginLeft: calculateWidth(3),
  },
  information: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    paddingVertical: 5
  },
  textInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: calculateHeight(1),
    marginLeft: calculateWidth(-0.5),
  },
  textInput: {
    flex: 1,
    height: calculateHeight(4),
    padding: 0,
    borderWidth: 0.5,
    borderRadius: 100,
    borderColor: '#4A4A4A',
    paddingLeft: calculateWidth(4),
    fontFamily: FONTS.FONT_REGULAR,
    marginRight: calculateWidth(3),
  },
  heartIcon: {
    color: '#4A4A4A',
    fontSize: 23,
  },
});

const modalStyles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: calculateHeight(1),
    borderColor: 'rgba(74, 74, 74, 0.18)',
    borderBottomWidth: 1,
    paddingHorizontal: calculateWidth(3),
  },
  heading: {
    flex: 1,
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 20,
    textAlign: 'center',
  },
  closeIcon: {
    color: '#4A4A4A',
    fontSize: 20,
  },
  information: {
    marginHorizontal: calculateWidth(4),
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
    paddingVertical: Platform.OS == 'ios' ? calculateHeight(1) : undefined,
  },
  textInputHeading: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 17,
    marginLeft: calculateWidth(4),
  },
  textInput: {
    height: calculateHeight(20),
    borderWidth: 0.5,
    borderColor: '#4A4A4A',
    color: '#000',
    marginHorizontal: calculateWidth(4),
    textAlignVertical: 'top',
    borderRadius: 5,
    fontFamily: FONTS.FONT_REGULAR,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: calculateHeight(2.5),
    marginBottom: calculateHeight(0.8),
  },
  cancelButton: {
    width: '44%',
    marginHorizontal: 0,
    backgroundColor: '#D9D9D9',
    borderRadius: 10,
    marginRight: calculateWidth(2),
  },
  saveButton: {
    width: '44%',
    marginHorizontal: 0,
    borderRadius: 10,
    marginLeft: calculateWidth(2),
  },
});

export default ReviewContainer;
