import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Linking,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import COLORS from '../../constants/Colors';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import FONTS from '../../constants/Fonts';
import {
  responsiveHeight,
} from 'react-native-responsive-dimensions';
import { useSelector } from 'react-redux';
import { decryptData, getTransactionHistory, initPayment } from './mywalletApi';

import { handlePress } from '../HomeScreen/home';
import IMAGES from '../../constants/Images';
import { useAnalytics } from '../../hooks/useAnalytics';
import { showLog } from '../../utils/functions/commons';
import { _appScreens } from '../_names';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
import { useIsFocused } from '@react-navigation/native';
import { openDrawer } from '../_index';
import useAppSetters from '../../hooks/useAppSetters';
import MainButton from '../../components/ButtonComponent/MainButton';
import { SafeAreaView } from 'react-native-safe-area-context';
import CommonHeader from '../../components/commonHeader';

const limit = 10;


const MyWallet = ({ navigation, route }) => {
  const { logEvent } = useAnalytics("Mywallet_Screen");

  const { wallet: availableCoin } = useSelector(it => it?.user?.user);
  const isFocused = useIsFocused();

  const { fetchLatestUser } = useAppSetters();
  // Check if user came from drawer
  const fromDrawer = route?.params?.fromDrawer || false;
  let [page, setPage] = useState(0);
  const [transactionList, setTransactionList] = useState([]);
  const [transactionListTotal, setTransactionTotalList] = useState(0);

  const loadMoreData = () => {
    if (
      page < Math.ceil(transactionListTotal / limit) &&
      transactionList?.length >= limit
    ) {
      const nextPage = page + 1;
      setPage(nextPage);
      getHistory();
    }
  };

  const getHistory = () => {
    getTransactionHistory({ page, limit })
      .then(it => {
        if (it?.success) {
          if (transactionList?.length > 0 && page > 1) {
            setTransactionList(prevList => [...prevList, ...it?.result?.list]);
            setTransactionTotalList(it?.result?.total);
          } else {
            setTransactionList(it?.result?.list);
            setTransactionTotalList(it?.result?.total);
          }
        }
      })
      .catch(err => {
        showLog(err);
      });
  };

  const SentInvoice = async url => {
    const supported = await Linking.canOpenURL(url);

    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert(`Don't know how to open this URL: ${url}`);
    }
  };

  useEffect(() => {
    if (isFocused) {
      page = 1;
      setPage(page);
      getHistory();
      fetchLatestUser();
    }
  }, [isFocused]);

  return <>
    <CommonHeader
      title="Transactions"
      icon={IMAGES.NEW_SUPPORT_ICON}
      iconColor={COLORS.WHITE}
      iconStyle={{ height: 20, width: 20, marginRight: 12 }}
      onPressRightButton={() => {
        handlePress();
        navigation.navigate(_appScreens.TicketHistoryScreen);
      }}
    />


    {/* <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: 23,
          marginHorizontal: 28,
          justifyContent: 'space-evenly',
        }}>


        <TouchableOpacity
          style={{ flexDirection: 'column', alignItems: 'center' }}
          onPress={() => {
            handlePress();
            navigation.navigate(_appScreens.topUp)
          }}>
          <View
            style={[
              {
                paddingVertical: 16,
                paddingHorizontal: 16,
                borderWidth: 0.5,
                borderColor: COLORS.WHITE,
                borderRadius: 12,
                backgroundColor: COLORS.WHITE,
                alignItems: 'center',
                justifyContent: 'center',
              },
              styles.component4,
            ]}>
            <Image
              source={IMAGES.TOPUP_ICON}
              style={{ height: 30, width: 30 }}
              resizeMode="contain"
              tintColor={'#C92F38'}
            />
          </View>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 12,
              color: '#4A4A4A',
              marginTop: 10,
            }}>
            Top Up
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{ flexDirection: 'column', alignItems: 'center' }}
          onPress={() => {
            handlePress();
            navigation.navigate(_appScreens.couponsScreen)
          }}>
          <View
            style={[
              {
                paddingVertical: 16,
                paddingHorizontal: 16,
                borderWidth: 0.5,
                borderColor: COLORS.WHITE,
                borderRadius: 12,
                backgroundColor: COLORS.WHITE,
                alignItems: 'center',
                justifyContent: 'center',
              },
              styles.component4,
            ]}>
            <Image
              source={IMAGES.COUPON_ICON}
              style={{ height: 30, width: 30 }}
              resizeMode="contain"
              tintColor={'#C92F38'}
            />
          </View>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 12,
              color: '#4A4A4A',
              marginTop: 10,
            }}>
            Coupon
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{ flexDirection: 'column', alignItems: 'center' }}
          onPress={() => {
            handlePress();
            navigation.navigate(_appScreens.savings)
          }}>
          <View
            style={[
              {
                paddingVertical: 16,
                paddingHorizontal: 16,
                borderWidth: 0.5,
                borderColor: COLORS.WHITE,
                borderRadius: 12,
                backgroundColor: COLORS.WHITE,
                alignItems: 'center',
                justifyContent: 'center',
              },
              styles.component4,
            ]}>
            <Image
              source={IMAGES.SAVINGS_ICON}
              style={{ height: 30, width: 30 }}
              resizeMode="contain"
              tintColor={'#C92F38'}
            />
          </View>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 12,
              color: '#4A4A4A',
              marginTop: 10,
            }}>
            Savings
          </Text>
        </TouchableOpacity>
      </View> */}

    {/* <View
        style={{
          flexDirection: 'column',
          marginTop: 20,
          paddingLeft: 24,
          alignItems: 'baseline',
        }}>
        <Text
          style={{
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 20,
            color: COLORS.BLACK,
            paddingVertical: 8,
            fontWeight: '700',
          }}>
          Transactions
        </Text>
        <Text
          style={{
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 14,
            color: COLORS.GRAY_29,
            opacity: 0.5,
            marginLeft: 2,
          }}>
          Safe and secure
        </Text>
      </View> */}

    <View style={{ marginTop: 20, marginHorizontal: 24, paddingBottom: 100 }}>
      {transactionList.length > 0 ? (
        <FlatList
          data={transactionList}
          showsVerticalScrollIndicator={false}
          keyExtractor={(item, index) => item._id}
          renderItem={({ item, index }) => {
            return (
              <View
                style={[{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 16,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  backgroundColor: COLORS.WHITE,
                  marginVertical: 10,
                  marginHorizontal: 6,
                  gap: 12
                },
                styles.component4
                ]}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flex: 1,
                    marginRight: 8
                  }}>
                  <View style={{ flexDirection: 'column', gap: 6, flex: 1 }}>
                    <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 8, color: '#4A4A4A', fontWeight: '600' }}>
                      OrderId : {item?._id}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                      {item?.transactionFor === 'consult' ? (
                        <Text
                          style={{
                            fontFamily: FONTS.FONT_REGULAR,
                            fontWeight: '600',
                            fontSize: 14,
                            color: '#4A4A4A',
                            flexShrink: 1,
                          }}>
                          {'consult with '}{item?.meta?.name}
                          {'\nfor '}{(item?.meta?.callDuration || 0).toFixed(2)}{' mins'}
                        </Text>
                      ) : (
                        <>
                          {item?.transactionFor === 'gift' ? (
                            <Text
                              style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 14,
                                color: '#4A4A4A',
                                textTransform: 'capitalize',
                                fontWeight: '600',
                                flexShrink: 1,
                              }}>
                              Gifted to {item?.meta?.consultantName}

                            </Text>
                          ) : (
                            <Text
                              style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 14,
                                color: '#4A4A4A',
                                textTransform: 'capitalize',
                                fontWeight: '600',
                                flexShrink: 1,
                              }}>
                              {item?.transactionFor}
                            </Text>
                          )}


                          {item?.meta?.name && (
                            <Text
                              style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontWeight: '600',
                                fontSize: 14,
                                color: '#4A4A4A',
                                flexShrink: 1,
                              }}>
                              {item?.transactionFor === 'gift' ? ' to ' : ' with '}
                              {item?.meta?.name}
                            </Text>
                          )}
                        </>
                      )}

                    </View>

                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 12,
                        color: COLORS.GRAY_29,
                      }}>
                      {dayjs(item?.createdAt).format(`hh:mm A, DD/MM/YYYY`)}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'column', minWidth: 80, alignItems: 'flex-end' }}  >
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 18,
                      color:
                        (item?.transactionFor === 'topup' ||
                          item?.transactionFor === 'refund' ||
                          item?.transactionType === 0)
                          ? 'green'
                          : 'red',
                    }}>
                    {(item?.transactionFor === 'topup' ||
                      item?.transactionFor === 'refund' ||
                      item?.transactionType === 0)
                      ? `+`
                      : `-`}
                    {(item?.coins || 0).toFixed(2)}{'\n'} coins
                  </Text>
                  {item?.invoiceURI && item?.transactionFor === 'topup' && (
                    <Text
                      style={{
                        marginTop: 5,
                        paddingLeft: 5,
                        color: 'blue',
                        textDecorationLine: 'underline',
                      }}
                      onPress={() => SentInvoice(item?.invoiceURI)}>
                      Invoice
                    </Text>
                  )}
                </View>
              </View>
            );
          }}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 80 }}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.5}
        />
      ) : (
        <Text
          style={{
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 18,
            color: COLORS.GRAY_29,
            textAlign: 'center',
            marginTop: '50%',
          }}>
          No transaction yet
        </Text>
      )}

    </View>

    <MainButton
      onPress={() => {
        handlePress();
        navigation.navigate(_appScreens.topUp)
      }}
      containerStyle={{
        position: 'absolute',
        bottom: 20,
        left: 0,
        right: 0,
        marginVertical: 10,
        borderRadius: 50,
        borderWidth: 0.5,
        borderColor: COLORS.PRIMARY_COLOR,
        marginHorizontal: 24,
      }}
      title={'Recharge Now'}
    />

  </>
};

export default MyWallet;

const styles = StyleSheet.create({
  mainConatiner: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
    paddingBottom: 16
  },
  component1: {
    backgroundColor: '#ffffff',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.5,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  component2: {
    backgroundColor: COLORS.WHITE,
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.05)',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  component3: {
    backgroundColor: '#ffffff',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.5,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  component4: {
    backgroundColor: 'white',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
      },
      android: {
        elevation: 5,
      },
    }),
  },
});
