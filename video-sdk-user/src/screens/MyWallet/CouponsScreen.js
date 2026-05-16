import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
  FlatList,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import COLORS from '../../constants/Colors';
import IMAGES from '../../constants/Images';
import {
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import FONTS from '../../constants/Fonts';
import LinearGradient from 'react-native-linear-gradient';
import MainButton from '../../components/ButtonComponent/MainButton';
import { getCoupons } from './mywalletApi';
import { showLog, showToast } from '../../utils/functions/commons';
import Clipboard from '@react-native-clipboard/clipboard'
import { StatusBar } from 'react-native';
import { useAnalytics } from '../../hooks/useAnalytics';
import CommonHeader from '../../components/commonHeader';

const limit = 5;
const CouponsScreen = ({ navigation }) => {
  useEffect(() => {
    getCouponsList();
  }, []);
  const [modalcall, setmodalcall] = useState(false);
  const { logEvent } = useAnalytics("MyWallet_Reward_Screen");

  let [page, setPage] = useState(1);
  const [couponList, setCouponList] = useState('');
  const [totalCouponList, setTotalCouponList] = useState(0);
  const [selectedCoupon, setSelectedCoupon] = useState("");
  const getCouponsList = () => {
    getCoupons({ page, limit, couponType: 'COUPON' })
      .then(it => {
        console.log("coupons lis-----------t : ", JSON.stringify(it, null, 2))
        if (it?.success) {
          if (couponList?.length > 0 && page > 1) {
            setCouponList(item => [...item, ...it?.result?.list]);
            setTotalCouponList(it?.result?.total);
          } else {
            setCouponList(it?.result?.list);
            setTotalCouponList(it?.result?.total);
          }
        }
      })
      .catch(err => {
        showLog(err);
      });
  };
  const loadMoreData = () => {
    if (
      page <= Math.ceil(totalCouponList / limit) &&
      couponList?.length >= limit
    ) {

      page = page + 1;
      setPage(page);
      getCouponsList();
    }
  };
  const copyToClipboard = (textToCopy) => {
    Clipboard.setString(textToCopy);
    // You can add a message or perform other actions after copying.
    showToast('Text copied to clipboard!')

  };


  
const CouponExpiryCountdown = ({ endDate }) => {
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    if (!endDate) return;
    
    const expiry = new Date(endDate);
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
      
      let countdownStr = 'Coupon expires in ';
      if (days > 0) countdownStr += `${days}d `;
      countdownStr += `${hours}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
      
      setCountdown(countdownStr);
    }, 1000);
    
    return () => clearInterval(interval);
  }, [endDate]);

  return (
    <Text style={{ 
      color: '#FF9800', 
      fontSize: 20, 
      fontWeight: 'bold', 
      textAlign: 'center',
      fontFamily: FONTS.FONT_REGULAR,
    }}>
      {countdown}
    </Text>
  );
};


  return (
    <View style={styles.mainConatiner}>
      <CommonHeader navigation={navigation} title="Coupons" shouldGoBack={true} />
      {couponList?.length > 0 ?
        <FlatList
          data={couponList}
          showsVerticalScrollIndicator={false}
          keyExtractor={({ item, index }) => item?._id}
          renderItem={({ item, index }) => {
            return (
              <TouchableOpacity
                onPress={() => {
                  setTimeout(() => {
                    setmodalcall(true);
                  }, 500)
                  setSelectedCoupon(item);
                }}
                style={[
                  {
                    marginTop: 20,
                    marginHorizontal: 24,
                    height: 200,
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                    borderBottomRightRadius: 16,
                    borderBottomLeftRadius:16,
                    overflow: 'hidden',
                    marginBottom: (index === couponList?.length - 1) ? 30 : 0
                  },
                  styles.boxshadow,
                ]}>
                <Image
                  style={{ 
                    width: '100%', 
                    height: '100%',
                    position: 'absolute',
                    top: 0,
                    left: 0
                  }}
                  source={{
                    uri: item?.couponImage,
                  }}
                  resizeMode='cover'
                />
                {/* Expiry Countdown */}
                {item?.couponEndDate && (
                  <View style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    backgroundColor: 'rgba(0,0,0,0.7)',
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                  }}>
                    <CouponExpiryCountdown endDate={item.couponEndDate} />
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.1}
        /> :
        <Text style={{ fontFamily: FONTS.FONT_MEDIUM, fontSize: 22, color: COLORS.GRAY_29, textAlign: 'center', marginTop: 60 }}>No Coupons</Text>
      }

      {/* <TouchableOpacity
        style={[{
          marginTop: 20, marginHorizontal: 24, height: 91, borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          borderBottomRightRadius: 16,
        }, styles.boxshadow]}
        onPress={() => { setmodalcall(true) }}
      >
        <LinearGradient
          colors={['#8FCCDE', '#7A8ED7']}
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 0 }}
          style={[
            {
              flex: 1,
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              borderBottomRightRadius: 16,
            },

          ]}>
          <View style={{ flexDirection: 'row' }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 20,
                color: '#FFF',
                textAlign: 'center',
                marginLeft: 23,
                paddingVertical: 21,
              }}>
              PROMO {'\n'} CODE
            </Text>

            <View
              style={{
                height: 60,
                borderColor: '#FFFFFF',
                borderLeftWidth: 1,
                marginHorizontal: 19,
                marginVertical: 15,
                borderStyle: 'solid',
              }}
            />

            <View
              style={{
                flexDirection: 'column',
                paddingTop: 13,
                paddingBottom: 11,
              }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 20,
                  color: '#FFF',
                }}>
                Flat 20%
              </Text>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: '#FFF',
                }}>
                on every consultation
              </Text>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 12,
                  color: '#FFF',
                }}>
                Valid until : 20 Aug 2024
              </Text>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity> */}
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
            <View style={styles.modalView}>
              <LinearGradient
                colors={['#8FCCDE', '#7A8ED7']}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 0 }}
                style={[
                  {
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                  },
                ]}>
                <View
                  style={{
                    justifyContent: 'space-between',
                    flexDirection: 'row',
                    marginHorizontal: 10,
                  }}>
                  <View />
                  <Text
                    style={{
                      color: '#FFF',
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 20,
                      marginTop: 32,
                      marginBottom: 32,
                      textAlign: 'center',
                      marginLeft: responsiveWidth(7),
                    }}>
                    COUPON CODE
                  </Text>
                  <TouchableOpacity
                    style={{
                      marginTop: 10,
                      backgroundColor: '#FFF',
                      height: 30,
                      width: 30,
                      borderRadius: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    onPress={() => {
                      setmodalcall(false);
                    }}>
                    <Image
                      source={IMAGES.CLOSE_ICON}
                      style={{ width: 18, height: 18 }}
                    />
                  </TouchableOpacity>
                </View>
              </LinearGradient>

              <View style={{ marginTop: 18, marginLeft: 26 }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_MEDIUM,
                    fontSize: 20,
                    color: '#4A4A4A',
                    fontWeight: 500,
                  }}>
                  Flat {selectedCoupon?.couponDiscount}% OFF
                </Text>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 20,
                    color: '#4A4A4A',
                  }}>
                  on every consultation
                </Text>
              </View>

              <View
                style={{
                  borderWidth: 0.5,
                  borderColor: '#4A4A4A80',
                  borderRadius: 70,
                  marginHorizontal: 24,
                  flexDirection: 'row',
                  marginTop: 30,
                  backgroundColor: '#F4F4F4',
                  justifyContent: 'space-between',
                }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 16,
                    color: '#4A4A4A',
                    marginVertical: 8,
                    marginLeft: 15,
                  }}>
                  Code : {selectedCoupon?.couponCode}
                </Text>

                <MainButton
                  onPress={() => copyToClipboard(selectedCoupon?.couponCode)}
                  containerStyle={{
                    marginVertical: 0,
                    paddingVertical: 3,
                    width: 89,
                    borderRadius: 20,
                    borderWidth: 0.5,
                    borderColor: COLORS.PRIMARY_COLOR,
                  }}
                  textStyle={{ fontSize: 16 }}
                  title={'Copy'}
                />
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

export default CouponsScreen;

const styles = StyleSheet.create({
  mainConatiner: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
  },
  boxshadow: {
    backgroundColor: 'white',

    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  modalView: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    width: '90%',
    paddingBottom: 25,
  },
});
