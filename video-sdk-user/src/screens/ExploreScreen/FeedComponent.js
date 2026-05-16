import {
  Image,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TextInput,
  FlatList,
  Dimensions,
  TouchableWithoutFeedback,
  Modal,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Button,
} from 'react-native';
import React, { useState, useRef, useEffect, memo, forwardRef, useImperativeHandle } from 'react';
import COLORS from '../../constants/Colors.js';
import FONTS from '../../constants/Fonts.ts';
import IMAGES from '../../constants/Images.js';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import ViewMoreText from 'react-native-view-more-text';
import Video from 'react-native-video';
import { showLog } from '../../utils/functions/commons.js';
import { getExploreComment, setExploreData, getLikeCount } from './exploreApi.js';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import dynamicLinks from '@react-native-firebase/dynamic-links';
import Share from 'react-native-share';
import ImagePreview from './ImagePreview.js';
import Loader from '../../components/customHeader/Loader.js';
import useSound from '../../hooks/useSound.js';
import { handlePress } from '../HomeScreen/home.js';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const FeedComponent = memo(forwardRef(({
  image,
  key,
  data,
  isVisible,
  removeFeed,
  index,
  commentRef,
  setData,
  thumbnails,
}, ref) => {
  const [setSound, playSound, stopSound, toggleSound, isSoundPlaying, forceStopSound, isSoundReady, reSetupSound] = useSound();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(!isVisible);
  const [load, setLoad] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [savedIcon, setSavedIcon] = useState(data?.isBookmark);
  const [likeIcon, setLikeIcon] = useState(data?.isLiked);
  const [comment, setComment] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [likeCount, setLikeCount] = useState({});
  const [modal, setModal] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [isBuffering, setIsBuffering] = useState(true);
  const videoRef = useRef(null);
  const [currentChunkIndex, setCurrentChunkIndex] = useState(0);
  const nextVideoRef = useRef(null);
  const lastMusicUrlRef = useRef(null);

  // Expose methods to parent component via ref
  useImperativeHandle(ref, () => ({
    stopVideo: () => {
      console.log("stopVideo called ---> ")
      setPaused(true);
      if (videoRef.current) {
        videoRef.current.seek(0);
        videoRef.current.pause();
      }
    },
    pauseVideo: () => {
      setPaused(true);
      if (videoRef.current) {
        videoRef.current.pause();
      }
    },
    playVideo: () => {
      setPaused(false);
      if (videoRef.current) {
        videoRef.current.resume();
      }
    },
    seekTo: (time) => {
      if (videoRef.current) {
        videoRef.current.seek(time);
      }
    }
  }));

  const shareexplore = async () => {
    const invitationLink = await dynamicLinks()?.buildShortLink(
      {
        link: `https://vedicmeet.page.link/iGuj?explore=${data?._id}`,
        domainUriPrefix: 'https://vedicmeet.page.link',
        android: {
          packageName: 'com.vedicmeet.user',
        },
      },
      dynamicLinks.ShortLinkType.DEFAULT,
    );
    Share.open({
      title: `Explore Section`,
      message: `Check out the Vedic Meet Explore section to find daily tips and advice for solving daily life challenges. Learn from Vedic wisdom and improve your life with practical solutions.Don't miss out—explore now and start making positive changes! Get started here: ${invitationLink}`,
    });
  };

  const closeModal = () => {
    setModalVisible(false);
  };

  const flatListRef = useRef(null);

  const handleScroll = event => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / screenWidth);
    setActiveIndex(index);
  };

  const likeVideo = action => {
    let body;
    switch (action) {
      case 'like':
        body = {
          actionType: 'like',
          exploreId: data?._id,
        };
        break;
      case 'bookmark':
        body = {
          actionType: 'bookmark',
          exploreId: data?._id,
        };
        break;
      case 'notIntrest':
        body = {
          actionType: 'notIntrest',
          exploreId: data?._id,
        };
        break;

      case 'notRecommand':
        body = {
          actionType: 'notRecommand',
          exploreId: data?._id,
        };
        break;
      default:
        break;
    }

    setExploreData(body)
      .then(item => {
        if (item.success) {
          // showToast("Liked")
          switch (action) {
            case 'like':
              setLikeIcon(!likeIcon);
              getLike();
              break;
            case 'bookmark':
              setSavedIcon(!savedIcon);
              break;
            case 'notIntrest':
              removeFeed(index);
              break;
            case 'notRecommand':
              removeFeed(index);
              break;

            default:
              break;
          }
        }
      })
      .catch(err => {
        showLog(err);
      });
  };

  const renderViewMore = onPress => {
    return (
      <Text
        onPress={onPress}
        style={{
          fontFamily: FONTS.FONT_REGULAR,
          fontSize: 12,
          color: '#767676',
        }}>
        see more ........
      </Text>
    );
  };

  const renderViewLess = onPress => {
    return (
      <Text
        style={{
          fontFamily: FONTS.FONT_REGULAR,
          fontSize: 12,
          color: '#767676',
        }}
        onPress={onPress}>
        see less
      </Text>
    );
  };
  const getComment = () => {
    getExploreComment(data?._id)
      .then(it => {
        if (it.success) {
          setComment(it?.result?.commentList);
          getLike();
        }
      })
      .catch(err => {
        showLog(err);
      });
  };
  const getLike = () => {
    getLikeCount(data?._id)
      .then(it => {
        if (it.success) {
          setLikeCount(it?.result);
        }
      })
      .catch(err => {
        showLog(err);
      });
  };
  useEffect(() => {
    getComment();
    return () => {
      if (videoRef.current) {
        videoRef.current.seek(0);
        videoRef.current.pause();
      }
    }
  }, []);

  // Cleanup effect when component unmounts
  useEffect(() => {
    return () => {
      // Force stop any playing music when component unmounts
      forceStopSound();
    };
  }, []);

  // Set up music when component mounts or music data changes
  useEffect(() => {
    if (data?.media?.music || data?.music || data?.media?.audio) {
      let _musicUrl = data?.media?.music || data?.music || data?.media?.audio;
      
      // Handle case where music might be an object with url property
      if (typeof _musicUrl === 'object' && _musicUrl?.url) {
        _musicUrl = _musicUrl.url;
      }
      
      if (_musicUrl && typeof _musicUrl === 'string') {
        setSound({ url: _musicUrl, playImmediate: false });
      } else {
        console.error("Invalid music URL format:", _musicUrl);
      }
    }
  }, [data?.media?.music, data?.music, data?.media?.audio]);

  useEffect(() => {
    if (data?.media?.type === 'video') {
      setPaused(!isVisible);
    }
    console.log("data ---> ", data)

    if (data?.media?.music || data?.music || data?.media?.audio) {
      if (isVisible) {
        const _musicUrl = data?.media?.music || data?.music || data?.media?.audio;
        // Add a small delay to prevent rapid start/stop during fast scrolling
        setTimeout(() => {
          if (isVisible) { // Double check visibility before playing
            // Check if sound is ready, if not, re-setup it
            if (!isSoundReady()) {
              let musicUrl = data?.media?.music || data?.music || data?.media?.audio;
              if (typeof musicUrl === 'object' && musicUrl?.url) {
                musicUrl = musicUrl.url;
              }
              if (musicUrl && typeof musicUrl === 'string') {
                reSetupSound(musicUrl);
                // Wait a bit more for the sound to be ready, then play
                setTimeout(() => {
                  if (isVisible && isSoundReady()) {
                    playSound();
                  }
                }, 100);
              }
            } else {
              playSound();
            }
          }
        }, 300); // Increased delay for better fast scroll handling
      } else {
        if (isSoundPlaying) {
          forceStopSound(); // Use force stop for immediate cleanup
        }
      }
    }

    return () => {
      if ((data?.media?.music || data?.music || data?.media?.audio) && isSoundPlaying) {
        forceStopSound();
      }
    };
  }, [isVisible]);

  return (
    <View key={key} style={{ marginTop: 15 }}>
      <View>
        {data?.media?.url &&
          (data?.media?.type !== 'video' ? (
            <View style={{}}>
              <FlatList
                data={[data?.media]}
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="always"
                style={{
                  // borderWidth: 1,
                  borderColor: COLORS.BACKGROUND_COLOR,
                  marginTop: 16,
                }}
                horizontal
                pagingEnabled
                keyExtractor={(item, index) => index.toString()}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                ref={flatListRef}
                renderItem={({ item }) => {
                  return (
                    <TouchableWithoutFeedback
                      onPress={() => {
                        setImageUrl(item?.url);
                        setModal(true);
                      }}>
                      <View>
                        <Image
                          source={{ uri: item?.url }}
                          style={{
                            width: responsiveWidth(90),
                            height:
                              item?.heigth > item?.width
                                ? 350
                                : item?.heigth === item?.width
                                  ? responsiveWidth(90)
                                  : 200,
                            borderRadius: 20
                          }}
                          resizeMode="contain"
                        />
                        {(data?.media?.music || data?.music || data?.media?.audio) && (
                          <TouchableOpacity
                            onPress={() => {
                              let musicUrl = data?.media?.music || data?.music || data?.media?.audio;
                              
                              // Handle case where music might be an object with url property
                              if (typeof musicUrl === 'object' && musicUrl?.url) {
                                musicUrl = musicUrl.url;
                              }
                              
                              handlePress();
                              toggleSound();
                            }}
                            style={{
                              position: 'absolute',
                              bottom: 14,
                              right: 14,
                            }}>
                            <Image
                              source={
                                isSoundPlaying
                                  ? IMAGES.UNMUTE_ICON
                                  : IMAGES.MUTE_ICON
                              }
                              style={{
                                width: 28,
                                height: 28,
                              }}
                            />
                          </TouchableOpacity>
                        )}
                        {/* Debug info - remove this after testing */}
                    
                      </View>
                    </TouchableWithoutFeedback>
                  );
                }}
              />
              <View style={styles.pagination}>
                {/* {[1].map((_, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => scrollToIndex(index)}>
                <View
                  style={index === activeIndex ? styles.activeDot : styles.dot}
                />
              </TouchableOpacity>
            ))} */}
              </View>
            </View>
          ) : (
            <View
              style={{
                borderWidth: 1,
                borderColor: COLORS.BACKGROUND_COLOR,
                marginTop: 16,
              }}>
              <TouchableWithoutFeedback
                onPress={() => {
                  setPaused(!paused);
                }}>
                <View style={{ backgroundColor: COLORS.BACKGROUND_COLOR, borderRadius: 20, overflow: 'hidden', height: 600 }}>
                  {!paused || !load ? (
                    <Video
                      source={{
                        uri: data?.media?.playlistUrl,
                        type: 'm3u8',
                      }}
                      
                      ref={videoRef}
                      paused={paused}
                      repeat={true}
                      onEnd={() => {
                        console.log('Video ended');
                        videoRef.current.seek(0);
                      }}
                      onLoadStart={() => {
                        console.log('Video load started');
                        setIsBuffering(true);
                      }}
                      onLoad={() => {
                        console.log('Video loaded successfully');
                        setIsBuffering(false);
                        setLoad(false);
                      }}
                      onError={e => {
                        console.log('Video error:', e);
                        setIsBuffering(false);
                        setLoad(false);
                        // Try to recover from error
                        if (e.error && e.error.statusCode === 404) {
                          setPaused(true);
                        }
                      }}
                      onBuffer={({ isBuffering: buffering }) => {
                        console.log('Video buffering:', buffering);
                        setIsBuffering(buffering);
                      }}
                      onProgress={({ currentTime, playableDuration, seekableDuration }) => {
                        console.log('Video progress:', { currentTime, playableDuration, seekableDuration });
                      }}
                      style={{
                        width: '100%',
                        height: '100%',
                      }}
                      resizeMode="cover"
                      ignoreSilentSwitch="ignore"
                      playInBackground={false}
                      playWhenInactive={false}
                    />
                  ) : (
                    <View>
                      {paused && (
                        <Image
                          source={IMAGES.PLAY_WHITE_ICON}
                          style={{
                            height: 60,
                            width: 60,
                            position: 'absolute',
                            alignSelf: 'center',
                            top: '40%',
                          }}
                        />
                      )}
                      <Image
                        source={
                          thumbnails[data?.title]
                            ? { uri: thumbnails[data?.title]?.path }
                            : IMAGES.VASTU_COMPASS_MAIN_BACKGROUND_IMAGE
                        }
                        style={{
                          width: '100%',
                          height: '100%',
                        }}
                        resizeMode="stretch"
                      />
                     
                    </View>
                  )}
                </View>
              </TouchableWithoutFeedback>
            </View>
          ))}
      </View>

      <View style={{ marginBottom: 4 }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginTop: 10,
          }}>
          <View style={{ flexDirection: 'row' }}>
            {[
              {
                id: 1,
                image: IMAGES.EXPLORE_LIKE_ICON,
                onPress: () => {
                  handlePress();
                  likeVideo('like')
                },
                image1: IMAGES.EXPLORE_LIKE_FILLED_ICON,
              },
              {
                id: 2,
                image: IMAGES.EXPLORE_COMMENT_ICON,
                onPress: () => {
                  handlePress();
                  setTimeout(() => {
                    commentRef.current.open();
                  }, 200);
                  setData(data);
                },
              },
              // {
              //   id: 3,
              //   image: IMAGES.NEW_SHARE_ICON,
              //   onPress: () => {
              //     handlePress();
              //     shareexplore()
              //   },
              // },
            ].map(item => {
              return (
                <TouchableOpacity
                  onPress={item.onPress}
                  style={{ padding: 5, marginRight: 10 }}>
                  <Image
                    source={
                      item?.id === 1 && likeIcon ? item?.image1 : item?.image
                    }
                    style={{ height: 20, width: 20 }}
                    // tintColor={COLORS.BLACK}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity
            onPress={() => {
              handlePress();
              shareexplore()
            }}
            style={{ padding: 5, marginRight: 10 }}>
            <Image
              source={
                IMAGES.NEW_SHARE_ICON
              }
              style={{ height: 25, width: 25 }}
              // tintColor={COLORS.BLACK}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>
        {likeCount?.commentsCounts > 0 && (
          <TouchableOpacity
            onPress={() => {
              setTimeout(() => {
                commentRef.current.open();
              }, 200);
              setData(data);
            }}
            style={{ alignSelf: 'flex-start', marginTop: 2 }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 12,
                color: '#6C6C6C',
              }}>
              View all {likeCount?.commentsCounts} comments
            </Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={{ marginLeft: 5 }}>
        <Text
          style={{
            fontFamily: FONTS.FONT_BOLD,
            fontSize: 16,
            color: COLORS.GRAY_29,
            fontWeight: Platform.OS === 'ios' ? '500' : 'normal',
            marginTop: 5,
          }}>
          {data?.title}
        </Text>
        <Text
          style={{
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 14,
            color: COLORS.GRAY_29,
            width: '90%',
            marginTop: 5,
          }}>
          {data?.hastag}
        </Text>
        <ViewMoreText
          numberOfLines={2}
          renderViewMore={renderViewMore}
          renderViewLess={renderViewLess}
          textStyle={{ width: '90%', marginTop: 5 }}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 14,
              color: COLORS.GRAY_29,
            }}>
            {data?.description}
          </Text>
        </ViewMoreText>
      </View>
      <Text
        style={{
          fontFamily: FONTS.FONT_REGULAR,
          fontSize: 12,
          color: '#6C6C6C',
          marginLeft: 8,
          marginTop: 10,
        }}>
        {dayjs(data?.createdAt)
          .startOf('hour')
          .fromNow()
          .replace('a day ago', '1 day ago')}
      </Text>
      <View
        style={{
          height: 6,
          backgroundColor: COLORS.BACKGROUND_COLOR,
          marginTop: 11,
        }}
      />
      {data?.media?.type === 'video' && load && <Loader />}

      <View style={styles.container}>
        <Modal
          animationType="slide"
          transparent={true}
          visible={modalVisible}
          onRequestClose={closeModal}>
          <TouchableWithoutFeedback onPress={closeModal}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback>
                <View style={styles.modalContainer}>
                  <TouchableOpacity
                    onPress={closeModal}
                    style={styles.modalOption}>
                    <Text style={styles.modalText}>Report</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      closeModal();
                      likeVideo('notIntrest');
                    }}
                    style={styles.modalOption}>
                    <Text style={styles.modalText}>Not Interested</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      closeModal();
                      likeVideo('notRecommand');
                    }}
                    style={styles.modalOption}>
                    <Text style={styles.modalText}>Don't Recommend</Text>
                  </TouchableOpacity>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      </View>
      <ImagePreview
        openModal={modal}
        imageUrl={imageUrl}
        onClose={() => setModal(false)}
      />
    </View>
  );
}));

export default FeedComponent;

const styles = StyleSheet.create({
  pagination: {
    flexDirection: 'row',
    alignSelf: 'center',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 5,
    backgroundColor: '#6C6C6C',
    margin: 2,
    marginTop: 5,
  },
  activeDot: {
    width: 25,
    height: 5,
    borderRadius: 5,
    backgroundColor: '#6C6C6C',
    margin: 2,
    marginTop: 5,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  button: {
    padding: 10,
    backgroundColor: '#007BFF',
    borderRadius: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingBottom: 10,
    paddingTop: 18,
  },
  modalOption: {
    paddingLeft: 18,
    paddingBottom: 9,
  },
  modalText: {
    fontSize: 16,
    fontFamily: FONTS.FONT_REGULAR,
    color: '#333333',
  },

  rbHeading: {
    fontFamily: FONTS.FONT_REGULAR,
    color: '#2F2F2F',
    fontSize: 28,
    textTransform: 'capitalize',
  },
  name: {
    fontFamily: FONTS.FONT_REGULAR,
    color: '#2F2F2F',
    fontSize: 16,
  },
  username: {
    fontFamily: FONTS.FONT_REGULAR,
    color: '#2F2F2F',
    fontSize: 12,
  },
  commentTextInput: {
    fontFamily: FONTS.FONT_REGULAR,
    color: 'rgba(0,0,0,0.7)',
    fontSize: 16,
    paddingRight: 10,
    flex: 1,
  },
  saveShare: {
    height: 24,
    width: 24,
    resizeMode: 'contain',
  },
  commentLikeIcon: {
    height: 18,
    width: 20,
  },
}); 