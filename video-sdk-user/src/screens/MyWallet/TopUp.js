import {
  View, Text, Image, StyleSheet, StatusBar, ScrollView, TouchableOpacity, Platform, TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import React from 'react';
import COLORS from '../../constants/Colors';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';

import { useEffect, useState } from 'react';
import { showLog, showToast, signOut } from '../../utils/functions/commons';
import { useSelector } from 'react-redux';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import MainButton from '../../components/ButtonComponent/MainButton';
import { confirmPhonePePayment, decryptData, getTransactionHistory, initPayment, initiatePayment } from './mywalletApi';
import { FormSuccess, handlePress } from '../HomeScreen/home';
import useUnifiedAnalytics from '../../hooks/useUnifiedAnalytics';
import { _appScreens } from '../_names';
import PhonePePaymentSDK from 'react-native-phonepe-pg';
import { useIsFocused } from '@react-navigation/native';
import controller from '../../utils/controller/_index';

const limit = 10;

const TopUps = ({ navigation, route }) => {
  const { logEvent, logScreenView, logCheckoutInitiate } = useUnifiedAnalytics();

  const { wallet: availableCoin } = useSelector(it => it?.user?.user);
  const rechargeOption = useSelector(it => it?.userData?.rechargeOptions);
  const minimumRechargeAmount = useSelector(it => it?.user?.minimumRechargeAmount);
  const [customAmount, setCustomAmount] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);
  let [page, setPage] = useState(0);
  const [transactionList, setTransactionList] = useState([]);
  const [totalConsultationTaken, setTotalConsultationTaken] = useState(1);
  const isFocused = useIsFocused();
  const _screenProps = route?.params;

  useEffect(() => {
    if (isFocused) {
      page = 1;
      setPage(page);
      getHistory();
      logScreenView('Top_Ups');
      fetchWaitlistStatus();
    }
  }, []);

  const fetchWaitlistStatus = async () => {
    const { success, data } = await controller.sessions.waitlistStatus();
    if (success) {
      setTotalConsultationTaken(data?.totalConsultationTaken);
    }
  }

  const getHistory = () => {
    getTransactionHistory({ page, limit })
      .then(it => {
        if (it?.success) {
          if (transactionList?.length > 0 && page > 1) {
            setTransactionList(item => [...item, ...it?.result?.list]);
          } else {
            setTransactionList(it?.result?.list);
          }
        }
      })
      .catch(err => {
        showLog(err);
      });
  };

  const handlePayment = item => {
    if (!item?.rechargeCoins && customAmount < minimumRechargeAmount) {
      showToast(`Please enter an amount above ${minimumRechargeAmount}`);
      return;
    } else if (isNaN(customAmount)) {
      showToast('Only numbers allowed');
      return;
    } else if (item?.code == 404 && !isSigningOut) {
      signOut({ navigation });
      setIsSigningOut(true);
      return;
    }
    let data = item?.rechargeCoins
      ? {
        coins: `${item?.rechargeCoins}`,
        rechargeId: `${item?._id}`,
        paidAmount: `${item?.rechargeDiscount}`,
      }
      : {
        paidAmount: `${customAmount}`,
      };


    initPayment(data)
      .then(it => {
        if (it?.success) {
          let formData = new FormData();
          formData.append('reqData', it?.result);
          decryptData(formData)
            .then(it => {
              if (it.success) {
                let _extraCoins = item?.discountPercentage ? Math.round((item?.rechargeDiscount * (item?.discountPercentage / 100)) * 10) / 10 : 0;
                navigation.navigate(_appScreens.paymentScreen, {
                  data: it?.result,
                  discountPercentage: item?.discountPercentage,
                  ...(item?.rechargeCoins && item?.discountPercentage ? {
                    extraCoins: _extraCoins
                  } : {}),
                  ...(_screenProps ? {
                    extraScreenProps: _screenProps,
                  } : {})
                });
                setCustomAmount('');
              }
            })
            .catch(err => {
              showLog(err);
            });
        }
      })
      .catch(err => {
        showLog(err);
      });
  };

  const handlePhonePeTestPayment = async () => {
    try {
      const initiatePaymentData = await initiatePayment({
        amount: 100,
        mobileNumber: '8700328993',
        email: 'test@test.com',
        shortName: 'Test',
      });


      // Extract data from backend response
      // Backend returns: { code, success, message, result: { success, data: { orderId, token, state, expireAt } } }
      const paymentData = initiatePaymentData?.result?.data;

      if (!paymentData || !initiatePaymentData?.success || !initiatePaymentData?.result?.success) {
        throw new Error(initiatePaymentData?.message || 'Payment initiation failed');
      }

      // Extract orderId and token from PhonePe API response
      const { orderId, token, state, expireAt } = paymentData;

      if (!orderId) {
        throw new Error('Order ID not received from payment gateway');
      }

      console.log("Payment Data:", { orderId, token, state, expireAt });

      // Determine environment (SANDBOX or PRODUCTION)
      // You can pass this from backend or determine based on API URL
      const environment = 'PRODUCTION'; // Change to 'PRODUCTION' for production
      const merchantId = 'VEDICMEONLINE'; // Your merchant ID

      // Generate a unique flowId for tracking (recommended: merchant user Id or UUID)
      const flowId = `FLOW_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // 1️⃣ Initialize SDK
      // init(environment: string, merchantId: string, flowId: string, enableLogging: boolean)
      const initResult = await PhonePePaymentSDK.init(
        environment || 'PRODUCTION',
        merchantId,
        flowId,
        true // Enable logging for development, set to false in production
      );

      console.log("SDK Initialization Result:", initResult);

      if (!initResult) {
        throw new Error('SDK initialization failed');
      }

      // 2️⃣ Construct JSON request body as per PhonePe SDK v2 payment flow
      // Payload structure: { orderId, merchantId, token, paymentMode: { type: "PAY_PAGE" } }
      const requestPayload = {
        orderId: orderId, // PhonePe generated orderId from Create Order API response
        merchantId: merchantId, // Merchant ID provided by PhonePe
        token: token || '', // Order Token received in Create Order API response
        paymentMode: {
          type: "PAY_PAGE" // For Standard Checkout
        }
      };

      // 3️⃣ Convert JSON to string as required by PhonePe SDK
      const requestJsonString = JSON.stringify(requestPayload);

      console.log("PhonePe Request JSON:", requestJsonString);

      // 4️⃣ Start Transaction - Pass JSON string in request parameter
      // startTransaction(request: string, appSchema: string | null)
      const result = await PhonePePaymentSDK.startTransaction(
        requestJsonString, // JSON string containing orderId, merchantId, token, and paymentMode
        Platform.OS === 'ios' ? 'com.vedicmeet.userApp' : null // iOS URL scheme (set in Info.plist), null for Android
      );

      console.log('Payment Result:', result);

      if (result?.status === 'SUCCESS') {
        showToast('Payment Successful');
        // Handle successful payment
      } else if (result?.status === 'FAILURE') {
        showToast(result?.error || 'Payment failed');
      } else if (result?.status === 'INTERRUPTED') {
        showToast('Payment was interrupted');
      } else {
        showToast(result?.error || 'Payment failed');
      }
      try {
        await confirmPhonePePayment({
          merchantOrderId: orderId,
        });
      } catch (err) {
        console.error('Payment error:', err);
        // showToast(err.message || 'Payment failed');
      }
    } catch (err) {
      console.error('Payment error:', err);
      showToast(err.message || 'Payment failed');
    }
  };

  // Find the first offer with expiry
  const expiryOffer = Array.isArray(rechargeOption) && rechargeOption.find(item => item.rechargeOfferExpiry);
  // All other offers (excluding the expiry one)
  const otherOffers = Array.isArray(rechargeOption)
    ? rechargeOption.filter(item => !item.rechargeOfferExpiry || item._id !== expiryOffer?._id)
    : [];

  const _isNotToBackFromScreen = (_screenProps?.from == 'consultant-direct-call');

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled">
        <View style={styles.mainConatiner}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={{ position: 'relative', backgroundColor: '#c92f38', height: 250, width: '100%' }}>
            </View>
            <View style={{
              position: 'absolute',
              top: Platform.OS === 'ios' ? (StatusBar.currentHeight || 0) + 70 : (10),
              left: 20,
              zIndex: 2,
              width: '90%'
            }}>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <TouchableOpacity
                  onPress={() => {
                    handlePress();
                    navigation.goBack()
                  }}
                  style={{
                    padding: 10,
                    display: _isNotToBackFromScreen ? 'none' : 'flex',
                  }}>
                  <Image
                    style={{
                      height: 45,
                      width: 45,
                    }}
                    source={IMAGES.NEW_BACK_ICON}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
                <Text style={{ color: COLORS.WHITE, fontSize: 24, fontFamily: FONTS.FONT_REGULAR, fontWeight: '500' }}>Wallet</Text>
                <TouchableOpacity
                  onPress={() => {
                    handlePress();
                    navigation.navigate(_appScreens.mywallet)
                  }}
                  style={{
                    padding: 10,
                    display: _isNotToBackFromScreen ? 'none' : 'flex',
                  }}>
                  <Image
                    style={{
                      height: 25,
                      width: 25,
                      tintColor: COLORS.WHITE,
                    }}
                    source={IMAGES.CONSULTATION_HISTORY_ICON}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginTop: 30,
                }}>
                <View>
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      color: COLORS.WHITE,
                      opacity: 0.5,
                    }}>
                    Available Balance
                  </Text>

                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 9, gap: 10 }}>
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 36,
                        color: COLORS.WHITE,
                      }}>
                      {Number(availableCoin || 0).toFixed(2)}
                    </Text>
                    <Image
                      source={IMAGES.VEDIC_COIN}
                      style={{
                        height: 37,
                        width: 37,
                        marginRight: 8,
                        marginTop: Platform.OS == 'android' ? responsiveHeight(0.5) : 0,
                      }}
                    />
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    handlePress();
                    // navigation.navigate(NAVIGATION_KEYS.TOPUP_SCREEN)
                  }}
                >
                </TouchableOpacity>
              </View>
            </View>


            <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 20, color: '#4A4A4A', marginTop: 15, marginHorizontal: 24, fontWeight: '500' }}>
              Choose Recharge Options
            </Text>

            {/* Expiry Offer Box (styled like grid, but full width, with expiry countdown above price row) */}
            {expiryOffer && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  handlePress();
                  handlePayment(expiryOffer);
                }}
                style={{
                  borderWidth: 1,
                  borderRadius: 12,
                  borderColor: '#E8E8E8',
                  width: '85%',
                  backgroundColor: 'white',
                  marginTop: 10,
                  marginHorizontal: '7.5%',
                  overflow: 'hidden',
                  alignSelf: 'center',
                }}
              >
                <View
                  style={{
                    paddingVertical: 12,
                    paddingHorizontal: 8,
                    alignItems: 'center',
                  }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                    <Image
                      source={IMAGES.VEDIC_COIN}
                      style={{ height: 24, width: 24, marginRight: 4 }}
                    />
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_MEDIUM,
                        fontSize: 18,
                        color: '#4A4A4A',
                      }}>
                      {expiryOffer.rechargeCoins}
                    </Text>
                  </View>
                </View>
                {/* Countdown above price row */}
                <View style={{ alignItems: 'center', marginBottom: 2 }}>
                  <ExpiryCountdown expiryDate={expiryOffer.rechargeOfferExpiry} />
                </View>
                <View
                  style={{
                    backgroundColor: '#FFE0E0',
                    paddingVertical: 6,
                    paddingHorizontal: 8,
                    flexDirection: 'row',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 6,
                  }}>
                  {expiryOffer.rechargeDiscount && expiryOffer.rechargeDiscount < expiryOffer.rechargeAmount && (
                    <View style={{ position: 'relative', flexDirection: 'row', alignItems: 'center' }}>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_REGULAR,
                          fontSize: 12,
                          color: '#4A4A4A',
                          textDecorationLine: 'line-through',
                        }}>
                        {expiryOffer.rechargeAmount}
                      </Text>
                      <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{ height: 12, width: 12, marginLeft: 2 }}
                      />
                      <View
                        style={{
                          position: 'absolute',
                          top: '50%',
                          left: -2,
                          right: -2,
                          height: 1,
                          backgroundColor: '#4A4A4A',
                        }}
                      />
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 12,
                        color: '#C92F38',
                      }}>
                      {expiryOffer.rechargeDiscount || expiryOffer.rechargeAmount}
                    </Text>
                    <Image
                      source={IMAGES.VEDIC_COIN}
                      style={{ height: 12, width: 12, marginLeft: 2 }}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            )}

            <View
              style={{
                marginHorizontal: 24,
                flexWrap: 'wrap',
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 15,
              }}>


              {Array.isArray(rechargeOption) && rechargeOption.length > 0
                ? [...rechargeOption]
                  .sort((a, b) => {
                    const aValue = a?.rechargeDiscount ?? a?.rechargeAmount;
                    const bValue = b?.rechargeDiscount ?? b?.rechargeAmount;
                    return aValue - bValue;
                  })
                  .map((item, index) => {

                    let _isToShow = false;
                    if (item?.applicableOnConsultationComplete == totalConsultationTaken) {
                      _isToShow = true;
                    } else if (totalConsultationTaken >= 2 && item?.applicableOnConsultationComplete == 3) {
                      _isToShow = true;
                    }

                    if (_isToShow) {
                      return (
                        <TouchableOpacity
                          key={item?._id}
                          onPress={() => {
                            handlePress();
                            handlePayment(item)
                          }}
                          style={[{
                            borderWidth: 1,
                            borderRadius: 12,
                            borderColor: '#C8F7C8',
                            width: responsiveWidth(26),
                            backgroundColor: 'white',
                            marginTop: 10,
                            marginHorizontal: 5,
                            overflow: 'hidden',
                          }]}>
                          <View
                            style={{
                              paddingVertical: 12,
                              paddingHorizontal: 8,
                              alignItems: 'center',
                            }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                              {/* <Image
                            source={IMAGES.VEDIC_COIN}
                            style={{
                              height: 24,
                              width: 24,
                              marginRight: 4,
                            }}
                          /> */}
                              <Text
                                style={{
                                  fontFamily: FONTS.FONT_MEDIUM,
                                  fontSize: 18,
                                  color: '#4A4A4A',
                                }}>
                                ₹ {item?.rechargeDiscount || item?.rechargeAmount}
                              </Text>
                            </View>
                          </View>

                          <View
                            style={{
                              backgroundColor: '#C8F7C8',
                              paddingVertical: 6,
                              paddingHorizontal: 8,
                              flexDirection: 'row',
                              justifyContent: 'center',
                              alignItems: 'center',
                              gap: 6,
                            }}>
                            {/* {item?.rechargeDiscount && item?.rechargeDiscount < item?.rechargeAmount && (
                          <View style={{ position: 'relative' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                              <Text
                                style={{
                                  fontFamily: FONTS.FONT_REGULAR,
                                  fontSize: 12,
                                  color: '#4A4A4A',
                                }}>
                                {item?.rechargeAmount}
                              </Text>
                              <Image
                                source={IMAGES.VEDIC_COIN}
                                style={{ height: 12, width: 12, marginLeft: 2 }}
                              />
                            </View>
                            <View
                              style={{
                                position: 'absolute',
                                top: '50%',
                                left: -2,
                                right: -2,
                                height: 1,
                                backgroundColor: '#4A4A4A',
                              }}
                            />
                          </View>
                        )} */}
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                              <Text
                                style={{
                                  fontFamily: FONTS.FONT_REGULAR,
                                  fontSize: 12,
                                  fontWeight: 500,
                                  color: '#4CAF50',
                                }}>
                                {item?.discountPercentage ? item?.discountPercentage + '% Extra' : 'No Offer'}
                              </Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    }
                    return null;
                  }) : null}
            </View>



            <View
              style={{
                marginTop: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    height: 7,
                    width: 7,
                    borderRadius: 110,
                    backgroundColor: COLORS.BLACK,
                  }}
                />
                <View
                  style={{
                    borderWidth: 0.8,
                    width: responsiveWidth(37),
                    borderColor: COLORS.BLACK,
                  }}
                />
              </View>

              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 18,
                  color: COLORS.BLACK,
                  marginHorizontal: 10,
                }}>
                or
              </Text>

              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    borderWidth: 0.8,
                    width: responsiveWidth(37),
                    borderColor: COLORS.BLACK,
                  }}
                />
                <View
                  style={{
                    height: 7,
                    width: 7,
                    borderRadius: 110,
                    backgroundColor: COLORS.BLACK,
                  }}
                />
              </View>
            </View>

            <View
              style={{
                marginHorizontal: 24,
                marginTop: 24,
                marginBottom: 30,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}>
              <TextInput
                keyboardType="numeric"
                value={customAmount}
                onChangeText={it => setCustomAmount(it)}
                style={{
                  flex: 1,
                  height: 48,
                  borderWidth: 0.5,
                  borderColor: '#4A4A4A',
                  borderRadius: 10,
                  backgroundColor: '#FFF',
                  color: '#4A4A4A',
                  paddingLeft: 17,
                  fontSize: 16,
                  fontFamily: FONTS.FONT_REGULAR,
                }}
                placeholder="Enter an amount"
                placeholderTextColor={'#4A4A4A80'}
              />
              {customAmount && (
                <View
                  style={{
                    height: 48,
                    borderWidth: 0.5,
                    borderColor: '#4A4A4A',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                  }}>
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    <Text
                      style={{
                        color: '#4A4A4A',
                        fontSize: 18,
                        fontFamily: FONTS.FONT_REGULAR,
                        textAlignVertical: 'center',
                      }}>
                      {parseInt(customAmount)}
                    </Text>
                    <Image
                      source={IMAGES.VEDIC_COIN}
                      style={{ height: 20, width: 20, marginRight: 3, marginTop: 3 }}
                    />
                  </View>
                  <Text style={{ fontSize: 12, textAlign: 'center', color: COLORS.BLACK }}>Coins</Text>
                </View>)}
            </View>


          </ScrollView>
          <View style={[{ backgroundColor: '#FFF' }]}>

            <MainButton
              onPress={() => {
                FormSuccess();
                handlePayment({})
              }}
              containerStyle={{
                marginVertical: 10,
                borderRadius: 50,
                borderWidth: 0.5,
                borderColor: COLORS.PRIMARY_COLOR,
                marginHorizontal: 24,
              }}
              title={'Proceed'}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

function ExpiryCountdown({ expiryDate }) {
  const [countdown, setCountdown] = React.useState('');
  React.useEffect(() => {
    if (!expiryDate) return;
    const expiry = new Date(expiryDate);
    const interval = setInterval(() => {
      const now = new Date();
      const diff = expiry - now;
      if (diff <= 0) {
        setCountdown('Expired');
        clearInterval(interval);
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      let countdownStr = 'Offer expires in ';
      if (days > 0) countdownStr += `${days}d `;
      countdownStr += `${hours}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
      setCountdown(countdownStr);
    }, 1000);
    return () => clearInterval(interval);
  }, [expiryDate]);
  return (
    <Text style={{ color: '#FF9800', fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginBottom: 0 }}>{countdown}</Text>
  );
}

const styles = StyleSheet.create({
  mainConatiner: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
    paddingBottom: 16
  },
});

export default TopUps;
