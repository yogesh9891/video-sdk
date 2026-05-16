import { View, Text, Image, TextInput, ScrollView, TouchableOpacity, Platform, FlatList } from 'react-native'
import React, { useState, useEffect, useRef } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage';
import COLORS from '../../constants/Colors'
import IMAGES from '../../constants/Images'
import FONTS from '../../constants/Fonts'
import { StyleSheet } from 'react-native'
import MainButton from '../../components/ButtonComponent/MainButton'
import { _appScreens } from '../_names';
import RazorpayCheckout from 'react-native-razorpay';
import { RAZORPAY_TEST_KEY, RAZORPAY_LIVE_KEY } from '../../constants/GlobalConstants'
import { useDispatch, useSelector } from 'react-redux'
import { showLog, showToast } from '../../utils/functions/commons'
import { confirmPayment, decryptData, encryptData, getOrderId } from './mywalletApi'
// import { socket } from '../../../Socket'
import CommonHeader from '../../components/commonHeader'
import useUnifiedAnalytics from '../../hooks/useUnifiedAnalytics'
import controller from '../../utils/controller/_index'
import { setUser } from '../../store/slices/user'
import { useFocusEffect } from '@react-navigation/native'
import { BackHandler } from 'react-native'
import useUserIP from '../../hooks/useUserIP'
import { useModal } from '../../hooks/useModal'
import { ExtraCoinsModalJSX } from '../../components/uniques/commons'
import { GooglePayIcon, PhonePeIcon, SafeLockIcon } from '../../utils/icons'
import useFacebookEvents from '../../hooks/useFacebookAnalytics';
import { useAnalytics } from '../../hooks/useAnalytics';



const useTimer20Minutes = () => {
  const [timer, setTimer] = useState("20:00");
  const intervalRef = useRef();

  const { logCustomEvent, logPurchase } = useFacebookEvents('PaymentsPage');
  const { logPurchaseForGoogle, logEvent } = useAnalytics("PaymentsPage")
  function formatTimeLeft(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes < 10 ? "0" : ""}${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  }

  function getNext20MinSlotEnd(now) {
    const minute = now.getMinutes();
    const remainder = minute % 20;
    let slotStart = minute - remainder;
    let slotEndMinute = slotStart + 20;
    let slotEndHour = now.getHours();
    let slotEndDate = now.getDate();
    let slotEndMonth = now.getMonth();
    let slotEndYear = now.getFullYear();

    if (slotEndMinute >= 60) {
      slotEndMinute -= 60;
      slotEndHour += 1;
      if (slotEndHour >= 24) {
        slotEndHour = 0;
        // Also bump date
        const slotEnd = new Date(now);
        slotEnd.setHours(0, 0, 0, 0);
        slotEnd.setDate(slotEnd.getDate() + 1);
        slotEndDate = slotEnd.getDate();
        slotEndMonth = slotEnd.getMonth();
        slotEndYear = slotEnd.getFullYear();
      }
    }

    return new Date(
      slotEndYear,
      slotEndMonth,
      slotEndDate,
      slotEndHour,
      slotEndMinute,
      0,
      0
    );
  }

  useEffect(() => {
    function updateTimer() {
      const now = new Date();
      const slotEnd = getNext20MinSlotEnd(now);
      const msLeft = slotEnd - now;
      const display = msLeft > 0 ? formatTimeLeft(msLeft) : "00:00";
      setTimer(display);
    }

    updateTimer();

    intervalRef.current = setInterval(() => {
      updateTimer();
    }, 1000);

    return () => clearInterval(intervalRef.current);
  }, []);

  return timer;
}

const PaymentScreen = ({ navigation, route }) => {
  const { logEvent, logPurchaseEvent, logScreenView, logFTP } = useUnifiedAnalytics();
  const { logCustomEvent, logPurchase } = useFacebookEvents('PaymentsPage');
  const [_extraCoinsMdlMeta, openExtraCoinsMdl, closeExtraCoinsMdl, ExtraCoinsModal] = useModal();
  const expiresIn = useTimer20Minutes();
  const { ipAddress } = useUserIP();
  const _extraScreenProps = route?.params?.extraScreenProps;
  let data = route?.params?.data;
  let discount = route?.params?.discountPercentage
  let extraCoins = route?.params?.extraCoins;
  const dispatch = useDispatch();
  const userData = useSelector(it => it.userData?.userData);

  const makePayment = () => {
    logEvent('InitiateCheckout', {
      value: Number(data?.paidAmount),
      currency: "INR",
      fb_order_id: data?._id,
      // user_id: userData?._id,
      platform: Platform.OS,
    });
    // logCustomEvent('InitiateCheckout');
    // logCustomEvent('Checkout Initiated');


    let formData = new FormData();
    formData.append("paidAmount", Number(data?.paidAmount));
    formData.append("orderInitiateId", data?._id);
    formData.append("currency", "INR");
    formData.append("gst", data?.gst);
    formData.append("sgst", data?.sgst);
    formData.append("igst", data?.igst);
    formData.append("coins", (Number(data?.coins) || 0) + (Number(extraCoins) || 0));
    encryptData(formData).then(it => {
      if (it.success) {
        let formData = new FormData();
        formData.append("reqData", it?.result);
        getOrderId(formData).then(it => {
          if (it.success) {
            let formData = new FormData();
            formData.append("reqData", it?.result);
            decryptData(formData).then(it => {
              showLog(it);
              if (it?.success) {
                callRazorPay(it);
              }
            }).catch(err => {
              showLog(err)
            })
          }
        }).then(err => {
          showLog(err);
        })
      }
    }).catch(err => {
      showLog(err)
    })
  };

  const callRazorPay = (item) => {
    // return
    var options = {
      currency: 'INR',
      key: RAZORPAY_LIVE_KEY,
      amount: item?.result?.paidAmount * 100,
      name: 'Vedic Meet',
      order_id: item?.result?.orderId,//Replace this with an order_id created using Orders API.
      prefill: {
        email: userData?.email,
        contact: userData?.mobile,
        name: userData?.name
      },
      theme: { color: COLORS.PRIMARY_COLOR }
    }
    showLog(options)
    RazorpayCheckout.open(options).then(async (data) => {
      // handle success 

      // Check if this is first purchase (FTP)

      logPurchase(Number(item?.result?.paidAmount), "INR", {
        orderId: item?.result?.orderId,
        userId: userData?._id,
      });

      showToast("Payment Successfull");
      const { success, data: userResponse } = await controller.auth.verifyToken();
      if (success) {
        dispatch(setUser(userResponse.user));
      }

      if (_extraScreenProps?.from == 'consultant-direct-call') {
        navigation.reset({
          index: 0,
          routes: [{
            name: 'app',
            params: {
              screen: _appScreens.consultantDirectCall,
              params: {
                need1stFree5Minutes: true
              }
            }
          }],
        });
      } else {
        navigation.goBack();
      }
    }).catch((error) => {
      // handle failure
      logEvent('Checkout Failure', {
        purchase_amount: item?.result?.paidAmount,
        currency: "INR",
        order_id: item?.result?.orderId,
        user_id: userData?._id,
        reason: error?.message || 'Not Specified!'
      });
      if (_extraScreenProps?.from == 'consultant-direct-call') {
        navigation.navigate(_appScreens.topUp, {
          ...(_extraScreenProps?.from == 'consultant-direct-call' ? { from: 'consultant-direct-call' } : {}),
        })
      } else {
        navigation.goBack();
      }
      showToast("Payment failed");
    });
  }


  // Custom back handler for Payment screen - navigate to TopUp screen
  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        // Navigate specifically to TopUp screen
        // navigation.navigate(_appScreens.topUp);
        return true; // Prevent default back behavior
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);

      return () => subscription?.remove();
    }, [navigation])
  );

  useEffect(() => {
    if (extraCoins && extraCoins > 0) {
      openExtraCoinsMdl(extraCoins);
    }
  }, [extraCoins]);

  // Log screen view on mount
  useEffect(() => {
    logScreenView('PaymentsPage');
    //  add event add_to_cart
    logEvent('AddToCart', {
      value: Number(data?.paidAmount),
      item_name: 'Recharge',
      price: Number(data?.paidAmount),
      quantity: 1,
      currency: "INR",
      item_id: data?._id,
    });
  }, []);

  return (
    <>
      <CommonHeader
        title={'Payment Details'}
        navigation={navigation}
        onPressBack={() => navigation.navigate(_appScreens.topUp, {
          ...(_extraScreenProps?.from == 'consultant-direct-call' ? { from: 'consultant-direct-call' } : {}),
        })}
      />
      <ExtraCoinsModal
        extraStyles={{
          height: '100%',
          width: '100%',
          backgroundColor: 'rgba(255,255,255,0.4)',
          justifyContent: 'center'
        }}>
        <ExtraCoinsModalJSX
          onClose={closeExtraCoinsMdl}
          extraCoins={extraCoins}
          discount={discount}
        />
      </ExtraCoinsModal>
      <ScrollView>
        {/* <View
          style={[
            {
              marginBottom: 10,
              marginHorizontal: 24,
              marginTop: 22,
              borderWidth: 0.5,
              borderColor: '#4A4A4A',
              borderRadius: 16,
              borderStyle: 'dashed',
            },
            styles.boxShadow,
          ]}>
          {checkValue && value.length !== 0 ? (
            <Image
              source={IMAGES.VEDIC_MEET_ICON_PAYMENT1}
              style={{
                height: 60,
                width: 60,
                alignSelf: 'center',
                marginTop: 21,
              }}
            />
          ) : (
            <Image
              source={IMAGES.VEDIC_MEET_ICON_PAYMENT}
              style={{
                height: 80,
                width: 80,
                alignSelf: 'center',
                marginTop: 21,
              }}
            />
          )}

          <Text
            style={{
              fontFamily: FONTS.FONT_MEDIUM,
              color: '#4A4A4A',
              fontSize: 22,
              textAlign: 'center',
              marginTop: 6,
            }}>
            Vedic Meet
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              alignSelf: 'center',
              marginTop: 6,
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                color: '#0A0A0A',
                fontSize: 14,
                textAlign: 'center',
              }}>
              Personal Guidance
            </Text>


          </View>


          <View style={{ marginHorizontal: 30, paddingBottom: 30 }}>  </View>

        </View> */}
        <View
          style={[
            {
              marginBottom: 10,
              marginHorizontal: 24,
              marginTop: 22,
              borderWidth: 0.5,
              borderColor: '#4A4A4A',
              borderRadius: 16,
              borderStyle: 'dashed',
            },
            styles.boxShadow,
          ]}>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: 12,
              justifyContent: 'space-between',
              marginLeft: 25,
              marginRight: 25,

            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                color: '#4A4A4A',
                fontSize: 18,
                marginLeft: 1,
              }}>
              Total Amount
            </Text>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                color: '#4A4A4A',
                fontSize: 18,
              }}>
              ₹  {data?.rechargeAmount}
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginHorizontal: 24,
              marginTop: 12,
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                color: '#4A4A4A',
                fontSize: 18,
                marginLeft: 1,
              }}>
              GST ({data?.gst}%)

            </Text>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                color: '#4A4A4A',
                fontSize: 18,
              }}>
              ₹ {data?.finalGst}
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: 12,
              justifyContent: 'space-between',
              marginHorizontal: 24,

            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                color: '#4A4A4A',
                fontSize: 18,
                marginLeft: 1,
              }}>
              Total Payable Amount
            </Text>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                color: '#4A4A4A',
                fontSize: 18,
              }}>
              ₹ {data?.paidAmount}
            </Text>
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginLeft: 25,
              marginRight: 24,
              marginTop: 12,

            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_MEDIUM,
                color: '#4A4A4A',
                fontSize: 18,
              }}>
              Total Order
            </Text>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                color: '#4A4A4A',
                fontSize: 18,
              }}>
              <View style={{ paddingTop: 16, flexDirection: 'row', justifyContent: 'center' }}>
                <Image source={IMAGES.VEDIC_COIN} style={{ height: 20, width: 20, marginRight: 3, marginTop: 3 }} />
                <Text style={{ fontFamily: FONTS.FONT_MEDIUM, fontSize: 18, color: '#4A4A4A' }}> {Math.floor(data?.coins)}</Text>
                {extraCoins && extraCoins > 0 && (
                  <>
                    <Text style={{ fontFamily: FONTS.FONT_MEDIUM, fontSize: 18, color: '#4A4A4A', marginHorizontal: 8 }}>+</Text>
                    <Image source={IMAGES.VEDIC_COIN} style={{ height: 20, width: 20, marginRight: 3, marginTop: 3 }} />
                    <Text style={{ fontFamily: FONTS.FONT_MEDIUM, fontSize: 18, color: '#4A4A4A' }}>{extraCoins}</Text>
                  </>
                )}
              </View>

            </Text>
          </View>
          <View
            style={{
              borderWidth: 0.4,
              borderColor: '#4A4A4A80',
              marginTop: 20,
              marginHorizontal: 24
            }}
          />

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginHorizontal: 24, marginTop: 20, marginBottom: 20 }}>
            <SafeLockIcon />
            <Text style={{ fontFamily: FONTS.FONT_REGULAR, color: '#4A4A4A', fontSize: 14 }}>100% Safe and Secure</Text>
          </View>
        </View>

        {extraCoins && extraCoins > 0 &&
          <ExtraCoinHeroBox
            data={discount}
            amount={extraCoins}
            expiresIn={expiresIn}
            details={data}
            extraCoins={extraCoins}
          />}

        {/* <PaymentMethodsBox /> */}


      </ScrollView>
      <MainButton
        onPress={makePayment}
        title={`Pay now`}
        containerStyle={{ marginHorizontal: 24, marginBottom: 20 }}
      />
    </>
  );
}

export default PaymentScreen

const styles = StyleSheet.create({

  boxShadow: {
    backgroundColor: '#ffffff',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
    }),
  },
});

const ExtraCoinHeroBox = ({
  expiresIn = "20:00",
  data = {},
  details = {},
  extraCoins = 0
}) => (
  <View style={{
    marginHorizontal: 22,
    marginTop: 18,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#d4f8df',
  }}>
    {/* Top row: Icon + Text + Remove */}
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 18,
      justifyContent: 'space-between',
      backgroundColor: "#D4FFDA",
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingVertical: 8 }}>
        {/* Green Check Circle */}
        <View style={{
          backgroundColor: '#22c55e',
          width: 28,
          height: 28,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12,
        }}>
          {/* Use a check or tick SVG/icon here */}
          {/* Fallback to emoji if no icon */}
          {/* You can replace this with your icon */}
          <Text style={{ color: 'white', fontSize: 20, fontWeight: 'bold' }}>✓</Text>
        </View>
        <View>
          <Text style={{
            fontSize: 12,
            color: '#0b320f',
            fontWeight: '500'
          }}>
            {data || 0}% extra on recharge of ₹{details?.paidAmount}

          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', }}>
            <Text style={{
              color: '#129555',
              fontSize: 11,
              marginTop: 2,
              fontWeight: '500'
            }}>
              {extraCoins}
            </Text>
            <Image source={IMAGES.VEDIC_COIN} style={{ height: 8, width: 8, marginLeft: 2, marginTop: 2 }} />
            <Text style={{
              color: '#129555',
              fontSize: 11,
              marginTop: 2,
              fontWeight: '500'
            }}>
              Cashback in Vedic Meet wallet with this recharge
            </Text>
          </View>
        </View>
      </View>
    </View>
    {/* Bottom: expiry */}
    <View style={{
      backgroundColor: '#fff',
      elevation: 1,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,

      alignItems: 'center',
      paddingVertical: 14,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    }}>
      <Text style={{
        color: '#323232',
        fontSize: 15,
        fontWeight: '500'
      }}>
        Offer Expires in {expiresIn}  ⏳
      </Text>
    </View>
  </View>
);

const PaymentMethodsBox = () => {
  const _upis = [
    {
      icon: <PhonePeIcon />,
      label: "Phone Pe",
    },
    {
      icon: <GooglePayIcon />,
      label: "Google Pay",
    }
  ];

  return (
    <View style={{ marginTop: 12, marginHorizontal: 20 }}>
      <Text style={{
        color: '#757575',
        fontSize: 15,
        fontWeight: '500',
        marginLeft: 8,
        marginBottom: 10,
      }}>
        Pay via UPI
      </Text>
      <FlatList
        data={_upis}
        horizontal
        keyExtractor={(_, idx) => idx.toString()}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingLeft: 8 }}
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: '#fff',
              borderRadius: 12,
              elevation: 2,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.08,
              shadowRadius: 4,
              alignItems: 'center',
              justifyContent: 'center',
              width: 110,
              height: 118,
              marginRight: 12,
              marginBottom: 6,
              paddingVertical: 14,
              paddingHorizontal: 7,
            }}>
            <View style={{
              width: 48,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 11
            }}>
              {item.icon}
            </View>
            <Text style={{
              color: '#111',
              fontSize: 15,
              fontWeight: '400',
              textAlign: 'center'
            }}>
              {item.label}
            </Text>
          </View>
        )}
      />
    </View>
  );
}