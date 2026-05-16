import React, {useEffect, useState} from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import FONTS from '../constants/Fonts';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import OtpInputs from 'react-native-otp-inputs';
import ContinueButton from './ContinueButton';
import { ENDPOINTS, _publicPost} from '../constants/Networking';
import ErrorToast from './ErrorToast';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useDispatch, useSelector} from 'react-redux';
import {calculateWidth} from '../constants/Dimensions';
import DeviceInfo from 'react-native-device-info';
import { API_URL } from '../utils/constants';

type props = {
  login?: boolean;
  visible: boolean;
  secondary?: boolean;
  handleModal: () => void;
  number: string;
  countryCode: string;
  handleSubmit: (_payload?: string) => Promise<void>;
  passPayload: boolean;
  handleTick?: (tick: boolean) => void;
};

const OTPModal = ({
  login,
  visible,
  secondary,
  handleModal,
  number,
  countryCode,
  handleSubmit,
  passPayload,
  handleTick,
  
  // requestPermissionAgainUntilGranted
}: props) => {
  const dispatch = useDispatch();

  const navigation = useNavigation();
  const route = useRoute();

  const {approved} = useSelector((state: any) => state.auth);

  const [tick, setTick] = useState(Platform.OS === 'ios'?false:true);
  const [otp, setOTP] = useState('');
  const [timer, setTimer] = useState(59);
  const [renderUI, setRenderUI] = useState(false);

  useEffect(() => {
    visible && triggerOTP(false);
  }, [visible]);

  useEffect(() => {
    visible && handleTimer();
  }, [timer]);

  const handleTimer = () => {
    setTimeout(() => {
      timer > 0 && setTimer(timer => timer - 1);
    }, 1000);
  };
  const triggerOTP = async (resend: boolean) => {
    const deviceToken = await DeviceInfo.getUniqueId();
    var url;
    if (resend) url = API_URL + ENDPOINTS.authStack.resendOTP;
    else url = API_URL + ENDPOINTS.authStack.triggerOTP;
    const _payload = {
      userType: 'cons',
      phonePrefix: countryCode,
      phone: number,
      deviceToken: deviceToken,
    };

    if (secondary) _payload['isSecondaryNumber'] = 'true';
    try {
      const response = await _publicPost(url, _payload);
 
      if (response.code == 200) {
        setRenderUI(true);
        setTimer(59);
        handleTimer();
      }
    } catch (error) {
      handleModal();
      if (
        error.response?.data?.code == 404 &&
        route.key.substring(0, route.key.indexOf('-')) == 'OnBoardPage'
      ) {
        navigation.navigate('WaitingContainer');
      } else ErrorToast(error);
    }
  };

  const verifyOTP = async () => {
    const _payload = {
      userType: 'cons',
      phonePrefix: countryCode,
      phone: number,
      otp: otp,
    };
    if(Platform.OS==='ios' && !tick){
      ErrorToast("Please accept terms and conditions");
      return
    }
    if (login) handleSubmit(_payload);
    else {
      const url = API_URL + '/'+ENDPOINTS.authStack.verifyOTP;
      try {
        if (secondary) _payload['isSecondaryNumber'] = 'true';
        const response = await _publicPost(url, _payload);

        if (response.code == 200) {
          handleModal();
          setRenderUI(false);
          passPayload ? handleSubmit(_payload) : handleSubmit();
        }
      } catch (error) {
        if (error?.response?.code == 404)
          navigation.navigate('WaitingContainer');
        else ErrorToast(error);
      }
    }
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={renderUI && visible}
      onRequestClose={handleModal}>
      <KeyboardAvoidingView behavior="padding" style={{flex: 1}}>
        <Pressable
          style={{
            flex: 1,
            flexDirection: 'column-reverse',
            backgroundColor: '#4A4A4A50',
          }}
          onPress={handleModal}>
          <Pressable style={styles.otpModalView} onPress={() => null}>
            <View style={{marginLeft: 33, marginTop: 30}}>
              <Text
                style={{
                  color: '#4E4E4E',
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 20,
                }}>
                Enter passcode
              </Text>
              <Text
                style={{
                  color: '#4E4E4E',
                  fontFamily: FONTS.FONT_REGULAR_ROBOTO,
                  fontSize: 16,
                  marginTop: 15,
                }}>
                We have sent a 4-digit passcode on your
              </Text>
              <Text
                style={{
                  color: '#4E4E4E',
                  fontFamily: FONTS.FONT_REGULAR_ROBOTO,
                  fontSize: 16,
                }}>
                mobile number +{countryCode}-{number}
              </Text>

              <View
                style={{
                  marginTop: 25,
                  height: responsiveHeight(10),
                  width: responsiveWidth(62),
                }}>
                <OtpInputs
                  handleChange={code => setOTP(code.toString())}
                  numberOfInputs={4}
                  autofillFromClipboard={false}
                  inputContainerStyles={{
                    backgroundColor: '##FFFFFF61',
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#4E4E4E',
                  }}
                  inputStyles={[
                    {
                      color: '#000',
                      textAlign: 'center',
                    },
                    Platform.OS === 'ios'
                      ? {
                          paddingLeft: 18,
                          paddingRight: 20,
                          paddingVertical: 15,
                        }
                      : {
                          paddingHorizontal: calculateWidth(2.5),
                          // paddingVertical: 0,
                        },
                  ]}
                />
              </View>
              <View></View>
              <View style={{flexDirection: 'row'}}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR_ROBOTO,
                    fontSize: 16,
                    color: '#4E4E4EE5',
                  }}>
                  Didn’t receive the code?{' '}
                </Text>
                <TouchableOpacity
                  onPress={() => triggerOTP(true)}
                  disabled={timer != 0}>
                  <Text
                    style={{
                      color: '#4E4E4E8C',
                      fontFamily: FONTS.FONT_REGULAR_ROBOTO,
                      fontSize: 16,
                    }}>
                    {timer == 0 ? 'Resend' : `${timer} secs`}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{flexDirection: 'row'}}>
                <TouchableOpacity
                  onPress={() => {
                    handleTick && handleTick(tick);
                    setTick(!tick);
                  }}>
                  <View
                    style={{
                      backgroundColor: '#FFF',
                      height: 20,
                      width: 20,
                      marginTop: 29,
                      borderRadius: 3,
                      borderWidth: 0.6,
                      borderColor: '#4E4E4E',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                    {tick ? (
                      <Image
                        source={require('../assets/icons/tick.png')}
                        style={{width: 11, height: 9}}
                      />
                    ) : null}
                  </View>
                </TouchableOpacity>
                <Text
                  style={{
                    marginTop: 23,
                    // marginLeft: 7,
                    fontSize: 12.9,
                    fontFamily: FONTS.FONT_REGULAR_ROBOTO,
                    color: '#4E4E4E',
                    // marginRight: 27,
                    marginLeft: calculateWidth(2),
                    marginRight: calculateWidth(10),
                  }}>
                 By signing In, you are agree to Vedic Meet's Terms & conditions and Privacy Policy
                </Text>
              </View>
            </View>
            <ContinueButton
              containerStyle={{marginTop: 32, marginHorizontal: 33}}
              disabled={otp.length != 4}
              onPress={verifyOTP}
            />
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default OTPModal;

const styles = StyleSheet.create({
  otpModalView: {
    backgroundColor: '#F6F6F6',
    height: 410,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
});
