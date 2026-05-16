import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import React, { useState, useEffect } from 'react';
import MainButton from '../../components/ButtonComponent/MainButton';
import {
  getValueFromAsyncStorage,
  showLog,
} from '../../utils/functions/commons';
import FONTS from '../../constants/Fonts';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import { Image } from 'react-native';
import IMAGES from '../../constants/Images';
import { useSelector } from 'react-redux';
import COLORS from '../../constants/Colors';
import CustomButton from '../../components/ButtonComponent/CustomButton';
import { deleteAccount, logOut } from './SettingScreenApi';
import useUnifiedAnalytics from '../../hooks/useUnifiedAnalytics';
import { _appScreens } from '../_names';
import LogoutModal from '../../components/MenuModal/LogoutModal';
import { STORAGE_KEYS } from '../../utils/constant';
import { removeFcmToken, signOut } from '../../utils/commons';
import CommonHeader from '../../components/commonHeader';
import RNRestart from 'react-native-restart';

const SettingsScreen = ({ navigation }) => {
  const { logEvent, logScreenView } = useUnifiedAnalytics();
  
  // Log screen view on mount
  useEffect(() => {
    logScreenView('Settings');
  }, []);
  const userData = useSelector(item => item?.user?.user);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [modalcall, setmodalcall] = useState(false);

  const logOutfromDevice = () => {
    const body = new FormData();
    body.append('logOutFrom', 'all');
    body.append('userType', 'user');

    logOut(body)
      .then(item => {
        if (item?.success || item?.code == 404) {
          setLogoutVisible(false);
          signOut({ navigation });
        }
      })
      .catch(err => {
        showLog(err);
      });
  };
  const logOutfromOneDevice = async () => {
    const body = new FormData();
    let token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    console.log("token", getValueFromAsyncStorage(STORAGE_KEYS.userToken));

    // remove fcm token firebase o
    await removeFcmToken(userData?.device?.fcmToken?.[0]);
    // Try to parse userData if it's a string
    if (typeof userData === 'string') {
      try {
        userData = JSON.parse(userData);
      } catch (e) {
        console.log("Error parsing userData:", e);
      }
    }

    body.append('logOutFrom', 'single');
    body.append('userType', 'user');
    body.append('fcmToken', token);
    body.append('deviceToken', userData?.device?.uuid?.[0] || '');
    console.log("body", body);
    logOut(body)
      .then(item => {
        if (item?.success || item?.status == 404) {
          setLogoutVisible(false);
          signOut({ navigation });
        }
      })
      .catch(err => {
        console.log(err);
      });
  };

  const deleteUser = () => {
    deleteAccount({ userType: 'user' })
      .then(async (item) => {
        console.log("item====", item);
        if (item?.success) {
          signOut({ navigation });
          RNRestart.restart();
        } else if (item?.status == 404) {
          signOut({ navigation });
          RNRestart.restart();
        }
      })
      .catch(err => {
        console.log(err);
      });
  };

  console.log("userData", userData);

  return (
    <>
      <CommonHeader navigation={navigation} title="Settings" />
      <View style={styles.mainContainer}>
        <View style={{ flex: 1, marginHorizontal: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View>
              <Image
                style={{ height: 60, width: 60, borderRadius: 30 }}
                source={
                  (userData?.profileImage && { uri: userData?.profileImage }) ||
                  IMAGES.PROFILE_IMAGE
                }
              />
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 20,
                  color: COLORS.GRAY_29,
                }}>
                {userData?.name || `Dear`}
              </Text>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: COLORS.GRAY_29,
                }}>
                Id no: {userData?.referId}
              </Text>
            </View>
          </View>
          <CustomButton
            value="Terms and Conditions"
            // src={IMAGES.LOGOUT_ICON}
            textStyle={{
              marginLeft: 21,
              marginRight: 13,
            }}
            onPress={() =>
              navigation.navigate(_appScreens.termsAndConditionsScreen)
            }
          />

            <CustomButton
              value="Privacy Policy"
              // src={IMAGES.DELETE_ICON}
              textStyle={{
                marginLeft: 21,
                marginRight: 13,
              }}
              onPress={() =>
                navigation.navigate(_appScreens.privacyPolicyScreen)
              }
            />
            <CustomButton
              value="Refund Policy"
              // src={IMAGES.DELETE_ICON}
              textStyle={{
                marginLeft: 21,
                marginRight: 13,
              }}
              onPress={() =>
                navigation.navigate(_appScreens.refundPolicyScreen)
              }
            />
            <CustomButton
              value="About Us"
              textStyle={{
                marginLeft: 21,
                marginRight: 13,
              }}
              onPress={() =>
                navigation.navigate(_appScreens.AboutUs)
              }
            />
          <View
            style={{
              backgroundColor: '#F4F4F4',
              marginTop: responsiveHeight(2.5),
              paddingVertical: 6,
              marginHorizontal: -25,
            }}></View>

          <View style={{ marginBottom: responsiveHeight(2) }}>
            <CustomButton
              onPress={() => setLogoutVisible(true)}
              value="Logout"
              src={IMAGES.LOGOUT_ICON}
              containerStyle={{
                height: 18,
                width: 18,
                marginLeft: 19,
                marginRight: 15.03,
                marginVertical: 15,
              }}
            />

            <CustomButton
              value="Delete My Account"
              src={IMAGES.DELETE_ICON}
              containerStyle={{
                height: 20,
                width: 16,
                marginLeft: 21,
                marginRight: 13,
                marginVertical: 13.73,
              }}
              onPress={() => setmodalcall(true)}
            />
          </View>
        </View>

      </View>
      <LogoutModal
        logoutVisible={logoutVisible}
        setLogoutVisible={setLogoutVisible}
        onPressSingleDevice={() => {
          logOutfromOneDevice();
        }}
        onPressAll={() => {
          logOutfromDevice();
        }}
      />

      <Modal animationType="slide" transparent={true} visible={modalcall}>
        <TouchableWithoutFeedback
          onPress={() => {
            setmodalcall(false);
          }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              backgroundColor: '#4A4A4A30',
            }}>
            <TouchableWithoutFeedback>
              <View style={styles.modalView}>
                <View
                  style={{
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
                      marginTop: 20,
                      marginLeft: responsiveWidth(4),
                    }}>
                    Delete My Account
                  </Text>
                  <TouchableOpacity
                    style={{ marginTop: 20, marginRight: -5 }}
                    onPress={() => {
                      setmodalcall(false);
                    }}>
                    <Image
                      source={IMAGES.CLOSE_ICON}
                      style={{ width: 18, height: 18 }}
                    />
                  </TouchableOpacity>
                </View>

                <View style={{ marginHorizontal: 38 }}>
                  <Text
                    style={{
                      color: '#4A4A4A',
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      marginTop: 20,
                    }}>
                    Your app wallet coins will be lost forever if you delete
                    your account. Are you sure you want to do it?
                  </Text>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginTop: 30,
                    marginHorizontal: 25,
                  }}>
                  <View style={{ flex: 1, marginRight: 14 }}>
                    <MainButton
                      title={'Cancel'}
                      onPress={() => {
                        setmodalcall(false);
                      }}
                      containerStyle={{
                        paddingVertical: 7,
                        borderRadius: 30,
                        backgroundColor: '#E2E2E2',
                      }}
                      textStyle={{ fontSize: 18, color: '#4A4A4A' }}
                    />
                  </View>

                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <MainButton
                      title={'Proceed'}
                      onPress={() => {
                        setmodalcall(false), deleteUser();
                      }}
                      containerStyle={{
                        paddingVertical: 7,
                        borderRadius: 30,
                        backgroundColor: '#C92F38',
                      }}
                      textStyle={{ fontSize: 18, color: '#FFFFFF' }}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
};

export default SettingsScreen;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    paddingTop: 24,
    backgroundColor: COLORS.WHITE,
    // justifyContent:'center'
  },
  modalView: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    width: '90%',
    paddingBottom: 25,
  },
});
