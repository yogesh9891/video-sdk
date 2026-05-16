import React, { Fragment, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Animated
} from 'react-native';
import Bot from '../../assets/icons/Bot.svg';
import { calculateHeight, calculateWidth } from '../../constants/Dimensions';
import MaterialCommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import FONTS from '../../constants/Fonts';
import TopUp from '../../assets/icons/TopUp.svg';
import { ENDPOINTS, _get } from '../../constants/Networking';
import ErrorToast from '../../components/ErrorToast';
import dayjs from 'dayjs';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useAnalytics } from '../../hooks/useAnalytics';
import { responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions';
import { Modal } from 'react-native';
import { useSelector } from 'react-redux';
import SimpleWrapper from '../../components/simple-wrapper';
import { API_URL } from '../../utils/constants';
import { _appScreens } from '../_names';

const Credit = () => <TopUp style={{ transform: [{ rotate: '180deg' }] }} />;

const WalletContainer = () => {
  const { logEvent } = useAnalytics('WalletContainer');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedValue, setSelectedValue] = useState('Today');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rotateValue, setRotateValue] = useState(new Animated.Value(0));
  const [rank, setRank] = useState({});
  const [data1, setData1] = useState({ rankerList: [], list: [] });
  const id = useSelector((state) => state.auth.userData.channelName);
  const [consultantDetails, setConsultantDetails] = useState({
    rank: null,
    totalWeeklyAmount: null,
  });

  const loggedInConsultantId = useSelector((state) => state.auth.userData.channelName);
  const isFocused = useIsFocused();

  const toggleModal = () => {
    setIsModalOpen(!isModalOpen);

    Animated.timing(rotateValue, {
      toValue: isModalOpen ? 0 : 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const rotateInterpolate = rotateValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const options = [
    { label: 'Today', value: 'today' },
    { label: 'Yesterday', value: 'yesterday' },
    { label: 'Weekly', value: 'weekly' },
    // { label: new Date().toLocaleString('default', { month: 'long' }), value: 'month' },
    ...Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      return {
        label: date.toLocaleString('default', { month: 'long' }),
        value: date.toLocaleString('default', { month: 'short' }).toLowerCase()
      };
    })
  ];

  const handleSelectOption = (option) => {
    setSelectedValue(option.label);
    setModalVisible(false);
    setWallet({ ...wallet, filter: option.value });
  };

  const navigation = useNavigation();
  const page = useRef({
    current: 1,
    next: null,
  }).current;
  const [data, setData] = useState([]);
  const [wallet, setWallet] = useState({
    filter: 'today',
    balance: 0,
    pgCharge: 0,
    subTotal: 0,
    tds: 0,
    gst: 0,
    payableAmount: 0,
  });
  const [graphData, setGraphData] = useState([]);
  const [containerState, setContainerState] = useState('wallet');
  const [loading, setLoading] = useState(true);
  const [myEarning, setMyEarning] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchWalletDetails(),
        fetchTrasactionList(),
        fetchRanking()
      ]);
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const fetchWalletDetails = async () => {
    const url =
      API_URL +
      ENDPOINTS.mainStack.fetchWalletDetails +
      (wallet.filter == 'weekly'
        ? 'week'
        : wallet.filter == 'monthly'
          ? 'month'
          : wallet.filter);
    try {
      const response = await _get(url);
      if (response.code == 200) {
        const result = response.result;

        setMyEarning(result?.myEarning || 0);
        setWallet({
          ...wallet,
          balance: result.availableBalance,
          pgCharge: result.paymentGatewayCharge,
          subTotal: result.subtotal,
          lifeTimeEarning: result.lifeTimeEarning,
          weeklyEarning: result.weeklyEarning,
          myRanking: result.myRanking,
          tds: result.tdsCharge,
          gst: result.gstCharge,
          payableAmount: result.payableBalance,
        });
      }
    } catch (error) {
      ErrorToast(error);
    }
  };

  const fetchTrasactionList = async () => {
    const url =
      API_URL +
      ENDPOINTS.mainStack.fetchTransactionList +
      '?page=' +
      page.current + '&userType=cons&filter=' + wallet?.filter;
    try {
      const response = await _get(url);
      if (response.result.list.length == 10)
        page.next = page.next == null ? 1 : page.next + 1;
      else page.next = null;

      const list = response.result.list.map((element) => {
        return {
          transactionId: element?._id?.slice(0, 12) || '',
          transactionInfo: element.transactionFor
            .slice(0, 1)
            .toUpperCase()
            .concat(element.transactionFor.substring(1)),
          transactionFor: element.transactionFor, // Preserve the original transactionFor
          timestamp: dayjs(element.createdAt).format('HH:mm, DD/MM/YYYY'),
          amount: element.coins,
          meta: element.meta,
          type: element.transactionType == 0 ? 'credit' : 'debit',
          userId: element.userId,
          formDetails: element?.consultantformrequests || null,
        };
      });
      page.current == 1 ? setData(list) : setData(data.concat(list));
    } catch (error) {
      ErrorToast(error);
    }
  };

  const handleContainerState = () =>
    containerState == 'wallet'
      ? setContainerState('history')
      : setContainerState('wallet');

  const onEndReached = () => {
    if (!loading && page.next != null) {
      page.current = page.current + 1;
      fetchTrasactionList();
    }
  };

  const fetchRanking = async () => {
    const url = API_URL + ENDPOINTS.mainStack.fetchRanking;

    try {
      const response = await _get(url);

      if (response.code === 200 && response.result?.ranking) {
        const rankIndex = response.result.ranking.findIndex(
          (consultant) => consultant._id === loggedInConsultantId
        );

        if (rankIndex !== -1) {
          const consultant = response.result.ranking[rankIndex];
          setConsultantDetails({
            rank: rankIndex + 1,
            totalWeeklyAmount: consultant.totalWeeklyAmount,
          });
        } else {
          setConsultantDetails({ rank: 0, totalWeeklyAmount: 0 });
        }
      }
    } catch (error) {
      console.error('Error fetching ranking:', error);
      setConsultantDetails({ rank: 0, totalWeeklyAmount: 0 });
    }
  };

  useEffect(() => {
    if (isFocused) {
      setLoading(true);
      // Run all API calls in parallel for faster loading
      Promise.all([
        fetchWalletDetails(),
        fetchTrasactionList(),
        fetchRanking()
      ]).then(() => {
        setLoading(false);
      }).catch(error => {
        console.error('Error loading wallet data:', error);
        setLoading(false);
      });
    }
  }, [isFocused, wallet?.filter]);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      {loading ? (
        <ActivityIndicator color="#CD2F38" style={{ top: calculateHeight(55) }} />
      ) : containerState == 'wallet' ? (
        <SimpleWrapper
          title="Wallet"
          rightHeader={<Bot
            style={{ marginRight: calculateWidth(4) }}
            onPress={() => navigation.navigate(_appScreens.TicketHistoryScreen, { fromScreen: 'wallet' })}
          />}>
          <FlatList
            data={data}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#CD2F38']}
                tintColor="#CD2F38"
              />
            }
            ListHeaderComponent={() => (
              <>
                <TouchableOpacity style={{
                  height: responsiveHeight(5),
                  width: responsiveWidth(90),
                  borderWidth: 1,
                  borderColor: '#ccc',
                  justifyContent: 'center',
                  alignItems: 'center',
                  alignSelf: 'center',
                  borderRadius: responsiveWidth(3),
                  marginTop: responsiveHeight(2),
                  flexDirection: 'row',
                }} onPress={() => {
                  setModalVisible(true);

                }}>
                  <Text style={{ fontSize: 18, color: 'black' }}>{selectedValue}</Text>
                  <Image
                    source={require('../../assets/icons/downIcon.png')}
                    style={{ width: responsiveWidth(4), height: responsiveHeight(2), resizeMode: 'contain', marginTop: responsiveHeight(1), marginLeft: responsiveWidth(2) }}
                  />

                </TouchableOpacity>
                <Modal
                  animationType="slide"
                  transparent={true}
                  visible={modalVisible}
                  onRequestClose={() => setModalVisible(false)}
                >
                  <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setModalVisible(false)}
                  >
                    <View style={styles.modalContainer}>
                      <View style={styles.modalHandle} />
                      <ScrollView
                        style={styles.modalScrollView}
                        showsVerticalScrollIndicator={true}
                        contentContainerStyle={{ paddingBottom: 20 }}
                      >
                        {options.map((option, index) => (
                          <TouchableOpacity
                            key={index}
                            style={styles.modalOption}
                            onPress={() => handleSelectOption(option)}
                          >
                            <Text style={styles.modalOptionText}>{option.label}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  </TouchableOpacity>
                </Modal>
                <View style={{ alignItems: 'center', width: '100%' }}>
                  <TouchableOpacity
                    style={{
                      height: responsiveHeight(8),
                      width: responsiveWidth(90),
                      borderWidth: 1,
                      borderColor: '#ccc',
                      justifyContent: 'space-around',
                      alignItems: 'center',
                      alignSelf: 'center',
                      borderRadius: responsiveWidth(3),
                      marginTop: responsiveHeight(2),
                      flexDirection: 'row',
                      borderBottomLeftRadius: isModalOpen ? 0 : responsiveWidth(3),
                      borderBottomRightRadius: isModalOpen ? 0 : responsiveWidth(3),
                    }}
                    onPress={toggleModal}
                  >
                    <View style={{ marginLeft: 10 }}>
                      <Text style={{ fontSize: 14, color: 'black' }}>Available Balance</Text>
                      <Text style={{ fontSize: 14, color: 'green' }}>
                        ₹{wallet.balance.toFixed(1)}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
                      <View>
                        <Text style={{ fontSize: 14, color: 'black' }}>Payable Balance</Text>
                        <Text style={{ fontSize: 14, color: 'green' }}>
                          ₹{wallet.payableAmount.toFixed(1)}
                        </Text>
                      </View>

                      <Animated.View
                        style={{
                          transform: [{ rotate: rotateInterpolate }],
                        }}
                      >
                        <Image
                          source={require('../../assets/icons/downIcon.png')}
                          style={{
                            width: responsiveWidth(5),
                            height: responsiveHeight(2),
                            resizeMode: 'contain',
                            marginTop: responsiveHeight(1),
                            marginLeft: responsiveWidth(4),
                            marginRight: responsiveWidth(6),
                          }}
                        />
                      </Animated.View>
                    </View>
                  </TouchableOpacity>

                  {isModalOpen && (
                    <View
                      style={{
                        width: responsiveWidth(90),
                        borderWidth: 1,
                        borderColor: '#ccc',
                        borderTopWidth: 0,
                        paddingTop: 10,
                        paddingBottom: 10,
                        alignItems: 'center',
                        borderBottomLeftRadius: responsiveWidth(3),
                        borderBottomRightRadius: responsiveWidth(3),
                        flexDirection: 'row',
                        justifyContent: 'space-around',
                        alignContent: 'center'
                      }}
                    >
                      {[
                        { element: 'Available\nBalance:', value: wallet.balance },
                        { element: 'PG\nCharge:', value: wallet.pgCharge },
                        { element: 'Sub\nTotal:', value: wallet.subTotal },
                        { element: 'T.D.S', value: wallet.tds },
                        { element: 'G.S.T', value: wallet.gst },
                        { element: 'Payable\nAmount:', value: wallet.payableAmount },
                      ].map((element, index) => (
                        <View key={index} style={styles.dataElementContainer}>
                          <Text
                            style={[
                              styles.dataElementText,
                              {
                                marginBottom:
                                  element.element == 'T.D.S' ||
                                    element.element == 'G.S.T'
                                    ? calculateHeight(0.5)
                                    : undefined,
                              },
                            ]}>
                            {element.element}
                          </Text>
                          <Text numberOfLines={1} style={styles.dataValueText}>
                            ₹ {element.value}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
                <View style={{ height: responsiveHeight(3), width: responsiveWidth(100), backgroundColor: '#f0f0f0', marginTop: responsiveHeight(2) }}>

                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: responsiveHeight(2), width: responsiveWidth(90), alignSelf: 'center' }}>
                  <View style={{ height: responsiveHeight(8), width: responsiveWidth(42), borderWidth: 1, borderColor: '#ccc', borderRadius: responsiveHeight(2), flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 14, color: 'black' }}>Lifetime Earning</Text>
                    <Text style={{ fontSize: 14, color: 'green', marginTop: 5 }}>
                      Rs.{wallet?.lifeTimeEarning?.toFixed(2)}
                    </Text>
                  </View>
                  <View style={{ height: responsiveHeight(8), width: responsiveWidth(42), borderWidth: 1, borderColor: '#ccc', borderRadius: responsiveHeight(2), flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 14, color: 'black' }}>{selectedValue}</Text>
                    <Text style={{ fontSize: 14, color: 'green', marginTop: 5 }}>
                      Rs.{myEarning.toFixed(2)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity style={{
                  height: responsiveHeight(10),
                  width: responsiveWidth(90),
                  borderWidth: 1,
                  borderColor: '#ccc',
                  justifyContent: 'space-around',
                  alignItems: 'center',
                  alignSelf: 'center',
                  borderRadius: responsiveWidth(3),
                  marginTop: responsiveHeight(2),
                  flexDirection: 'row',
                }}>
                  <View style={{ marginRight: 24 }}>
                    <Text style={{ fontSize: 14, color: 'black' }}>Weekly Earning</Text>
                    <Text style={{ fontSize: 14, color: 'green', marginTop: 5 }}>
                      Rs.{Number(wallet.weeklyEarning).toFixed(2)}
                    </Text>
                  </View>
                  <TouchableOpacity style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }} onPress={() => navigation.navigate(_appScreens.performance)}>
                    <View >
                      <Text style={{ fontSize: 14, color: 'black' }}>Ranking</Text>
                      <Text style={{ fontSize: 14, color: 'red', marginTop: 5 }}>
                        {wallet?.myRanking || 'N/A'}
                      </Text>
                    </View>
                    <View style={{ marginLeft: 12 }} >
                      <Image
                        source={require('../../assets/icons/right-arrow.png')}
                        style={{ width: responsiveWidth(4), height: responsiveHeight(2), resizeMode: 'contain', marginLeft: responsiveWidth(2) }}
                      />
                    </View>
                  </TouchableOpacity>

                </TouchableOpacity>
                <View style={{ height: responsiveHeight(6), width: responsiveWidth(100), backgroundColor: '#f0f0f0', marginTop: responsiveHeight(2), flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', gap: responsiveWidth(20) }}>
                  <View style={{ flexDirection: 'row' }}>
                    <Image
                      source={require('../../assets/icons/History.png')}
                      style={{ width: responsiveWidth(4), height: responsiveHeight(2), resizeMode: 'contain', marginTop: responsiveHeight(0.5) }}
                    />
                    <Text style={{ fontSize: 16, color: 'black', marginLeft: responsiveWidth(3) }}>History</Text>
                  </View>
                  <TouchableOpacity style={{ color: '#000' }} onPress={handleContainerState} >
                    <Text>View all</Text>
                  </TouchableOpacity>

                </View>
              </>
            )}
            renderItem={element => (
              <TransactionTile
                key={element.index}
                transactionInfo={element.item.transactionInfo}
                timestamp={element.item.timestamp}
                amount={element.item.amount}
                type={element.item.type}
                element={element}
              />
            )}
            onEndReached={onEndReached}
            onEndReachedThreshold={0.5}
            ListEmptyComponent={<Text style={styles.emptyText}>No Data Found</Text>}
          />
        </SimpleWrapper>
      ) : (
        <SafeAreaView style={styles.historyContainer}>
          <View style={styles.historyHeaderContainer}>
            <MaterialCommunityIcon
              name="arrow-left"
              style={styles.backIcon}
              onPress={handleContainerState}
            />
            <Text style={styles.historyHeading}>History</Text>
          </View>
          <FlatList
            data={data}
            style={{ marginHorizontal: calculateWidth(2), marginBottom: calculateHeight(10), marginVertical: calculateHeight(0.5) }}
            showsVerticalScrollIndicator={false}
            onEndReachedThreshold={0.5}
            onEndReached={onEndReached}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#CD2F38']}
                tintColor="#CD2F38"
              />
            }
            renderItem={element => (
              <TransactionTile
                key={element.index}
                transactionInfo={element.item.transactionInfo}
                timestamp={element.item.timestamp}
                amount={element.item.amount}
                type={element.item.type}
                element={element}
              />
            )}
            ListEmptyComponent={<Text style={styles.emptyText}>No Data Found</Text>}
          />
        </SafeAreaView>
      )}
    </View>
  );
};



const TransactionTile = ({
  transactionInfo,
  timestamp,
  amount,
  type,
  element
}) => {
  return <View key={timestamp} style={{
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 12,
    marginHorizontal: 20
  }}>
    <Text style={{
      fontSize: 14,
      color: '#C92F38',
      fontWeight: '500',
      textTransform: 'capitalize'
    }}>{element?.item?.formDetails?.typeOfConsult || transactionInfo || type}</Text>
    <Text style={{
      fontSize: 14,
      color: '#bdbdbd',
      fontWeight: '500',
      textTransform: 'capitalize',
      marginTop: 4
    }}>#{element?.item?.transactionId?.slice(0, 12) || ''}</Text>

    <View style={{
      flexDirection: 'row',
      gap: 10,
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 4,
    }}>
      <View style={{
        flex: 1,
        marginRight: 8
      }}>
        <Text style={{
          fontSize: 14,
          color: '#000',
          fontWeight: '500',
          marginBottom: 4,
          textTransform: 'uppercase',
          flexWrap: 'wrap'
        }}>
          {(transactionInfo === 'Consult' || transactionInfo === 'Gift') &&
            (() => {
              const duration = element?.item?.meta?.callDuration;
              if (typeof duration === 'number' && !isNaN(duration)) {
                const minutes = Math.floor(duration);
                const seconds = Math.round((duration - minutes) * 60);
                return `Consult with ${element?.item?.meta?.name} for ${minutes}m ${seconds}s`;
              }
              return '';
            })()
          }
        </Text>
      </View>
      <Text style={{
        fontSize: 16,
        color: type === 'debit' ? '#c92f38' : '#4CAF50',
        fontWeight: '600',
        flexShrink: 0
      }}>{type === 'debit' && '-'}₹{(amount)?.toFixed(2)}</Text>
    </View>
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 4,
      marginTop: 4
    }}>

      <View style={{
        flexDirection: 'column',
        alignItems: 'flex-start'
      }}>

        {element?.item?.userId?.name && (
          <Text style={{
            fontSize: 12,
            color: '#666'
          }}>Gift recevied from: {element?.item?.userId?.name}</Text>
        )}

        {element?.item?.transactionFor && (
          <Text style={{
            fontSize: 12,
            color: '#666'
          }}>Transaction For: {element?.item?.transactionFor}</Text>
        )}

        {element?.item.meta?.userId && element?.item?.transactionFor !== 'gift' && (
          <Text style={{
            fontSize: 12,
            color: '#666'
          }}>User ID: {element?.item.meta?.userId}</Text>
        )}




        <Text style={{
          fontSize: 12,
          color: '#666'
        }}>Order ID: {element?.item.meta?.orderId}</Text>
      </View>
      <Text style={{
        fontSize: 12,
        color: '#666'
      }}>{timestamp}</Text>
    </View>
  </View>
};

const styles = StyleSheet.create({
  dataContainer: {
    width: calculateWidth(85),
    paddingVertical: calculateHeight(1),
    paddingHorizontal: calculateWidth(1.5),
    marginVertical: calculateHeight(2),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#C8C8C8',
    borderRadius: 10,
  },
  dataElementContainer: { alignItems: 'center', justifyContent: 'flex-end' },
  historyHeader: {
    backgroundColor: '#EDEDED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: calculateWidth(5),
  },
  dataElementText: {
    color: '#000',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 10,
    textAlign: 'center',
  },
  dataValueText: {
    width: calculateWidth(13),
    color: '#000',
    fontFamily: FONTS.FONT_MEDIUM,
    fontSize: 12,
    marginTop: calculateHeight(0.5),
    textAlign: 'center',
  },
  historyText: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 18,
    paddingVertical: calculateHeight(0.5),
  },
  arrowIcon: {
    color: '#4A4A4A',
    fontSize: 30,
    marginRight: calculateWidth(-2),
  },
  viewAllButton: {
    backgroundColor: '#EDEDED',
    borderWidth: 0.5,
    borderColor: '#4A4A4A',
    alignSelf: 'center',
    borderRadius: 8,
    marginBottom: calculateHeight(2),
  },
  viewAllText: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    paddingHorizontal: calculateWidth(4),
  },
  historyContainer: {
    flex: 1,
    backgroundColor: '#fff',
    marginTop: Platform.OS === 'android' && StatusBar.currentHeight,
  },
  historyHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: calculateHeight(3),
  },
  backIcon: { color: '#4A4A4A', fontSize: 30, marginLeft: calculateWidth(5) },
  historyHeading: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 21,
    alignSelf: 'center',
    marginLeft: calculateWidth(28),
  },
  emptyText: {
    color: '#000',
    fontFamily: FONTS.FONT_BOLD,
    fontSize: 20,
    alignSelf: 'center',
    marginTop: calculateHeight(Platform.OS == 'android' ? 40 : 35),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: responsiveWidth(8),
    borderTopRightRadius: responsiveWidth(8),
    paddingTop: responsiveHeight(2),
    paddingHorizontal: responsiveWidth(4),
    maxHeight: 600,
    minHeight: 400,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#ccc',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: responsiveHeight(2),
  },
  modalScrollView: {
    flex: 1,
  },
  modalOption: {
    paddingVertical: 16,
    marginVertical: 4,
    width: '100%',
    alignItems: 'center',
    backgroundColor: 'rgba(128,128,128,0.2)',
    borderRadius: 16
  },
  modalOptionText: {
    fontSize: responsiveHeight(2.5),
    color: 'black',
  },
});

const tileStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginLeft: calculateWidth(5),
    marginRight: calculateWidth(7),
    marginVertical: calculateHeight(1.5),
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionInfoText: {
    flex: 1,
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
  timestamp: {
    flex: 1,
    color: 'rgba(0, 0, 0, 0.60)',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 13,
  },
  amount: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 19,
  },
});

export default WalletContainer;
