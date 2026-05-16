import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableWithoutFeedback,
  TouchableOpacity,
  Image,
} from 'react-native';
import React, { useState, useEffect, memo } from 'react';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';

import MainButton from '../ButtonComponent/MainButton';
import COLORS from '../../constants/Colors';
import { useDispatch, useSelector } from 'react-redux';
import FastImage from 'react-native-fast-image';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
import { setIntakeForm } from '../../screens/PopularConsultant/PopularConsultantAPI';

import { CommonActions } from '@react-navigation/native';
import { getUpdatedTime } from './apiCall';
import {
  setAppModeContected,
  setTopNotificationData,
} from '../../redux/features/appSlice';
import useSocketInit from '../../hooks/useSocketInit';
import { APP_SOCKET_URI } from '../../utils/constant';
import { showLog, showToast  } from '../../utils/functions/commons';

const CallAttendPopup = ({
  open,
  data,
  navigation,
  setOpenModal,
  fromScreen,
}) => {
  const {socket , isConnected } = useSocketInit(`${APP_SOCKET_URI}/app`);

  const dispatch = useDispatch();
  const userData = useSelector(it => it?.userData?.userData);
  const { appActiveStateMode, appActiveStateMeta } = useSelector(e => e.app);
  const [notToShowOnCall, setNotToShowOnCall] = useState(false);
  const screen = fromScreen ? true : false;
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [intervalId, setIntervalId] = useState(null);

  useEffect(() => {
    setSecondsRemaining(data?.formdata?.waitingTime);
  }, [data]);

  useEffect(() => {
    if(socket){
      socket.on('userCancelWaitlist', event => {
        showLog('userCancelWaitlist', event);
        setOpenModal(false);
      });
      return () => {
        socket.off('userCancelWaitlist');
      };
    }

  }, []);

  const cancelCall = () => {
    setOpenModal(false);
    socket.emit('userCancelWaitlist', {
      consultantId: data?.formdata?.callDetail?.consDetails?._id,
    });
  };

  const getTime = () => {
    getUpdatedTime({
      consultantFormRequestId: data?.formdata?.callDetail?._id,
    }).then(item => {
      if (item?.success) {
        setSectionData({ time: item?.result?.totalCallSeconds });
      } else {
        showToast(
          "You don't have enough balance to continue this consultation.",
        );
        cancelCall();
        setSecondsRemaining(0);
      }
    });
  };

  const setSectionData = ({ time }) => {
    setSecondsRemaining(0);
    setOpenModal(false);
    if (secondsRemaining === 0) {
      var navigationPath;
      switch (data?.formdata?.callDetail?.typeOfConsult) {
        case 'chat':
          navigationPath = NAVIGATION_KEYS.CHAT_CONTAINER;
          break;
        case 'audio':
          navigationPath = NAVIGATION_KEYS.AUDIO_CALL_CONTAINER;
          break;
        case 'video':
          navigationPath = NAVIGATION_KEYS.VIDEO_CALL_CONTAINER;
          break;
      }

      if (screen) {
        const _meta = {
          name: data?.formdata?.callDetail?.consDetails?.name,
          userReferId: data?.formdata?.userReferId,
          profilePicture: data?.formdata?.callDetail?.consDetails?.image
            ? data?.formdata?.callDetail?.consDetails?.image
            : Image.resolveAssetSource(
              require('../../assets/images/DummyProfilePicture.jpg'),
            ),
          consultantID: data?.formdata?.callDetail?.consDetails?._id,
          // postOperationBlock: goBack,
          formRequestID: data?.formdata?.callDetail?._id,
          timer: time,
          completeData: data,
        };

        dispatch(
          setAppModeContected({
            mode: navigationPath,
            meta: _meta,
            hideTopNotification: true,
          }),
        );
      } else {
        dispatch(
          setAppModeContected({
            mode: navigationPath,
            meta: {
              name: data?.formdata?.callDetail?.consDetails?.name,
              userReferId: data?.formdata?.userReferId,
              profilePicture: data?.formdata?.callDetail?.consDetails?.image
                ? data?.formdata?.callDetail?.consDetails?.image
                : Image.resolveAssetSource(
                  require('../../assets/images/DummyProfilePicture.jpg'),
                ),
              consultantID: data?.formdata?.callDetail?.consDetails?._id,
              // postOperationBlock: goBack,
              formRequestID: data?.formdata?.callDetail?._id,
              timer: data?.formdata?.callDetail?.totalCallSeconds,
              completeData: data,
            },
            hideTopNotification: true,
          }),
        );
      }
    } else {
      dispatch(
        setTopNotificationData({
          secondsRemaining: secondsRemaining,
          consultantId: data?.formdata?.callDetail?.consDetails?._id,
          consultantImage: data?.formdata?.callDetail?.consDetails?.image,
          consultantName: data?.formdata?.callDetail?.consDetails?.name,
          consultantAvailable: true,
        }),
      );
      showToast('You joined the waitlist.');
      navigation.goBack();
      // navigation.navigate(NAVIGATION_KEYS.BOTTOM_TAB_BAR);
      // navigation.navigate(NAVIGATION_KEYS.CONSULT_SCREEN);
    }
  };
  // const secondsRemaining=1200;
  useEffect(() => {
    // if(secondsRemaining!=0)
    if (appActiveStateMode && appActiveStateMeta) {
      setNotToShowOnCall(true);
    }
    if (open) startTimer();

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [open]);

  const startTimer = () => {
    if (intervalId) {
      clearInterval(intervalId);
    }

    const id = setInterval(() => {
      setSecondsRemaining(prev => {
        if (prev > 0) {
          return prev - 1;
        } else {
          setIntakeForm();
          clearInterval(id);
          return 0;
        }
      });
    }, 1000);

    setIntervalId(id);
  };

  const formatTime = seconds => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
  };

  if (notToShowOnCall) return null;

  return (
    <Modal animationType="slide" transparent={true} visible={open}>
      <TouchableWithoutFeedback>
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            backgroundColor: '#4A4A4A30',
          }}>
          <View style={styles.modalView}>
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
                  marginTop: 17,
                  marginLeft: responsiveWidth(4),
                  fontWeight: 500,
                }}>
                You're all set!
              </Text>
              <TouchableOpacity
                style={{ marginTop: 16 }}
                onPress={() => {
                  setSecondsRemaining(0);
                  cancelCall();
                  // setOpenModal(false);
                }}>
                <Image
                  source={IMAGES.CLOSE_ICON}
                  style={{ width: 18, height: 18 }}
                />
              </TouchableOpacity>
            </View>

            <View
              style={{
                height: 1,
                backgroundColor: '#4A4A4A80',
                marginTop: 10,
                marginHorizontal: -15,
              }}
            />

            <View
              style={{
                marginTop: 15,
                flexDirection: 'row',
                alignItems: 'center',
                //   marginHorizontal: 50,
                justifyContent: 'center',
              }}>
              <View style={{ alignItems: 'center', flex: 1 }}>
                <Image
                  source={
                    userData?.profileImage
                      ? { uri: userData?.profileImage }
                      : IMAGES.PROFILE_IMAGE
                  }
                  style={{
                    height: 60,
                    width: 60,
                    borderRadius: 60,
                    borderWidth: 0.5,
                    borderColor: '#4A4A4A',
                  }}
                  resizeMode="cover"
                />
                <Text
                  numberOfLines={1}
                  style={{
                    color: '#4A4A4A',
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 14,
                    marginTop: 7,
                  }}>
                  {userData?.name || `Dear`}
                </Text>
              </View>

              <View
                style={{
                  borderBottomWidth: 2,
                  borderColor: '#4A4A4A',
                  width: responsiveWidth(35),
                  marginTop: -22,
                  borderStyle: 'dashed',
                }}
              />

              <View style={{ alignItems: 'center', flex: 1 }}>
                <FastImage
                  source={
                    data?.formdata?.callDetail?.consDetails?.image
                      ? { uri: data?.formdata?.callDetail?.consDetails?.image }
                      : IMAGES.PROFILE_IMAGE
                  }
                  style={{
                    height: 60,
                    width: 60,
                    borderRadius: 60,
                    borderWidth: 0.5,
                    borderColor: '#4A4A4A',
                  }}
                  resizeMode="cover"
                />
                <Text
                  numberOfLines={1}
                  style={{
                    color: '#4A4A4A',
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 14,
                    marginTop: 7,
                  }}>
                  {data?.formdata?.callDetail?.consDetails?.name ||
                    `Consultant`}
                </Text>
              </View>
            </View>

            <View style={{ marginHorizontal: 45, marginTop: 20 }}>
              <Text
                style={{
                  color: '#4A4A4A',
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                }}>
                You will be connecting with{' '}
                {data?.formdata?.callDetail?.consDetails?.name || `Consultant`}{' '}
                in{' '}
                <Text
                  style={{
                    color: '#C92F38',
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 16,
                  }}>
                  {formatTime(secondsRemaining)} min
                </Text>
              </Text>
            </View>

            <View style={{ marginTop: 12, marginHorizontal: 45 }}>
              <View style={{ flexDirection: 'row' }}>
                <View
                  style={{
                    height: 5,
                    width: 5,
                    borderRadius: 8,
                    backgroundColor: '#4A4A4A',
                    marginTop: responsiveHeight(1),
                  }}
                />
                <Text
                  style={{
                    color: '#4A4A4A',
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 14,
                    marginLeft: 10,
                  }}>
                  Waiting time might go up if a person with a membership joins
                  the line.
                </Text>
              </View>

              <View style={{ flexDirection: 'row', marginTop: 10 }}>
                <View
                  style={{
                    height: 5,
                    width: 5,
                    borderRadius: 8,
                    backgroundColor: '#4A4A4A',
                    marginTop: responsiveHeight(1),
                  }}
                />
                <Text
                  style={{
                    color: '#4A4A4A',
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 14,
                    marginLeft: 10,
                  }}>
                  While waiting for{' '}
                  {data?.formdata?.callDetail?.consDetails?.name ||
                    `Consultant`}
                  , you can check out other features or join other astrologers
                  and get in line to wait for them.
                </Text>
              </View>
            </View>

            <MainButton
              title={'Okay'}
              onPress={getTime}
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
  );
};

export default CallAttendPopup;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF',
    borderWidth: 0.5,
    borderColor: '#C92F38',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  textStyle: {
    color: COLORS.BLACK,
    fontFamily: 'SF-Pro-Display-Regular',
    fontSize: 16,
  },
  textInputStyle: {
    borderBottomWidth: 0.6,
    borderBottomColor: 'rgba(74, 74, 74, 0.50)',
    paddingLeft: 0,
    paddingBottom: 3,
    paddingTop: 1,
    color: '#4A4A4A',
  },
  modalView: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    // height: Platform.OS === 'android' ? 410 : 415,
    width: '90%',
    paddingBottom: 20,
    paddingHorizontal: 15,
  },
});
