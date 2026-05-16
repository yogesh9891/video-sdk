import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import Header from '../../components/Header';
import FONTS from '../../constants/Fonts';
import MobileInputContinue from '../../components/MobileInputContinue';
import Button from '../../components/Button';
import {calculateHeight, calculateWidth} from '../../constants/Dimensions';
import { ENDPOINTS, _get, _post, _put} from '../../constants/Networking';
import ErrorToast from '../../components/ErrorToast';
import OTPModal from '../../components/OTPModal';
import Toast from 'react-native-toast-message';
import {AddSkillModal} from '../../components/AddSkillModal';
import { useAnalytics } from '../../hooks/useAnalytics';
import { API_URL } from '../../utils/constants';
import { useIsFocused } from '@react-navigation/native';
import { ScrollView } from 'react-native-gesture-handler';

const UpdatePhoneNumber = ({navigation}) => {
  const {logEvent} = useAnalytics('UpdatePhoneNumber');

  const numberRef = useRef('');
  const countryCodeRef = useRef('91');
  const [primaryCountryCode, setPrimaryCountryCode] = useState('91');
  const [primarynumber, setPrimaryNumber] = useState('');
  const [secondaryCountryCode, setSecondaryCountryCode] = useState('91');
  const [secondaryNumber, setSecondaryNumber] = useState('');
  const [otpModalVisible, setOTPModalVisible] = useState(false);
  const [requestNumber, setRequestNumber] = useState('');
  const [mobileVerified, setMobileVerified] = useState({
    primary: false,
    secondary: false,
  });
  const [pendingStatus, setPendingStatus] = useState(false);
  const [loading, setLoading] = useState(false);
  const [buttonStatus, setButtonStatus] = useState(false);
  const [requestData, setRequestData] = useState({});

  const isFocused = useIsFocused()
  const verifyButtonStyles = (verified) => ({
    textColor: verified ? '#000' : '#fff',
    backgroundColor: verified ? '#E2E2E2' : '#C92F38',
  });

  const primaryVerifyButtonStyles = useMemo(() => {
    return verifyButtonStyles(mobileVerified.primary);
  }, [mobileVerified.primary]);
  const secondaryVerifyButtonStyles = useMemo(() => {
    return verifyButtonStyles(mobileVerified.secondary);
  }, [mobileVerified.secondary]);

  useEffect(() => {
    setLoading(true);
    fetchDetails();
    fetchRequestStatus();
  }, [isFocused]);

  const fetchDetails = async () => {
    const url = API_URL + ENDPOINTS.mainStack.fetchDetails;
    try {
      const response = await _get(url);
      
      // Check if response exists and has data
      if (response && response.data) {
        const data = response.data;
        
        // Check if primary mobile is verified (assuming it's verified if details.phone exists)
        if (data.details && data.details.phone) {
          setPrimaryCountryCode(data.details.phonePrefix || '+91');
          setPrimaryNumber(data.details.phone);
          setMobileVerified(mobileVerified => ({
            ...mobileVerified,
            primary: true,
          }));
        }
        
        // For secondary mobile, we'll need to check if there's a secondary phone field
        // Since the response doesn't show secondary mobile fields, we'll keep the default behavior
        // You may need to adjust this based on your actual API response structure

        if (data.details && data.details.secondaryMobile) {
          setSecondaryCountryCode(data.details.secondaryMobileCountryCode || '91');
          setSecondaryNumber(data.details.secondaryMobile);
          setMobileVerified(mobileVerified => ({
            ...mobileVerified,
            secondary: true,
          }));
        }
      }
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };
 const fetchRequestStatus = async () => {
  const url = API_URL + ENDPOINTS.mainStack.fetchMobileRequestDetaila;
  try {
    const response = await _get(url);
    console.log("Request status", response);
    
    if (response.code === 200) {
      // Get the latest request from the response
      if( response.result.details.approveStatus === 1){
        setButtonStatus(true);
          try {
            const newData = JSON.parse(response.result.details.newData);
              setRequestNumber(newData.mobile);
              console.log("requestNumber=====>", newData.mobile);
          } catch (parseError) {
            console.log("Error parsing newData:", parseError);
          }
        }
      }
      else{
        setButtonStatus(false);
      }
        setRequestData(response.result.details);
  } catch (error) {
    console.log("Request status error", error);
  }
 }
  const handleModal = () => {
    otpModalVisible && fetchDetails();
    setOTPModalVisible(!otpModalVisible);
  };

  const handleSubmit = async () => {
    console.log("iam here")
    const url = API_URL + ENDPOINTS.mainStack.requestManagement;
    const _payload = {
      requestType: 'PHONE',
      countryCode: countryCodeRef.current,
      mobile: numberRef.current,
    };
    try {
      const response = await _post(url, _payload);
      if (response && response.data && response.data.code === 200) {
        Toast.show({
          type: 'success',
          text1: 'Request has been send to the admin.',
        });
        handleModal();
        navigation.goBack();
      }
    } catch (error) {
      // ErrorToast(error);
    }
  };
console.log("requestData=====>", requestNumber)
  return (
    <Header heading="Update Phone Number" elevation backType="home">
      {loading ? (
        <ActivityIndicator
          animating
          color="#CD2F38"
          style={{top: calculateHeight(45)}}
        />
      ) : (
        <>
          <ScrollView style={{flex: 1}}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: Platform.OS == 'android' ? 14 : 10,
                color: '#4A4A4A80',
                marginHorizontal: 36,
                // marginTop: 16,
                marginBottom: calculateHeight(1),
                textAlign: 'center',
              }}>
              You will get call and chat alert on these numbers
            </Text>

            <View
              style={{
                backgroundColor: '#fff',
                width: '100%',
                // marginTop: 11,
                flexDirection: 'row',
                paddingBottom: calculateHeight(1),
              }}>
              <View style={{width: '100%', backgroundColor: '#F4F4F4'}}>
                <Text
                  style={{
                    color: '#4A4A4A',
                    fontFamily: FONTS.FONT_REGULAR,
                    fontWeight: '500',
                    fontSize: 18,
                    marginLeft: 24,
                    // marginTop: 15.78,
                  }}>
                  Primary Number
                </Text>
                <View
                  style={{
                    flexDirection: 'column',
                    gap :24,
                    // justifyContent: 'space-between',
                    paddingTop: calculateHeight(1),
                    paddingBottom: calculateHeight(2),
                  }}>
                  <MobileInputContinue
                    value={primarynumber}
                    onChangeText={setPrimaryNumber}
                    countryCode={primaryCountryCode}
                    selectedValue={setPrimaryCountryCode}
                    editable={false}
                    maxLength={10}
                    containerStyle={{
                      // width: calculateWidth(60),
                      // height: calculateHeight(5.5),
                      borderRadius: 5,
                      marginLeft: 24,
                      marginRight: 10,
                      backgroundColor: 'white',
                    }}
                  />

                  <TouchableOpacity
                    style={{
                      backgroundColor:
                        primaryVerifyButtonStyles.backgroundColor,
                        height: calculateHeight(5.5),
                        width: calculateWidth(25),
                        alignSelf:"center",
                        // marginTop: calculateHeight(10),
                        borderRadius: 8,
  
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                    disabled={
                      primarynumber.length < 10 || mobileVerified.primary
                    }
                    onPress={() => {
                      numberRef.current = primarynumber;
                      countryCodeRef.current = primaryCountryCode;
                      handleModal();
                    }}>
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 16,
                        color: primaryVerifyButtonStyles.textColor,
                      }}>
                      Verify
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View
              style={{
                backgroundColor: '#fff',
                width: '100%',
                // marginTop: 9,
                flexDirection: 'row',
                // paddingBottom: calculateHeight(3),
              }}>
              <View
                style={{
                  width: '100%',
                  marginVertical: calculateHeight(1),
                  backgroundColor: '#F4F4F4',
                }}>
                <Text
                  style={{
                    color: '#4A4A4A',
                    fontFamily: FONTS.FONT_REGULAR,
                    fontWeight: '500',
                    fontSize: 18,
                    marginLeft: 24,
                    // marginTop: 15.78,
                  }}>
                  Secondary Number
                </Text>
                <Text style={{color: 'red', fontSize: 12, marginLeft: 24, marginTop: 5}}>
                  {requestData.approveStatus === 1 ? "Pending" : ""}
                </Text>
                <View
                  style={{
                    flexDirection: 'column',
                    gap :24,
                    // justifyContent: 'space-between',
                    paddingTop: calculateHeight(1), 
                    paddingBottom: calculateHeight(2),
                  }}>
                   
                  <MobileInputContinue
                    value={requestNumber || secondaryNumber}
                    onChangeText={value => {
                      mobileVerified.secondary &&
                        setMobileVerified({
                          ...mobileVerified,
                          secondary: false,
                        });
                      setSecondaryNumber(value);
                    }}
                    countryCode={secondaryCountryCode}
                    selectedValue={setSecondaryCountryCode}
                    maxLength={10}
                    editable={!mobileVerified.secondary||requestNumber}
                    containerStyle={{
                      // width: calculateWidth(70),
                      // height: calculateHeight(10),
                      borderRadius: 5,
                      marginLeft: 24,
                      marginRight: 10,
                      backgroundColor: 'white',
                    }}
                  />

                  <TouchableOpacity
                    style={{
                      backgroundColor:
                        secondaryVerifyButtonStyles.backgroundColor,
                      height: calculateHeight(5.5),
                      width: calculateWidth(25),
                      alignSelf:"center",
                      // marginTop: calculateHeight(10),
                      borderRadius: 8,

                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    disabled={
                      secondaryNumber.length < 10 || mobileVerified.secondary || buttonStatus
                    }
                    onPress={() => {
                      numberRef.current = secondaryNumber;
                      countryCodeRef.current = secondaryCountryCode;
                      handleModal();
                    }}>
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 16,
                        color: secondaryVerifyButtonStyles.textColor,
                      }}>
                      Verify
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>

          <View style={{flexDirection: 'row', marginHorizontal: 1,marginBottom:calculateHeight(1)}}>
            <Button
              value="Cancel"
              textColor="#4A4A4A"
              containerStyle={{
                backgroundColor: '#E2E2E2',
                marginLeft: 24,
                marginRight: 7,
                flex: 1,
                marginTop: 9,
              }}
              onPress={() => navigation.goBack()}
            />
            <Button
              value="Save"
              textColor="#FFF"
              containerStyle={{
                marginLeft: 7,
                marginRight: 24,
                flex: 1,
                marginTop: 9,
              }}
              onPress={() => navigation.goBack()}
            />
          </View>
          <OTPModal
            visible={otpModalVisible}
            secondary
            handleModal={handleModal}
            number={numberRef.current}
            countryCode={countryCodeRef.current}
            handleSubmit={handleSubmit}
            passPayload={false}
          />
        </>
      )}
      {pendingStatus && (
        <AddSkillModal
          heading="Status"
          information="Your request for pan card approval is pending from admin."
          handleModal={() => {
            setPendingStatus(false);
            navigation.goBack();
          }}
          okayButton
        />
      )}
    </Header>
  );
};

export default UpdatePhoneNumber;

