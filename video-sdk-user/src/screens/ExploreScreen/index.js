import {
  Image,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TextInput,
  ScrollView,
  FlatList,
  Dimensions,
  RefreshControl,
  Platform,
} from 'react-native';
import React, { useEffect, useState, useRef } from 'react';
import COLORS from '../../constants/Colors.js';
import FONTS from '../../constants/Fonts.ts';
import StatusBarComponent from '../../components/statusbar/StatusBarComponent.js';
import IMAGES from '../../constants/Images.js';
import FeedComponent from './FeedComponent';
import { showLog } from '../../utils/functions/commons.js';
import { useIsFocused } from '@react-navigation/native';
import Loader from '../../components/customHeader/Loader.js';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import RBSheet from 'react-native-raw-bottom-sheet';
import CommonHeader from '../../components/commonHeader.js';
import CommonBackButton from '../../components/CommonBackButton.js';

import { useSelector } from 'react-redux';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);

import FastImage from 'react-native-fast-image';
import { useAnalytics } from '../../hooks/useAnalytics.js';
import { getExploreComment, getExploreList, setExploreData } from './exploreApi.js';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const Explore = ({ navigation, route }) => {
  const { logEvent } = useAnalytics("Explore_Screen");

  const limit = 5;
  const userData = useSelector(it => it?.userData?.userData);
  const isFocused = useIsFocused();
  const feedComponentRef = useRef(null);
  const commentRef = useRef(null);
  const extraSpace = StatusBar.currentHeight;
  const [value, setValue] = useState('');
  const [list, setList] = useState([]);
  const [visibleIndex, setVisibleIndex] = useState(0);
  let [page, setPage] = useState(1);
  let [total, setTotal] = useState();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comment, setComment] = useState([]);
  const [data, setData] = useState("");
  const textInputRef = useRef(null);
  const [commentId, setCommentId] = useState(null);
  let [thumbnails, setThumbnails] = useState({});
  const [loader, setLoader] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [exploreId, setExploreId] = useState(route?.params?.exploreId);

  const getList = async (search) => {
    if (search?.search?.length > 0) {
      setLoading(true);
      setList([])
    }

    if (page === 1) {
      setLoading(true);
    }
    try {
      // If we have a specific exploreId, first get that specific post
      let specificPost = null;
      if (exploreId && page === 1) {
        try {
          const specificResponse = await getExploreList({ page: 1, limit: 1, exploreId: exploreId, search });
          if (specificResponse?.result?.list?.length > 0) {
            specificPost = specificResponse.result.list[0];
          }
        } catch (err) {
          console.log("Error fetching specific post:", err);
        }
      }

      // Get the regular list (without exploreId filter)
      const response = await getExploreList({ page: page, limit, search });

      if (response?.code == 404 && !isSigningOut) {
        signOut({ navigation })
        setIsSigningOut(true);
        return;
      }

      if (response?.result?.list?.length < limit || list.length + response?.result?.list?.length >= response?.result?.total) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }

      let finalList = response?.result?.list || [];

      // If we have a specific post and it's the first page, put it at the beginning
      if (specificPost && page === 1) {
        // Remove the specific post from the regular list if it exists there
        finalList = finalList.filter(item => item._id !== specificPost._id);
        // Add the specific post at the beginning
        finalList = [specificPost, ...finalList];
      } else if (exploreId && page === 1 && !specificPost) {
        // If exploreId was provided but post not found, clear it
        setExploreId(null);
      }

      if (list?.length > 0 && page > 1) {
        setTotal(response?.result?.total);
        // For pagination, don't include the specific post again
        const paginationList = finalList.filter(item => item._id !== exploreId);
        setList(prevList => [...prevList, ...paginationList]);
      } else {
        setList(finalList);
        setTotal(response?.result?.total);
      }
    }
    catch (err) {
      showLog("Error:", err);
    }
    finally {
      setLoading(false);
    }
  }

  const handleRefresh = () => {
    page = 1;
    setPage(1)
    setExploreId(route?.params?.exploreId || null);
    setValue("");
    setList([]);
    getList();
  }

  const loadMoreData = item => {
    if (
      page <= Math.ceil(total / limit) &&
      list?.length >= limit
    ) {
      page = page + 1;
      setPage(page);
      getList();
    }
  };

  const sendComment = () => {
    let body;
    if (commentId?._id) {
      body = {
        actionType: 'reply',
        exploreId: data?._id,
        commentId: commentId?._id,
        innerComment: commentText,
      };
    } else {
      body = {
        actionType: 'comments',
        exploreId: data?._id,
        comment: commentText,
      };
    }
    setExploreData(body)
      .then(item => {
        if (item?.success) {
          setCommentText('');
          if (commentId) setCommentId(null);
          getComment();
        }
      })
      .catch(err => {
        showLog('Error', err);
      });
  };

  const getComment = () => {
    setLoader(true);
    getExploreComment(data?._id)
      .then(it => {
        console.log(it.result.list, 'likkkkkkk')
        if (it.success) {
          setComment(it?.result?.list);
          // getLike();
        }
      })
      .catch(err => {
        showLog(err);
      }).finally(() => {
        setLoader(false);
      });
  };

  const handleFocusInput = item => {
    if (textInputRef.current) {
      textInputRef.current.focus();
      setCommentId(item);
    }
  };

  const likeComment = it => {
    let body = {
      actionType: 'commentLike',
      exploreId: data?._id,
      commentId: it?._id,
    };
    setExploreData(body)
      .then(item => {
        console.log(item.result.list, 'likkkkkkkkkkkkkkkkkkkkkkkkk')
        showLog(item);
        if (item.success) getComment();
      })
      .catch(err => {
        showLog(err);
      });
  };

  const removeFeed = (index) => {
    setList(list => list.filter((_, i) => i !== index))
  }


  useEffect(() => {
    getList();
    setValue("")

    if (isFocused) {
      feedComponentRef.current?.stopVideo();
      feedComponentRef.current?.pauseVideo();
      // Reset exploreId when screen comes into focus to prevent showing old post
      if (exploreId !== route?.params?.exploreId) {
        setExploreId(route?.params?.exploreId);
      }
    }
  }, [isFocused])

  // Separate effect for exploreId changes to avoid double API calls
  useEffect(() => {
    if (exploreId) {
      // Reset and fetch when exploreId changes
      page = 1;
      setPage(1);
      setList([]);
      getList();
    }
  }, [exploreId])

  // Reset exploreId when route params change (when navigating to a different post)
  useEffect(() => {
    if (route?.params?.exploreId !== exploreId) {
      setExploreId(route?.params?.exploreId);
    }
  }, [route?.params?.exploreId])

  useEffect(() => {
    const generateThumbnails = async (item) => {
      const thumbnailsForItem = {};
      thumbnails = (prevThumbnails) => ({
        ...prevThumbnails,
        ...thumbnailsForItem,
      })
    };
    if (list?.length > 0) {
      list?.forEach((item) => generateThumbnails(item));
    }
  }, [list]);


  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#FFF',
      }}>
      <StatusBarComponent darkStyle={true} />
      <CommonHeader navigation={navigation} title={'Explore'} />

      <View style={{ flex: 1, marginHorizontal: 20 }}>
        {loading ? <Loader /> : (list?.length > 0) ? <FlatList
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
          }
          data={list}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 50 }}
          renderItem={({ item, index }) => {
            return (
              <FeedComponent
                ref={feedComponentRef}
                index={index}
                key={item?._id}
                image={true}
                data={item}
                isVisible={(visibleIndex === index) && isFocused}
                removeFeed={removeFeed}
                commentRef={commentRef}
                setData={setData}
                thumbnails={thumbnails}
              />
            )
          }}
          keyExtractor={(item) => item?._id.toString()}
          onViewableItemsChanged={({ viewableItems }) => setVisibleIndex(viewableItems[0]?.index)}
          viewabilityConfig={{
            waitForInteraction: true,
            itemVisiblePercentThreshold: 50
          }}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.1}
        // viewabilityConfig={viewabilityConfig}
        />

          :
          <Text style={{ color: COLORS.GRAY_29, fontSize: 30, fontFamily: FONTS.FONT_MEDIUM, textAlign: 'center', marginTop: 80 }}>
            No Feeds
          </Text>}


      </View>
      <RBSheet
        ref={commentRef}
        closeOnPressMask={true}
        onOpen={getComment}
        customStyles={{
          wrapper: {
            backgroundColor: '#00000028',
          },
          draggableIcon: {
            backgroundColor: COLORS.GRAY_29,
            height: 4,
            width: 40,
            borderRadius: 10,
          },
          container: {
            height: SCREEN_HEIGHT * 0.6,
            borderTopStartRadius: 16,
            borderTopEndRadius: 16,
            paddingTop: 10,
            paddingBottom: 20,
          },
        }}>

        <View style={{ flex: 1 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: 24,
              paddingTop: 10,
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderBottomColor: '#4A4A4A80',
            }}>
            <CommonBackButton
              onPress={() => commentRef.current.close()}
              iconStyle={{ height: 20, width: 24 }}
            />
            <Text
              style={{
                fontSize: 20,
                color: COLORS.GRAY_29,
                fontFamily: FONTS.FONT_REGULAR,
              }}>
              Comments
            </Text>
            <View style={{ height: 20, width: 24 }} />
          </View>
          {loader ?
            <FastImage source={IMAGES.CIRCLE_LOADING_GIF} style={{ height: 300, width: 200, alignSelf: 'center' }} resizeMode='contain' />
            :
            <KeyboardAwareScrollView
              keyboardShouldPersistTaps="always"
              showsVerticalScrollIndicator={false}>
              <View style={{ marginBottom: 10 }}>
                {comment.length > 0 ? (
                  <FlatList
                    data={comment}
                    scrollEnabled={false}
                    keyboardShouldPersistTaps="always"
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item, index }) => {
                      return (
                        <View>
                          <View
                            style={{
                              flexDirection: 'row',
                              marginHorizontal: 24,
                              marginTop: 20,
                            }}>
                            <Image
                              style={{
                                height: 42,
                                width: 42,
                                borderRadius: 21,
                                marginRight: 13,
                              }}
                              source={item?.userDetails?.profileImage ? { uri: item?.userDetails?.profileImage } : IMAGES.PROFILE_IMAGE}
                            />
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row' }}>
                                <Text
                                  style={{
                                    fontSize: 14,
                                    fontFamily: FONTS.FONT_REGULAR,
                                    color: COLORS.GRAY_29,
                                  }}>
                                  {item?.userDetails?.name}
                                </Text>
                                <Text
                                  style={{
                                    fontSize: 14,
                                    fontFamily: FONTS.FONT_REGULAR,
                                    color: '#4A4A4A80',
                                    marginLeft: 12,
                                  }}>
                                  {dayjs(item.createdAt)
                                    .startOf('minutes')
                                    .fromNow()}
                                </Text>
                              </View>
                              <Text
                                style={{
                                  fontSize: 14,
                                  fontFamily: FONTS.FONT_REGULAR,
                                  color: COLORS.GRAY_29,
                                  marginTop: 6,
                                }}>
                                {item?.comment}
                              </Text>
                              <TouchableOpacity
                                onPress={() => handleFocusInput(item)}
                                style={{ alignSelf: 'flex-start' }}>
                                <Text
                                  style={{
                                    fontSize: 14,
                                    fontFamily: FONTS.FONT_REGULAR,
                                    color: '#4A4A4A80',
                                    marginTop: 6,
                                  }}>
                                  Reply
                                </Text>
                              </TouchableOpacity>
                            </View>
                            <TouchableOpacity onPress={() => likeComment(item)}>
                              <Image
                                style={{ height: 18, width: 20 }}
                                source={
                                  item?.isLiked
                                    ? IMAGES.EXPLORE_LIKE_FILLED_ICON
                                    : IMAGES.EXPLORE_LIKE_ICON
                                }
                              />
                            </TouchableOpacity>
                          </View>
                          {(item?.reply?.length > 0) && (
                            <FlatList
                              data={item?.reply}
                              keyboardShouldPersistTaps='always'
                              renderItem={it => {
                                return (
                                  <View
                                    style={{
                                      flexDirection: 'row',
                                      marginHorizontal: 24,
                                      marginTop: 20,
                                      marginLeft: 70,
                                    }}>
                                    <Image
                                      style={{
                                        height: 42,
                                        width: 42,
                                        borderRadius: 21,
                                        marginRight: 13,
                                      }}
                                      source={it?.item?.userId?.profileImage ? { uri: it?.item?.userId?.profileImage } : IMAGES.PROFILE_IMAGE}
                                    />
                                    <View style={{ flex: 1 }}>
                                      <View style={{ flexDirection: 'row' }}>
                                        <Text
                                          style={{
                                            fontSize: 14,
                                            fontFamily: FONTS.FONT_REGULAR,
                                            color: COLORS.GRAY_29,
                                          }}>
                                          {it?.item?.userId?.name}
                                        </Text>
                                        <Text
                                          style={{
                                            fontSize: 14,
                                            fontFamily: FONTS.FONT_REGULAR,
                                            color: '#4A4A4A80',
                                            marginLeft: 12,
                                          }}>
                                          {dayjs(it?.item.innerCommentTime)
                                            .startOf('minutes')
                                            .fromNow()}
                                        </Text>
                                      </View>
                                      <Text
                                        style={{
                                          fontSize: 14,
                                          fontFamily: FONTS.FONT_REGULAR,
                                          color: COLORS.GRAY_29,
                                          marginTop: 6,
                                        }}>
                                        {it?.item?.innerComment}
                                      </Text>
                                    </View>
                                  </View>
                                );
                              }}
                            />
                          )}
                        </View>
                      );
                    }}
                  />
                ) : (
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_MEDIUM,
                      color: COLORS.GRAY_29,
                      fontSize: 22,
                      marginTop: 20,
                      textAlign: 'center',
                    }}>
                    No comments
                  </Text>
                )}
              </View>
            </KeyboardAwareScrollView>
          }
        </View>
        <View
          style={{
            borderTopWidth: 0.7,
            flexDirection: 'row',
            alignItems: 'center',
            paddingTop: 5,
            paddingHorizontal: 12,
          }}>
          <Image
            style={{ height: 40, width: 40, borderRadius: 20 }}
            source={userData?.profileImage ? { uri: userData?.profileImage } : IMAGES.PROFILE_IMAGE}
          />
          <View
            style={{
              height: 26,
              width: 1,
              backgroundColor: '#00B75F',
              marginHorizontal: 13,
            }}
          />
          <TextInput
            style={{
              flex: 1,
              fontFamily: FONTS.FONT_REGULAR,
              color: COLORS.GRAY_29,
              fontSize: 16,
              maxHeight: 120
            }}
            ref={textInputRef}
            multiline
            // blurOnSubmit={false}
            placeholderTextColor={'#4A4A4A'}
            placeholder={`${commentId ? `Reply to ${commentId?.userDetails?.name}` : 'Add a comment'}`}
            value={commentText}
            onChangeText={o => setCommentText(o)}
          />
          {commentText.length >= 0 && (
            <View>
              <TouchableOpacity
                onPress={sendComment}
                style={{ padding: 5, alignSelf: 'center', marginRight: 10 }}>
                <Image
                  source={IMAGES.SEND_COMMENT_ICON_EXPLORE}
                  style={{ height: 24, width: 24 }}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>
          )}
        </View>

      </RBSheet>
    </View>
  );
};

export default Explore;

const styles = StyleSheet.create({
  searchView: {
    flexDirection: 'row',
    borderWidth: 1,
    paddingVertical: Platform.OS === 'ios' ? 10 : 5,
    // paddingHorizontal: 15,
    alignItems: 'center',
    borderColor: '#A4A4A4',
    borderRadius: 48,
    flex: 1,
  },
  searchText: {
    flex: 1,
    paddingVertical: 0,
    color: '#484848',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
});
