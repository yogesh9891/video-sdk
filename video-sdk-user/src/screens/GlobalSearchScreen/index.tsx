import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  StatusBar,
  TextInput,
  SafeAreaView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import IMAGES from '../../constants/Images';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
import FONTS from '../../constants/Fonts';
import { FlatList } from 'react-native';
import StatusBarComponent from '../../components/statusbar/StatusBarComponent';
import RBSheet from 'react-native-raw-bottom-sheet';
import { showLog } from '../../utils/functions/commons';
import { getConsultantList } from '../PopularConsultant/PopularConsultantAPI';
import COLORS from '../../constants/Colors';
import MainButton from '../../components/ButtonComponent/MainButton';
import ConsultantCard from '../PopularConsultant/smallComponent';
import { useAnalytics } from '../../hooks/useAnalytics';
import { _appScreens } from '../_names';

// const DATA = [
//     {
//       id: 1, 
//       title: 'First Item',
//     },
//     {
//       id: 2,
//       title: 'Second Item',
//     },
//     {
//       id: 3,
//       title: 'Third Item',
//     },
//     {
//       id: 4,
//       title: 'Fourth Item',
//     },
//     {
//       id: 5,
//       title: 'Fifth Item',
//     },
//   ];

const extraSpace: any = StatusBar.currentHeight;

const GlobalSearchScreen = ({
  navigation,
  route,
}: {
  navigation: any;
  route: any;
}) => {
  const consultMeRef = useRef();
  const { logEvent } = useAnalytics("Global Search_Screen");

  const [consultantList, setConsultantList] = useState([]);
  const [consultantdetails, setConsultantdetails] = useState([]);
  const [check, setCheck] = useState(false);
  const [value, setValue] = useState('');
  let [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const speectData = route?.params?.data[0];
  useEffect(() => {
    showLog('jhbsfhjc', route);
    if (speectData) {
      setValue(speectData);
    }
  }, [speectData]);
  useEffect(() => {
    setTimeout(() => {
      page = 1;
      setPage(page);
      getList();
    }, 1);
    //  showLog("ghvdgh",route)
  }, [value]);
  // useEffect(() => {
  //   // setTimeout(() => {
  //     page = 1;
  //     setPage(page);
  //     debounce(getList(),500)
  //   // }, 1);
  //   //  showLog("ghvdgh",route)
  // }, [value]);
  const getList = () => {
    const data = {
      page: page?.toString(),
      limit: '10',
      search: value ? value : undefined,
    };
    // sort: {
    //   experienceYear:experience?experience=='Low to High'?0:1:undefined ,
    //   price: price?price=='Low to High'?0:1:undefined
    // },

    // "search":search,

    // if (loading || !hasMore) return;

    setLoading(true);

    getConsultantList(data)
      .then(item => {
        if (item?.success) {
          if (consultantList?.length > 0 && page > 1) {
            setConsultantdetails(item?.result);
            setConsultantList([...consultantList, ...item?.result?.list]);
          } else {
            setConsultantdetails(item?.result);
            setConsultantList(item?.result?.list || []);
          }
        }
      })
      .catch(err => {
        showLog({ err });
      })
      .finally(() => {
        setLoading(false);
      });
  };
  const loadMoreData = item => {
    if (
      page <= Math.ceil(consultantdetails?.total / 10) &&
      consultantList?.length >= 10
    ) {
      page = page + 1;
      setPage(page);
      getList();
    }
  };
  const renderFooter = () => {
    if (!loading) return null;

    return (
      <ActivityIndicator
        style={{
          marginTop: 20,
          marginBottom: 40,
        }}
        size="large"
        color="gray"
      />
    );
  };
  return (
    <View
      style={{
        flex: 1,
        paddingTop: Platform.OS == 'android' ? extraSpace + 20 : 40,
        backgroundColor: '#FFF',
      }}>
      <StatusBarComponent darkStyle={true} />
      <SafeAreaView>
        <View
          style={{
            flexDirection: 'row',
            marginLeft: 18,
            alignItems: 'center',
            marginRight: 20,
          }}>
          <TouchableOpacity
            style={{ marginRight: 9 }}
            onPress={() => {
              navigation.goBack();
            }}>
            <Image source={IMAGES.BACK_ICON} style={{ height: 20, width: 22 }} />
          </TouchableOpacity>
          <View
            style={styles.searchView}
          //   onPress={()=>{navigation.navigate(NAVIGATION_KEYS.GLOBAL_SEARCH_SCREEN)}}
          >
            <Image
              source={IMAGES.SEARCH_ICON}
              style={{ height: 16, width: 16, marginRight: 7, marginLeft: 13 }}
            />
            <TextInput
              style={{
                flex: 1,
                paddingVertical: 0,
                color: '#484848',
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 16,
              }}
              placeholder="Search"
              value={value}
              placeholderTextColor={COLORS.GRAY_29}
              onChangeText={text => setValue(text)}
            />
            {/* <Text style={styles.searchText}>Search</Text> */}
            <TouchableOpacity
              style={{ paddingRight: 20, paddingVertical: 0, paddingLeft: 4 }}
              onPress={() => {
                value.length > 0
                  ? setValue('')
                  : null;
              }}>
              {value.length > 0 && (
                <Image
                  source={IMAGES.CLOSE_ICON}
                  style={{ height: 16, width: 12 }}
                />
              )}

            </TouchableOpacity>
          </View>
        </View>

        <View
          style={{
            marginTop: 11,
            marginLeft: 24,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
          <TouchableOpacity
            style={{
              borderWidth: 0.6,
              borderColor: '#4A4A4A',
              borderRadius: 43,
              width: 80,
              paddingVertical: 5,
              alignItems: 'center',
              marginLeft: 8,
              marginTop: 5,
              flexDirection: 'row',
              justifyContent: 'center',
            }}
            onPress={() => {
              navigation.navigate(NAVIGATION_KEYS.CONSULTANCY_MAIN_SCREEN);
            }}>
            <Image
              source={IMAGES.CHAT_ICON_IMAGE}
              style={{ height: 15, width: 15, marginRight: 6 }}
              resizeMode="contain"
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 14,
                color: '#484848',
              }}>
              Chat
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              borderWidth: 0.6,
              borderColor: '#4A4A4A',
              borderRadius: 43,
              width: 80,
              paddingVertical: 5,
              alignItems: 'center',
              marginLeft: 8,
              marginTop: 5,
              flexDirection: 'row',
              justifyContent: 'center',
            }}
            onPress={() => {
              navigation.navigate(NAVIGATION_KEYS.CONSULTANCY_MAIN_SCREEN);
            }}>
            <Image
              source={IMAGES.CALL_ICON}
              style={{ height: 15, width: 15, marginRight: 10 }}
              resizeMode="contain"
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 14,
                color: '#484848',
              }}>
              Call
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              borderWidth: 0.6,
              borderColor: '#4A4A4A',
              borderRadius: 43,
              width: 80,
              paddingVertical: 5,
              alignItems: 'center',
              marginLeft: 8,
              marginTop: 5,
              flexDirection: 'row',
              justifyContent: 'center',
            }}
            onPress={() => {
              navigation.navigate(NAVIGATION_KEYS.LIVE_SCREEN);
            }}>
            <Image
              source={IMAGES.LIVE_ICON}
              style={{ height: 15, width: 15, marginRight: 10 }}
              resizeMode="contain"
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 14,
                color: '#484848',
              }}>
              Live
            </Text>
          </TouchableOpacity>
        </View>

        {value.length === 0 ? (
          <View>
            <View
              style={{
                backgroundColor: '#F4F4F4',
                paddingVertical: 9,
                marginTop: 15,
              }}>
              <Text
                style={{
                  marginLeft: 24,
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: '#4A4A4A',
                }}>
                Quick Support
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginHorizontal: 24,
                marginBottom: 20,
                marginTop: 15,
              }}>
              <TouchableOpacity
                style={{
                  backgroundColor: '#F4F4F4',
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: '#4A4A4A80',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingTop: 22,
                  paddingBottom: 18,
                  width: 100,
                  height: 100,
                }}
                onPress={() => {
                  navigation.navigate(NAVIGATION_KEYS.MY_WALLET_SCREEN);
                }}>
                <Image
                  source={IMAGES.VEDIC_COIN}
                  style={{ height: 36, width: 36 }}
                  resizeMode="contain"
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 12,
                    color: '#484848',
                    marginTop: 8,
                  }}>
                  Wallet
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  backgroundColor: '#F4F4F4',
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: '#4A4A4A80',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingTop: 22,
                  paddingBottom: 18,
                  width: 100,
                  height: 100,
                }}
                onPress={() => {
                  navigation.navigate(NAVIGATION_KEYS.orderHistory);
                }}>
                <Image
                  source={IMAGES.CONSULTATION_HISTORY_ICON}
                  style={{ height: 26, width: 30 }}
                  resizeMode="contain"
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 12,
                    color: '#484848',
                    textAlign: 'center',
                    marginTop: 3,
                  }}>
                  Order{'\n'}History
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  backgroundColor: '#F4F4F4',
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: '#4A4A4A80',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingTop: 22,
                  paddingBottom: 18,
                  width: 100,
                  height: 100,
                }}
                onPress={() => {
                  navigation.navigate(NAVIGATION_KEYS.TICKET_HISTORY_SCREEN);
                }}>
                <Image
                  source={IMAGES.ROBOT_IMAGE_ICON}
                  style={{ height: 40, width: 40 }}
                  resizeMode="contain"
                />
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 12,
                    color: '#484848',
                    textAlign: 'center',
                    marginTop: 2,
                  }}>
                  Customer{'\n'}Support
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : consultantList && consultantList.length > 0 ? (
          <View style={{ marginHorizontal: 24, paddingBottom: 90 }}>
            <FlatList
              contentContainerStyle={{ paddingBottom: 25 }}
              data={consultantList}
              keyExtractor={({ index }) => index}
              renderItem={({ item }) => (
                <ConsultantCard
                  {...{ consultMeRef, navigation, item, selectScreen2: true }}
                />
              )}
              onEndReached={() => loadMoreData('hlo')}
              onEndReachedThreshold={0.5}
              ListFooterComponent={renderFooter}
              showsVerticalScrollIndicator={false}
            />
          </View>
        ) : (
          <Text
            style={{
              color: COLORS.GRAY_29,
              fontSize: 20,
              alignSelf: 'center',
              marginTop: 30,
              fontFamily: FONTS.FONT_BOLD,
            }}>
            No Results
          </Text>
        )}
        <RBSheet
          ref={consultMeRef}
          // onClose={()=>setCouponCode("")}
          closeOnDragDown={false}
          closeOnPressMask={true}
          customStyles={{
            wrapper: {
              backgroundColor: '#00000028',
            },
            draggableIcon: {
              backgroundColor: '#0A0A0A',
            },
            container: {
              borderTopStartRadius: 16,
              borderTopEndRadius: 16,
              height: 'auto',
              paddingTop: 10,
              paddingBottom: 30,
              // minHeight:200
              // backgroundColor: '#0A0A0A',
            },
          }}>
          <View
            style={{
              paddingHorizontal: 24,
              marginTop: 8,
              flexDirection: 'row',
              justifyContent: 'space-between',
              borderBottomWidth: 0.7,
              paddingBottom: 16,
              borderColor: '#4A4A4A80',
            }}>
            <View style={{ flexDirection: 'row' }}>
              <Image
                style={{ height: 40, width: 40, borderRadius: 20 }}
                resizeMode="cover"
                source={IMAGES.POPULAR_CONSULTANT_IMAGE_NEW}
              />
              <View style={{ justifyContent: 'space-between', marginLeft: 14 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontFamily: FONTS.FONT_REGULAR,
                    color: COLORS.GRAY_29,
                  }}>
                  Priya Sharma
                </Text>
                <View style={{ flexDirection: 'row' }}>
                  <Image
                    style={{ height: 14, width: 14 }}
                    source={IMAGES.VEDIC_COIN}
                  />
                  <Text
                    style={{
                      fontSize: 14,
                      fontFamily: FONTS.FONT_REGULAR,
                      color: COLORS.GRAY_29,
                    }}>
                    29/min
                  </Text>
                </View>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={{
                  flexDirection: 'row',
                  paddingTop: 5,
                  paddingBottom: 4,
                  paddingLeft: 9,
                  paddingRight: 10,
                  borderWidth: 1,
                  borderColor: '#4A4A4A80',
                  borderRadius: 6,
                  alignItems: 'center',
                }}>
                <Image
                  source={IMAGES.VEDIC_COIN}
                  style={{ height: 16, width: 16 }}
                />
                <Text
                  style={{
                    fontSize: 16,
                    fontFamily: FONTS.FONT_REGULAR,
                    color: COLORS.GRAY_29,
                    marginLeft: 2,
                  }}>
                  330
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => consultMeRef.current.close()}
                style={{ padding: 5, marginLeft: 10 }}>
                <Image
                  source={IMAGES.CLOSE_ICON}
                  resizeMode="contain"
                  style={{ height: 15, width: 15 }}
                />
              </TouchableOpacity>
            </View>
          </View>
          <View style={{ marginTop: 9, marginHorizontal: 24 }}>
            {[1, 2, 3]?.map(index => {
              return (
                <TouchableOpacity key={index} style={styles.container2}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingTop: 15,
                      paddingBottom: 14,
                      paddingRight: 18,
                      paddingLeft: 19,
                      justifyContent: 'space-between',
                    }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Image
                        source={IMAGES.CHAT_ICON_IMAGE}
                        style={{ height: 30, width: 24 }}
                        resizeMode="contain"
                      />
                      <Text
                        style={{
                          marginLeft: 11,
                          fontSize: 16,
                          fontFamily: FONTS.FONT_REGULAR,
                          color: COLORS.GRAY_29,
                        }}>
                        Chat
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Image
                        style={{ height: 16, width: 16 }}
                        source={IMAGES.VEDIC_COIN}
                      />
                      <Text
                        style={{
                          fontSize: 16,
                          fontFamily: FONTS.FONT_REGULAR,
                          color: COLORS.GRAY_29,
                          marginLeft: 3,
                        }}>
                        29/min
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.remindersHeaderContainer}>
            <Text style={[styles.greetingStyle, { color: COLORS.GRAY_29 }]}>
              Coupon Code
            </Text>
          </View>
          <View
            style={{
              flexDirection: 'row',
              borderWidth: 0.7,
              marginHorizontal: 24,
              borderRadius: 8,
              borderColor: '#4A4A4A',
              paddingRight: 14,
              paddingLeft: 16,
            }}>
            <TextInput
              style={[styles.greetingStyle, { flex: 1, color: COLORS.GRAY_29 }]}
              placeholder="Enter code here"
              placeholderTextColor="#4a4a4a80"
              maxLength={15}
            />
            <MainButton
              title={'Apply'}
              containerStyle={{
                borderRadius: 6,
                paddingTop: 6,
                paddingBottom: 5,
                paddingLeft: 18,
                paddingRight: 19,
                marginVertical: 10,
              }}
            />
          </View>
          <Text
            style={[
              styles.greetingStyle,
              {
                color: COLORS.GRAY_29,
                fontSize: 12,
                marginHorizontal: 24,
                marginTop: 7,
              },
            ]}>
            By tapping “Consult Me” you are accepting the Vedic Meet’s terms and
            conditions and Privacy Policy.
          </Text>
          <MainButton
            title={'Consult Me'}
            containerStyle={{
              borderRadius: 60,
              marginHorizontal: 24,
              marginTop: 13,
            }}
          />
        </RBSheet>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  searchView: {
    flexDirection: 'row',
    borderWidth: 1,
    paddingVertical: Platform.OS === 'ios' ? 10 : 5,
    // paddingHorizontal: 15,
    alignItems: 'center',
    borderColor: '#A4A4A4',
    borderRadius: 48,
    flex: 1,
  },
  searchText: {
    flex: 1,
    paddingVertical: 0,
    color: '#484848',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
    paddingHorizontal: 24,
    paddingBottom: 20,
  },

  container: {
    borderRadius: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(74, 74, 74, 0.50)',
    backgroundColor: '#F5F7F6',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  container2: {
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: 'rgba(74, 74, 74, 0.50)',
    backgroundColor: '#FFF',
    marginVertical: 6,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.5,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  greetingStyle: {
    fontSize: 16,
    fontFamily: FONTS.FONT_REGULAR,
    color: `${COLORS.GRAY_29}80`,
    marginTop: 4,
  },
  remindersHeaderContainer: {
    backgroundColor: COLORS.BACKGROUND_COLOR,
    // marginHorizontal: -25,
    paddingTop: 13,
    paddingBottom: 12,
    paddingHorizontal: 25,
    marginTop: 6,
  },
  footer: {
    marginTop: 20,
    marginBottom: 40,
  },
});

export default GlobalSearchScreen;
