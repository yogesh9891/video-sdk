import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import {
  responsiveHeight,
  responsiveFontSize,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import CustomButton from '../../components/CustomButton';
import FONTS from '../../constants/Fonts';
import Button from '../../components/Button';
import { useSelector } from 'react-redux';
import { ENDPOINTS, _delete, _put } from '../../constants/Networking';
import ErrorToast from '../../components/ErrorToast';
import FastImage from 'react-native-fast-image';
import { calculateHeight, calculateWidth } from '../../constants/Dimensions';
import FetchDetails from '../../constants/FetchDetails';
import { updateFCMToken, updateToken, updateUserData } from '../../store/slices/AuthSlice';
import { getUniqueId } from 'react-native-device-info';
import { store } from '../../store/root';
import { useAnalytics } from '../../hooks/useAnalytics';
import SimpleWrapper from '../../components/simple-wrapper';
import { API_URL, STORAGE_KEYS } from '../../utils/constants';
import { _appScreens } from '../../screens/_names';
import { navigate, navigationRef } from '../../screens/_index';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CommonActions } from '@react-navigation/native';
import { removeFcmToken } from '../../utils/firebase';

export const logOutAPI = async (data) => {
  const token = await AsyncStorage.getItem(STORAGE_KEYS.userToken);

  const response = await fetch(
    `${API_URL}/auth/log_out`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        "authorization": token,
      },
      body: JSON.stringify(data)
    },
  );
  return response.json();
}
const ProfilePage = ({ navigation }) => {
  const { logEvent } = useAnalytics('ProfilePage');


  const state = useSelector((state) => state.user);
  const { id, name, profileImage, accountName } = state.user;
  const FCMToken = useSelector((state) => state.auth.FCMToken);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);
  useEffect(() => {
    FetchDetails();
  }, []);
  const triggerLogout = async (type) => {
    try {
      const _payload = {
        userType: 'cons',
        logOutFrom: type,
        fcmToken: FCMToken,
        deviceToken: deviceToken,
      };

      const response = await logOutAPI(_payload);

      await AsyncStorage.removeItem('UserAlreadySignin');
      await AsyncStorage.removeItem('UserToken');
      await AsyncStorage.removeItem('UserData');
      await AsyncStorage.removeItem(STORAGE_KEYS.userToken);

      store.dispatch(updateToken(null));

      if (global.socket) {
        console.log("Socket i am herre 1");
        global.socket.off();
        console.log("Socket i am herre 2");
        global.socket.disconnect();
        console.log("Socket i am herre 3");
        global.socket.auth = null;
      }
      await removeFcmToken(FCMToken);
      const deviceToken = await getUniqueId();

      setLogoutVisible(false);
      setTimeout(() => {
        if (navigationRef.isReady()) {
          navigationRef.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'splash' }],
            })
          );
        }
      }, 300);
    } catch (error) {
      ErrorToast(error);
    }
  };

  const handleAccountDelete = async () => {
    const url = API_URL + ENDPOINTS.mainStack.deleteAccount;
    const _payload = {
      userType: 'cons',
    };
    try {
      const response = await _delete(url, _payload);
      response.code == 200 && handleLogout(navigation);
    } catch (error) {
      ErrorToast(error);
      setDeleteVisible(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <SimpleWrapper hideElevation={true} title="Settings" backType="home">
        <ScrollView showsVerticalScrollIndicator={false}>
          <Modal animationType="slide" transparent={true} visible={logoutVisible}>
            <TouchableWithoutFeedback onPress={() => setLogoutVisible(false)}>
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  flex: 1,
                  backgroundColor: '#4A4A4A50',
                }}>
                <View style={styles.logoutModalView}>
                  <View
                    style={{
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                      marginHorizontal: 25,
                    }}>
                    <View />
                    <Text
                      style={{
                        color: '#4A4A4A',
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 16,
                        marginTop: 22,
                      }}>
                      Logout
                    </Text>
                    <TouchableOpacity
                      style={{ marginTop: 22.79 }}
                      onPress={() => {
                        setLogoutVisible(false);
                      }}>
                      <Image
                        source={require('../../assets/icons/cross.png')}
                        style={{ width: 12, height: 12 }}
                      />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={{
                      backgroundColor: '#C92F38',
                      height: 44,
                      width: 259,
                      marginTop: 40,
                      marginHorizontal: 42,
                      borderRadius: 29,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    onPress={() => triggerLogout('single')}>
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        color: '#FFF',
                        fontSize: 16,
                      }}>
                      Logout from this device
                    </Text>
                  </TouchableOpacity>
                  <View style={{ flexDirection: 'row', marginHorizontal: 42 }}>
                    <View
                      style={{
                        height: 1,
                        backgroundColor: '#4A4A4A',
                        marginTop: 30,
                        width: 116,
                      }}
                    />

                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        color: '#4A4A4A',
                        fontSize: 20,
                        marginTop: 14,
                        marginHorizontal: 6,
                      }}>
                      or
                    </Text>

                    <View
                      style={{
                        height: 1,
                        backgroundColor: '#4A4A4A',
                        marginTop: 30,
                        width: 118,
                      }}
                    />
                  </View>

                  <TouchableOpacity
                    style={{
                      backgroundColor: '#C92F38',
                      height: 44,
                      width: 259,
                      marginTop: 12,
                      marginHorizontal: 42,
                      borderRadius: 29,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 38,
                    }}
                    onPress={() => triggerLogout('all')}>
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        color: '#FFF',
                        fontSize: 16,
                      }}>
                      Logout from all devices
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </Modal>

          <Modal animationType="slide" transparent={true} visible={deleteVisible}>
            <TouchableWithoutFeedback onPress={() => setDeleteVisible(false)}>
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  flex: 1,
                  backgroundColor: '#4A4A4A50',
                }}>
                <View style={styles.deleteModalView}>
                  <View
                    style={{
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                      marginHorizontal: 25,
                    }}>
                    <View />
                    <Text
                      style={{
                        color: '#4A4A4A',
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 16,
                        marginTop: 22,
                      }}>
                      Delete My Account
                    </Text>
                    <TouchableOpacity
                      style={{ marginTop: 22.79 }}
                      onPress={() => {
                        setDeleteVisible(false);
                      }}>
                      <Image
                        source={require('../../assets/icons/cross.png')}
                        style={{ width: 12, height: 12 }}
                      />
                    </TouchableOpacity>
                  </View>
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      color: '#4A4A4A',
                      fontSize: 16,
                      marginTop: 20,
                      marginHorizontal: 30,
                    }}>
                    Your app wallet coins will be lost forever if you delete your
                    account. Are you sure you want to do it?
                  </Text>

                  <View
                    style={{
                      flexDirection: 'row',
                      marginHorizontal: 1,
                      marginTop: 15,
                    }}>
                    <Button
                      value="Cancel"
                      textColor="#4A4A4A"
                      containerStyle={{
                        backgroundColor: '#E2E2E2',
                        marginLeft: 24,
                        marginRight: 7,
                        flex: 1,
                        marginTop: 9,
                        paddingBottom: 7,
                        paddingTop: 7,
                      }}
                      onPress={() => {
                        setDeleteVisible(false);
                      }}
                    />

                    <Button
                      value="Proceed"
                      textColor="#FFF"
                      containerStyle={{
                        marginLeft: 7,
                        marginRight: 24,
                        flex: 1,
                        marginTop: 9,
                        paddingBottom: 7,
                        paddingTop: 7,
                      }}
                      onPress={handleAccountDelete}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </Modal>

          <ScrollView>
            <View>
              <Text
                style={{
                  marginLeft: responsiveWidth(5),
                  color: '#4A4A4A',
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: responsiveFontSize(2.5),
                  marginTop: responsiveHeight(1.8),
                }}>
                Profile Information
              </Text>

              <TouchableOpacity
                style={styles.profileComponent}
                onPress={() => navigate(_appScreens.EditProfile)}>
                <View
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}>
                  <TouchableOpacity
                    style={{ flexDirection: 'row', alignItems: 'center' }}
                    onPress={() => navigate(_appScreens.EditProfile)}>
                    <FastImage
                      source={{ uri: profileImage }}
                      style={{ height: 70, width: 70, borderRadius: 50 }}
                      resizeMode={FastImage.resizeMode.cover}
                    />
                    <View style={{ flexDirection: 'column', marginLeft: 18 }}>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_MEDIUM,
                          color: '#4A4A4A',
                          fontSize: responsiveFontSize(3),
                          width: calculateWidth(45),
                        }}
                        numberOfLines={1}>
                        {accountName}
                      </Text>

                    </View>
                  </TouchableOpacity>
                  {/* <View style={styles.viewContainer}>
                    <Text style={{ color: '#4A4A4A' }}>View</Text>
                  </View> */}
                </View>
              </TouchableOpacity>
            </View>
            <View style={{ marginTop: responsiveHeight(1) }}>
              <CustomButton
                value="Gallery"
                src={require('../../assets/icons/GalleryIcon.png')}
                containerStyle={{
                  height: 24,
                  width: 24,
                  marginLeft: 16,
                  marginRight: 8,
                  marginVertical: 12,
                }}
                onPress={() => {
                  navigate(_appScreens.GalleryPage);
                }}
              />

              <CustomButton
                value="Bio"
                src={require('../../assets/icons/aboutIcon.png')}
                containerStyle={{
                  height: 22,
                  width: 22,
                  marginLeft: 17,
                  marginRight: 9,
                  marginVertical: 13,
                }}
                onPress={() => {
                  navigate(_appScreens.AboutUs);
                }}
              />

            </View>

            <View
              style={{
                backgroundColor: '#F4F4F4',
                marginTop: responsiveHeight(2.5),
                paddingVertical: 6,
              }}>
              <Text
                style={{
                  fontFamily: 'SF-Pro-Display-Regular',
                  marginRight: 4,
                  color: '#4A4A4A',
                  fontSize: responsiveFontSize(2.5),
                  marginLeft: responsiveWidth(5),
                }}>
                Payments
              </Text>
            </View>

            <View>
              <CustomButton
                value="Bank Details"
                src={require('../../assets/icons/bankdetailsIcon.png')}
                containerStyle={{
                  height: 30,
                  width: 30,
                  marginLeft: 13,
                  marginRight: 5,
                  marginVertical: 9,
                }}
                onPress={() => {
                  navigate(_appScreens.BankDetailsPage);
                }}
              />

              <CustomButton
                value="Pay Slip"
                src={require('../../assets/icons/paySlipIcon.png')}
                containerStyle={{
                  height: 26,
                  width: 26,
                  marginLeft: 15,
                  marginRight: 7,
                  marginVertical: 11,
                }}
                onPress={() => {
                  navigate(_appScreens.PaySlip);
                }}
              />

              <CustomButton
                value="Pan Card"
                src={require('../../assets/icons/panCardIcon.png')}
                containerStyle={{
                  height: 16,
                  width: 21,
                  marginLeft: 18,
                  marginRight: 9,
                  marginVertical: 16,
                }}
                onPress={() => {
                  navigate(_appScreens.UploadPanCard);
                }}
              />
            </View>

            <View
              style={{
                backgroundColor: '#F4F4F4',
                marginTop: responsiveHeight(2.5),
                paddingVertical: 6,
              }}>
              <Text
                style={{
                  fontFamily: 'SF-Pro-Display-Regular',
                  marginRight: 4,
                  color: '#4A4A4A',
                  fontSize: responsiveFontSize(2.5),
                  marginLeft: responsiveWidth(5),
                }}>
                Others
              </Text>
            </View>

            <View>
              <CustomButton
                value="Explore"
                src={require('../../assets/icons/bankdetailsIcon.png')}
                containerStyle={{
                  height: 30,
                  width: 30,
                  marginLeft: 13,
                  marginRight: 5,
                  marginVertical: 9,
                }}
                onPress={() => {
                  navigate(_appScreens.ExploreList);
                }}
              />
              <CustomButton
                value="Update Phone No"
                src={require('../../assets/icons/UpdatePhoneIcon.png')}
                containerStyle={{
                  height: 24,
                  width: 24,
                  marginLeft: 16,
                  marginRight: 12,
                  marginVertical: 12,
                }}
                onPress={() => {
                  navigate(_appScreens.UpdatePhoneNumber);
                }}
              />
              <CustomButton
                value="Customer Support"
                src={require('../../assets/icons/bankdetailsIcon.png')}
                containerStyle={{
                  height: 30,
                  width: 30,
                  marginLeft: 13,
                  marginRight: 5,
                  marginVertical: 9,
                }}
                onPress={() => {
                  navigate(_appScreens.TicketHistoryScreen);
                }}
              />
              <CustomButton
                value="Reviews"
                src={require('../../assets/icons/Reviews_01.png')}
                containerStyle={{
                  height: 30,
                  width: 30,
                  marginLeft: 13,
                  marginRight: 5,
                  marginVertical: 9,
                }}
                onPress={() => {
                  navigate(_appScreens.ReviewContainer);
                }}
              />

              <CustomButton
                value="Warning"
                src={require('../../assets/icons/Warning_01.png')}
                containerStyle={{
                  height: 30,
                  width: 30,
                  marginLeft: 13,
                  marginRight: 5,
                  marginVertical: 9,
                }}
                onPress={() => {
                  navigate(_appScreens.WarningContainer);
                }}
              />

              <CustomButton
                value="Followers"
                src={require('../../assets/icons/Followers_01.png')}
                containerStyle={{
                  height: 30,
                  width: 30,
                  marginLeft: 13,
                  marginRight: 5,
                  marginVertical: 9,
                }}
                onPress={() => {
                  navigate(_appScreens.FollowerContainer);
                }}
              />
              <CustomButton
                value="Offers"
                src={require('../../assets/icons/Offers_01.png')}
                containerStyle={{
                  height: 30,
                  width: 30,
                  marginLeft: 13,
                  marginRight: 5,
                  marginVertical: 9,
                }}
                onPress={() => {
                  navigate(_appScreens.OfferContainer);
                }}
              />

              {/* <CustomButton
                value="Terms & Conditions"
                src={require('../assets/icons/Terms&ConditionIcon.png')}
                containerStyle={{
                  height: 26,
                  width: 26,
                  marginLeft: 16,
                  marginRight: 10,
                  marginVertical: 11,
                }}
                onPress={() => {
                  navigation.navigate('TnCContainer');
                }}
              /> */}
            </View>

            <View
              style={{
                backgroundColor: '#F4F4F4',
                marginTop: responsiveHeight(2.5),
                paddingVertical: 6,
              }}></View>

            <View style={{ marginBottom: responsiveHeight(2) }}>
              <CustomButton
                value="Logout"
                disableBack
                src={require('../../assets/icons/LogoutIcon.png')}
                containerStyle={{
                  height: 18,
                  width: 18,
                  marginLeft: 19,
                  marginRight: 15.03,
                  marginVertical: 15,
                }}
                onPress={() => setLogoutVisible(true)}
              />

              <CustomButton
                value="Delete My Account"
                src={require('../../assets/icons/DeleteIcon.png')}
                containerStyle={{
                  height: 20,
                  width: 16,
                  marginLeft: 21,
                  marginRight: 13,
                  marginVertical: 13.73,
                }}
                onPress={() => {
                  setDeleteVisible(true);
                }}
              />
            </View>
          </ScrollView>

          {/* <View
          style={{
            height: 50,
            backgroundColor: 'white',
            shadowColor: 'transparent',
            backfaceVisibility: 'visible',
          }}></View> */}
        </ScrollView>
      </SimpleWrapper>
    </SafeAreaView>
  );
};

export default ProfilePage;

export const handleLogout = navigation => {
  console.log("handleLogout=======>");
  store.dispatch(updateToken(''));
  store.dispatch(
    updateUserData({
      id: '',
      name: '',
      email: '',
      profilePicture: '',
      highestQualification: '',
      degree: '',
      college: '',
      certificates: [],
      referCode: '',
      channelName: '',
      userName: '',

    }),
  );
  store.dispatch(updateFCMToken(''));
  navigation.replace('AuthNavigator');
};

const styles = StyleSheet.create({
  logoutModalView: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    height: 270,
  },
  deleteModalView: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    height: 225,
    marginHorizontal: 15,
  },
  profileComponent: {
    marginHorizontal: responsiveWidth(6),
    marginTop: responsiveHeight(3),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'baseline',
  },
  viewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: calculateWidth(1),
    backgroundColor: '#F4F4F4',
    paddingVertical: calculateHeight(0.5),
    paddingHorizontal: calculateWidth(3),
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: '#4A4A4A',
  },
});
