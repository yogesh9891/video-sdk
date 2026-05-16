import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  TextInput,
  Modal,
  TouchableWithoutFeedback,
  Animated,
  BackHandler,
  ActivityIndicator,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import FastImage from 'react-native-fast-image';
import { QuickAppStoreReview, showLog, showToast, signOut, getValueFromAsyncStorage } from '../../utils/functions/commons';
import { sendFeedback } from './feedbackApi';
import { useDispatch, useSelector } from 'react-redux';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { getAvailableAmount } from '../../redux/features/paymentSlice';
import { useAnalytics } from '../../hooks/useAnalytics';
import FONTS from '../../constants/Fonts';
import { COLORS, API_URL, STORAGE_KEYS } from '../../utils/constant';
import IMAGES from '../../constants/Images';
import MainButton from '../../components/ButtonComponent/MainButton';
import { _appScreens } from '../_names';
import CommonHeader from '../../components/commonHeader';
import { goBack, navigate } from '../_index';
import { sendFeedbackIndividual } from '../PopularConsultant/PopularConsultantAPI';
import RNRestart from 'react-native-restart';
import controller from '../../utils/controller/_index';
import { launchImageLibrary } from 'react-native-image-picker';
import { UploadIcon } from '../../utils/icons';
import axiosInstance from '../../utils/axios';

const Feedback = ({ route }) => {

  useAnalytics("Feedback_Screen");
  const navigation = useNavigation();

  const [star, setStar] = useState(0);
  const [modalcall, setmodalcall] = useState(false);
  const [review, setReview] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [waitlistStatus, setWaitlistStatus] = useState(null);
  const [isUploadingScreenshot, setIsUploadingScreenshot] = useState(false);

  const ratingOptions = [
    { label: 'Terrible', image: IMAGES.TERRIBLE, value: 1 },
    { label: 'Bad', image: IMAGES.BAD, value: 2 },
    { label: 'Ok', image: IMAGES.OKAY, value: 3 },
    { label: 'Good', image: IMAGES.GOOD, value: 4 },
    { label: 'Great', image: IMAGES.GREAT, value: 5 },
  ];

  const consultantRequestFormId = route?.params?.consultantRequestFormId;

  const submitFeedback = async () => {
    if (star === 5 || star === 4) {
      await QuickAppStoreReview();
    }

    let formData = new FormData();
    formData.append('rating', star);
    formData.append('review', review);
    sendFeedback(formData)
      .then(it => {
        showToast(it?.message);
        if (it?.success) {
          setmodalcall(true);
        } else if (item?.code == 404 && !isSigningOut) {
          signOut({ navigation });
          setIsSigningOut(true);
          return;
        }
        RNRestart.restart();
      })
      .catch(err => {
        RNRestart.restart();
      });
  };

  const submitIndividualFeedback = async () => {

    if (star === 5 || star === 4) {
      await QuickAppStoreReview();
    }

    let data = {
      consultantRequestFormId: consultantRequestFormId,
      review: review,
      rating: star,
    };
    if (data.rating && data.review) {
      sendFeedbackIndividual(data)
        .then(it => {
          showToast(it?.message);
          if (it?.success) {
            setmodalcall(true);
          } else if (item?.code == 404 && !isSigningOut) {
            signOut({ navigation });
            setIsSigningOut(true);
            return;
          }
          RNRestart.restart();
        })
        .catch(err => {
          RNRestart.restart();
        });
    }
  };

  const renderEmojiRatings = () => (
    <View style={styles.emojiRow}>
      {ratingOptions.map(option => (
        <TouchableOpacity
          key={option.value}
          style={styles.emojiOption}
          onPress={() => setStar(option.value)}
          activeOpacity={0.8}
        >
          <View style={[styles.emojiCircle, star === option.value && styles.emojiCircleSelected]}>
            <Image
              source={option.image}
              style={styles.emojiImage}
            />
          </View>
          <Text style={styles.emojiLabel}>
            {option.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const fetchWaitlistStatus = async () => {
    const { success, data } = await controller.sessions.waitlistStatus();
    if (success) {
      setWaitlistStatus(data);
      if (data?.isUserAlreadyHasPlaystoreReview) {
        setIsUploadingScreenshot(false);
      } else {
        setIsUploadingScreenshot(true);
      }
    }
  }

  // Add BackHandler listener to handle hardware back button
  React.useEffect(() => {

    fetchWaitlistStatus();

    const onBackPress = () => {
      RNRestart.restart();
      return true; // prevent default behavior
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);

    return () => {
      subscription.remove();
    };
  }, []);

  if (isUploadingScreenshot) {
    return <CongratulationsModal
      visible={isUploadingScreenshot}
      onClose={() => {
        setIsUploadingScreenshot(false);
      }}
    />;
  }
  return (
    <>
      <CommonHeader
        title={'Feedback'}
        navigation={navigation}
        onPressBack={() => {
          RNRestart.restart();
        }}
        style={{ backgroundColor: COLORS.white }}
        rightSpace={true}
      />
      <View style={{ height: 4, backgroundColor: '#D9D9D9' }} />
      <KeyboardAwareScrollView>
        <View style={{ flex: 1, marginBottom: 30 }}>
          <View style={{ marginHorizontal: 24, marginTop: 15, alignItems: 'center' }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 24,
                color: COLORS.black,
                fontWeight: 500,
              }}>
              How was your experience
            </Text>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 24,
                color: COLORS.black,
                fontWeight: 500,
              }}>
              with Vedic Meet?
            </Text>

            <Image
              source={star ? ratingOptions[star - 1].image : IMAGES.FEEDBACK_SMILEY}
              style={{ width: 150, height: 150, marginTop: 24, marginLeft: -12 }}
            />
            <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 20, color: COLORS.black, fontWeight: 500, marginTop: 12 }}>
              {star ? ratingOptions[star - 1].label : 'Just Blushing'}
            </Text>
            <View style={styles.container}>
              {renderEmojiRatings()}
            </View>
          </View>

          <View style={{ marginHorizontal: 24 }}>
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
                color: COLORS.black,
              }}
              value={review}
              onChangeText={setReview}
              multiline={true}
              placeholder="Write something for us"
              placeholderTextColor={COLORS.black}
            />
          </View>
        </View>
      </KeyboardAwareScrollView>
      <View style={{ backgroundColor: '#F8F8F880', paddingTop: 30 }}>
        <MainButton
          onPress={() => {
            if (consultantRequestFormId) submitIndividualFeedback();
            else submitFeedback();
          }}
          title={'Submit'}
          containerStyle={{ borderRadius: 37, marginHorizontal: 24, bottom: 20 }}
        />
      </View>
      <Modal animationType="slide" transparent={true} visible={modalcall}>
        <TouchableWithoutFeedback
          onPress={() => {
          }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              backgroundColor: '#4A4A4A30',
            }}>
            <View style={styles.modalView}>
              <TouchableOpacity
                style={{ marginTop: 16 }}
                onPress={() => {
                  navigation.navigate(_appScreens.home);
                  setmodalcall(false);
                }}>
                <Image
                  source={IMAGES.BACK_ICON}
                  style={{ width: 22, height: 20, marginLeft: 24, marginTop: 20 }}
                />
              </TouchableOpacity>

              <View style={{ marginHorizontal: 24, marginTop: 76 }}>
                <FastImage
                  source={IMAGES.THUMBS_UP_GIF}
                  style={{ height: 100, width: 200, marginLeft: -65 }}
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_MEDIUM,
                    fontSize: 32,
                    color: '#4A4A4A',
                    fontWeight: 500,
                  }}>
                  Thank You
                </Text>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 16,
                    color: '#484848',
                  }}>
                  Your feedback helps us to improve{' '}
                </Text>
                <TouchableOpacity
                  style={{
                    alignSelf: 'flex-start',
                    marginTop: 20,
                    marginLeft: 2,
                  }}
                  onPress={() => {
                    goBack();
                    setmodalcall(false);
                  }}>
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 20,
                      color: '#CD2F38',
                    }}>
                    Back to home
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
};

export default Feedback;


export const CongratulationsModal = ({ visible, onClose }) => {
  const [uploading, setUploading] = useState(false);
  const [isVisible, setIsVisible] = useState(visible);
  const { textMessages } = useSelector(item => item?.app);
  const [tab, setTab] = useState(1); // 1: screenshot, 2: congratulations 

  useEffect(() => {
    setIsVisible(visible);
  }, [visible]);

  const handleUpload = async () => {
    try {
      const options = {
        mediaType: 'photo',
        quality: 1,
        includeBase64: false,
      };

      const response = await launchImageLibrary(options);

      if (response.didCancel) {
        return;
      }

      if (response.error) {
        return;
      }

      if (!response.assets || response.assets.length === 0) {
        return;
      }

      const imageUri = response.assets[0].uri;
      const imageType = response.assets[0].type || 'image/jpeg';
      const imageName = response.assets[0].fileName || 'review_screenshot.jpg';

      setUploading(true);

      // Create form data for upload
      const formData = new FormData();
      formData.append('type', 'review_screenshot');
      formData.append('file', {
        uri: imageUri,
        type: imageType,
        name: imageName,
      });

      const { success, data } = await axiosInstance.post(
        `/v1/user/session/upload-playstore-screenshot`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      if (success) {
        setTab(2);
      }
    } catch (error) {
      setUploading(false);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal animationType="slide" transparent={true} visible={isVisible} onRequestClose={null}>
      <TouchableWithoutFeedback onPress={null}>
        <View style={congratsStyles.modalOverlay}>
          <View style={congratsStyles.modalContent}>
            {tab == 1 && <>
              <Text style={congratsStyles.congratulationsText}>
                {textMessages?.playstore_review_upload_0}
              </Text>
              <Text style={congratsStyles.descriptionText}>
                {textMessages?.playstore_review_upload_1}
              </Text>

              <TouchableOpacity
                style={congratsStyles.uploadButton}
                onPress={handleUpload}
                disabled={uploading}
                activeOpacity={0.8}
              >
                {uploading ? (
                  <ActivityIndicator color="#CD2F38" size="small" />
                ) : (
                  <>
                    <UploadIcon w={20} c={"#CD2F38"} />
                    <Text style={congratsStyles.uploadButtonText}>upload</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={congratsStyles.skipButton}
                onPress={() => {
                  setIsVisible(false);
                  if (onClose) onClose();
                }}
                activeOpacity={0.7}
              >
                <Text style={congratsStyles.skipButtonText}>Skip</Text>
              </TouchableOpacity>
            </>}

            {tab == 2 && <View style={{ alignItems: 'center', gap: 20, marginTop: 34 }}>
              <Text style={congratsStyles.descriptionText}>
                {textMessages?.playstore_review_upload_2}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setIsVisible(false);
                  if (onClose) onClose();
                  navigate('app', {
                    screen: _appScreens.home,
                    params: { screen: 'ConsultancyScreen' }
                  });
                }}
                style={{
                  backgroundColor: '#D93025',
                  paddingVertical: 12,
                  paddingHorizontal: 40,
                  borderRadius: 25,
                  width: '100%',
                  alignItems: 'center'
                }}
              >
                <Text style={{
                  color: '#ffffff',
                  fontSize: 16,
                  fontWeight: '500',
                  textAlign: 'center'

                }}>
                  Consult Now
                </Text>
              </TouchableOpacity>
            </View>}
          </View>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  subtitle: {
    color: '#666',
    marginBottom: 10,
  },
  modalView: {
    backgroundColor: '#FFF',
    height: '100%',
    width: '100%',
  },
  emojiCircleSelected: {
    backgroundColor: '#2563eb33', // more visible blue
  },
  emojiImage: {
    width: 40,
    height: 40,
    opacity: 0.9,
  },
  emojiLabel: {
    fontSize: 14,
    color: '#888',
  },
  progressBarContainer: {
    width: 300, // Fixed width for better control
    height: 8,
    backgroundColor: '#D9D9D9',
    borderRadius: 4,
    marginTop: 20,
    overflow: 'visible', // Allow handle to overflow
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#CD2F38',
    borderRadius: 4,
  },
  progressBarHandle: {
    position: 'absolute',
    top: -6, // Center vertically
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#CD2F38',
    transform: [{ translateX: -10 }], // Center horizontally
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  emojiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 10,
  },
  emojiOption: {
    alignItems: 'center',
    marginHorizontal: 8,
  },
  emojiCircle: {
    borderRadius: 30,
    padding: 4,
    backgroundColor: '#fff',
    marginBottom: 2,
  },
});

const congratsStyles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  congratulationsText: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 32,
    color: '#CD2F38',
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  descriptionText: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
    color: COLORS.black,
    textAlign: 'center'
  },
  uploadButton: {
    marginTop: 24,
    backgroundColor: '#E5E5E5',
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: 16,
  },
  uploadIcon: {
    width: 20,
    height: 20,
    marginRight: 8,
    tintColor: '#CD2F38',
  },
  uploadButtonText: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 18,
    color: '#CD2F38',
    fontWeight: '500',
    marginLeft: 8
  },
  skipButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  skipButtonText: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
    color: COLORS.black,
    textAlign: 'center',
  },
});