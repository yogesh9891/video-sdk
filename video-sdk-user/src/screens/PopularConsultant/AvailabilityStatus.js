import {
  FlatList,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, {useEffect,useState} from 'react';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import {showLog} from '../../utils/functions/commons';
import {getAvailabilityStatus} from './PopularConsultantAPI';
import IMAGES from '../../constants/Images';
import { useAnalytics } from '../../hooks/useAnalytics';
import { useIsFocused } from '@react-navigation/native';
import CommonHeader from '../../components/commonHeader';
  const AvailabilityStatus = ({navigation, route}) => {
  const {logEvent} = useAnalytics("Consultant_Availability_Screen");
  const isFocused = useIsFocused();

  // moment.updateLocale('en', {
  //   calendar: {
  //     sameDay: '[Today]',
  //     nextDay: '[Tomorrow]',
  //     nextWeek: 'dddd',
  //     lastDay: '[Yesterday]',
  //     lastWeek: '[Last] dddd',
  //     sameElse: 'DD/MM/YYYY',
  //   },
  // });
  useEffect(() => {
    if(isFocused){  
      getAvailability();
    }
  }, [isFocused]);
  const [hover,setHover]=useState('1');
  const [curr,setCurr]=useState('chat');
  const [data,setData]=useState({});

  const consId = route?.params?.id;
  const getAvailability = () => {
    getAvailabilityStatus({id: consId})
      .then(it => {
        console.log("it :: ", it);
        showLog(it);
        if(it?.success){
          setData(it?.result);
        }
      })
      .catch(err => {
        showLog(err);
      });
  };

  return (
    <>
          <CommonHeader navigation={navigation} title="Availability Status" shouldGoBack={true} />
      <View style={{flex: 1, backgroundColor: COLORS.WHITE}}>
      {
        data[curr]?.length>0?
      
        data[curr].map(item => {
          showLog(item);
          return (
            <View>
              <View
                style={{
                  width: '100%',
                  backgroundColor: '#F4F4F4',
                  paddingVertical: 9,
                  paddingHorizontal: 24,
                  // marginTop: 15,
                }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontFamily: FONTS.FONT_REGULAR,
                    color: COLORS.GRAY_29,
                  }}>
                  {dayjs(item?._id).calendar()}
                </Text>
              </View>
              <View style={{flexDirection: 'row', marginHorizontal: 24}}>
                <View>
                  <FlatList
                    data={item?.entries[0]?.time}
                    keyExtractor={(item, index) => item._id}
                    scrollEnabled={false}
                    renderItem={({item, index}) => {
                      return (
                        <View style={{alignItems: 'center'}}>
                          {index == 0 && (
                            <View
                              style={{
                                height: 12,
                                width: 12,
                                borderRadius: 8,
                                backgroundColor: '#4A4A4A80',
                                marginTop: 25,
                              }}
                            />
                          )}
                          {index > 0 && (
                            <View
                              style={{
                                width: 2,
                                height: 54,
                                backgroundColor: '#4A4A4A80',
                              }}
                            />
                          )}
                          {index > 0 && (
                            <View
                              style={{
                                height: 12,
                                width: 12,
                                borderRadius: 8,
                                backgroundColor: '#4A4A4A80',
                              }}
                            />
                          )}
                        </View>
                      );
                    }}
                  />
                </View>
                <View style={{flex: 1}}>
                  {item?.entries[0]?.time?.map((item, index) => {
                    showLog(item);
                    return (
                      <View style={{marginTop: 10}}>
                        <View
                          style={{
                            borderWidth: 1,
                            paddingVertical: 9,
                            alignItems: 'center',
                            borderRadius: 20,
                            // width:'80%',
                            marginHorizontal: 24,
                            borderColor: '#4A4A4A80',
                            marginBottom: 13,
                          }}>
                          <Text
                            style={{
                              fontSize: 16,
                              fontFamily: FONTS.FONT_REGULAR,
                              color: '#505050',
                            }}>
                            {item?.startTime} - {item?.endTime}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>
          );
        }):
        <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:25,color:COLORS.GRAY_29,marginTop:'55%',textAlign:'center'}}>Not available</Text>
      }
      </View>
      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            height: 52,
            borderWidth: 1,
            borderColor: '#FFF',
            bottom: Platform.OS=="android"?18:25,
            backgroundColor: '#FFF',
            borderRadius: 77,
            marginHorizontal: 19,
            paddingVertical: 2,
            alignSelf:'flex-end'
          },
          styles.navigateComponent,
        ]}>
        <TouchableOpacity
          style={{
            backgroundColor: hover === '1' ? '#F4F4F4' : '#FFF',
            height: '100%',
            flex: 1,
            borderTopLeftRadius: 77,
            borderBottomLeftRadius: 77,
            marginLeft: 2,
          }}
          onPress={() => {
            setHover('1');
            setCurr('chat');
          }}>
          <View
            style={{
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 6,
              marginLeft: 2,
            }}>
            <Image
              source={IMAGES.CHAT_ICON_IMAGE}
              resizeMode="contain"
              style={{height: 16, width: 21}}
              tintColor={ '#484848'}
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 12,
                color:  '#484848',
                marginTop: 3,
              }}>
              Chat
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            backgroundColor: hover === '2' ? '#F4F4F4' : '#FFF',
            height: '100%',
            flex: 1,
          }}
          onPress={() => {
            setHover('2');
            setCurr('call')
          }}>
          <View
            style={{
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 6,
            }}>
            <Image
              source={IMAGES.CALL_ICON}
              resizeMode="contain"
              style={{height: 16, width: 16}}
              tintColor={'#484848'}
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 12,
                color:  '#484848',
                marginTop: 3,
              }}>
              Call
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            backgroundColor: hover === '3' ?  '#F4F4F4' : '#FFF',
            height: '100%',
            flex: 1,
            borderTopRightRadius: 77,
            borderBottomRightRadius: 77,
            marginRight: 2,
          }}
          onPress={() => {
            setHover('3');
            setCurr('video')
          }}>
          <View
            style={{
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 6,
            }}>
            <Image
              source={IMAGES.VIDEO_CALL_ICON}
              resizeMode="contain"
              style={{height: 16, width: 21}}
              tintColor={ '#484848'}
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 12,
                color:  '#484848',
                marginTop: 3,
              }}>
              Video
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </>
  );
};

export default AvailabilityStatus;

const styles = StyleSheet.create({navigateComponent: {
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.20)',
        shadowOffset: {
          width: 1,
          height: 1,
        },
        shadowOpacity: 1,
        shadowRadius: 5,
      },
      android: {
        elevation: 5,
      },
    }),
  },});
