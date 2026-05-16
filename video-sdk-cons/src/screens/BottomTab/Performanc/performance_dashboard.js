import React, { Fragment, useCallback, useEffect, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import FONTS from '../../../constants/Fonts';
import { calculateHeight, calculateWidth } from '../../../constants/Dimensions';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { navigate } from '../../_index';
import { _appScreens } from '../../_names';
import QuestionMark from '../../../assets/icons/QuestionMark.svg';
import { ENDPOINTS, _get, _post } from '../../../constants/Networking';
import ErrorToast from '../../../components/ErrorToast';
import { useSelector } from 'react-redux';
import { useAnalytics } from '../../../hooks/useAnalytics';
import SimpleWrapper from '../../../components/simple-wrapper';
import { API_URL } from '../../../utils/constants';

const ratingData = [
  { color: '#C92F38', value: 'Poor' },
  { color: '#FFD600', value: 'Average' },
  { color: '#2AB67E', value: 'Excellent' },
];

const PerformanceContainer = ({ route }) => {
  const navigation = useNavigation();
  const { logEvent } = useAnalytics('PerformanceContainer');
  
  // Debug logging for route params
  const state = useSelector((state) => state.user);
  const isFocused = useIsFocused();

  const [performanceReport, setPerformanceReport] = useState([]);
  const [data, setData] = useState({
    onlineTime: { rating: '', rank: '' },
    customerRetention: { rating: '', rank: '' },
    averageTalktime: { rating: '', rank: '' },
    chatAvailability: { rating: '', rank: '' },
    callAvailability: { rating: '', rank: '' },
    newUserServedProperly: { rating: '', rank: '' },
    newCustomerConversion: { rating: '', rank: '' },
    loyalCustomers: { rating: '', rank: '' },
    averageChatRating: { rating: '', rank: '' },
    averageCallRating: { rating: '', rank: '' },
    customerSatisfaction: { rating: '', rank: '' },
    newUserRating: { rating: '', rank: '' },
    newUserRetention: { rating: '', rank: '' },
    freeCustomerRating: { rating: '', rank: '' },
    paidCustomerRating: { rating: '', rank: '' },
    missedChatCall: { rating: '', rank: '' },
  });
  const [tableData, setTableData] = useState({
    rank: '',
    otherPerformance: { earning: '', live: '', follower: '' },
    onlineTime: {
      chat: { online: '', busy: '' },
      call: { online: '', busy: '' },
      video: { online: '', busy: '' },
      live: { online: '', busy: '' },
    },
  });


  // Make performanceData reactive to performanceReport state changes
  const [performanceData,setPerformanceData] = useState([
    'Performance Parameters',
    {
      heading: 'Online Time (hrs)',
      information:
        "Online time is how much time you spend available to receive calls from customers on Vedic Meet in the past 7 days, on average. However, your online availability rate can change over time. For example, if you take a day off, your online availability rate will decrease. Or, if you start working more hours, your online availability rate will increase.\n\nVedic Meet calculates your online availability rate for the past 7 days. This means that your online availability rate is constantly being updated.",
      rating: performanceReport.last7DaysOnlineTime || 0,
      rank: '',
      scale: ["0", "4", "8", "24"]
    },
    {
      heading: 'New Customer Conversion %',
      information:
        "New Customer Conversion is a way to measure how many new customers you turn into paying customers. For example, if you talk to 100 new customers, and 20 of them make a purchase from you, your New Customer Conversion rate is 20%. This rate can go up or down, even if you didn't work the day before",
      rating: performanceReport.last7DaysConversionPercentage || 0,
      rank: '',
      scale: ["0.0", "5.0", "10.0", "100"]
    },
    'Profile Performance',
    {
      heading: 'Free Customer Average Rating',
      information: `Free Customer Rating is the average rating you got from customers on your promo orders in the last 30 days. It doesn't matter if a customer deletes their rating, the system still counts it. Every astrologer has a Free Customer Rating.

Your Free Customer Rating can change every day, even if you don't work on any promo orders that day. This is because the 30-day period that is used to calculate Free Customer Rating is constantly changing.`,
      rating: performanceReport.freeRatingsPercentage || 0,
      rank: '',
      scale: ["0.0", "4.0", "4.2", "5.0"]
    },
    {
      heading: 'Paid Customer Average Rating',
      information: `Paid Customer Rating is a measure of how well a consultant has performed in their paid orders (Chat+Call+Video Call) over the past 30 days. It is calculated by averaging the ratings that customers have given the astrologer for their paid orders, excluding any promotional offers.

The Average Paid Customer Rating can change over time, even if the consultant does not have any new interactions on a particular day. This is because the 30-day period is constantly moving forward.`,
      rating: performanceReport.paidRatingsPercentage || 0,
      rank: '',
      scale: ["0.0", "4.0", "4.5", "5.0"]
    },
    {
      heading: 'Missed Chat/Call',
      information: `Missed Chat/Call refers to the number of chats, calls, or video calls you missed in a month. This is calculated from the first day to the last day of the month.

This shows the count of missed calls and chats from the 1st day of the month to the last day of the month.`,
      rating: performanceReport.last30DaysMissedCall || 0,
      rank: '',
      scale: ["0", "5", "10", "50"]
    },
  ]); 

    // Update performanceData when performanceReport changes
  useEffect(() => {
    
    // Only update if we have actual data
    const hasData = performanceReport && Object.keys(performanceReport).length > 0;
    
    if (!hasData) {
      return;
    }
    
    const updatedPerformanceData = [
      'Performance Parameters',
      {
        heading: 'Online Time (hrs)',
        information:
          "Online time is how much time you spend available to receive calls from customers on Vedic Meet in the past 7 days, on average. However, your online availability rate can change over time. For example, if you take a day off, your online availability rate will decrease. Or, if you start working more hours, your online availability rate will increase.\n\nVedic Meet calculates your online availability rate for the past 7 days. This means that your online availability rate is constantly being updated.",
        rating: performanceReport.last7DaysOnlineTime || 0,
        rank: '',
        scale: ["0", "4", "8", "24"]
      },
      {
        heading: 'New Customer Conversion %',
        information:
          "New Customer Conversion is a way to measure how many new customers you turn into paying customers. For example, if you talk to 100 new customers, and 20 of them make a purchase from you, your New Customer Conversion rate is 20%. This rate can go up or down, even if you didn't work the day before",
        rating: performanceReport.last7DaysConversionPercentage || 0,
        rank: '',
        scale: ["0.0", "5.0", "10.0", "100"]
      },
      'Profile Performance',
      {
        heading: 'Free Customer Average Rating',
        information: `Free Customer Rating is the average rating you got from customers on your promo orders in the last 30 days. It doesn't matter if a customer deletes their rating, the system still counts it. Every astrologer has a Free Customer Rating.

Your Free Customer Rating can change every day, even if you don't work on any promo orders that day. This is because the 30-day period that is used to calculate Free Customer Rating is constantly changing.`,
        rating: performanceReport.freeRatingsPercentage || 0,
        rank: '',
        scale: ["0.0", "4.0", "4.2", "5.0"]
      },
      {
        heading: 'Paid Customer Average Rating',
        information: `Paid Customer Rating is a measure of how well a consultant has performed in their paid orders (Chat+Call+Video Call) over the past 30 days. It is calculated by averaging the ratings that customers have given the astrologer for their paid orders, excluding any promotional offers.

The Average Paid Customer Rating can change over time, even if the consultant does not have any new interactions on a particular day. This is because the 30-day period is constantly moving forward.`,
        rating: performanceReport.paidRatingsPercentage || 0,
        rank: '',
        scale: ["0.0", "4.0", "4.5", "5.0"]
      },
      {
        heading: 'Missed Chat/Call',
        information: `Missed Chat/Call refers to the number of chats, calls, or video calls you missed in a month. This is calculated from the first day to the last day of the month.

This shows the count of missed calls and chats from the 1st day of the month to the last day of the month.`,
        rating: performanceReport.last30DaysMissedCall || 0,
        rank: '',
        scale: ["0", "5", "10", "50"]
      },
    ];
    
    setPerformanceData(updatedPerformanceData);
  }, [performanceReport]);
  
  useFocusEffect(
    useCallback(() => {
      fetchPerformanceReport();
    }, [isFocused]),
  );


const fetchPerformanceReport = async () => {
  const response = await _get(API_URL + ENDPOINTS.mainStack.fetchPerformanceReport);
  if (response.success == true) {
    setPerformanceReport(response.data);
  }
  else{
    ErrorToast(response.message);
  }
 
}
  return <SimpleWrapper
    title="Performance"
    hideElevation={false}
    backType="smart"
    onBackPress={() => {
      const fromScreen = route?.params?.fromScreen;
      
      // Always check the fromScreen parameter first
      if (fromScreen === 'performance') {
        // If user came from performance screen, go back to it
        navigate('app', { screen: _appScreens.performance });
      } else {
        // If user came from drawer or other places, go back to drawer
        navigate('app', { screen: 'home' });
      }
    }}
    rightHeader={<QuestionMark
      onPress={() => {
        const fromScreen = route?.params?.fromScreen;
        navigation.navigate('PerformanceDetailContainer', { fromScreen: fromScreen });
      }}
      style={{ marginRight: calculateWidth(3) }}
    />
    }>

    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={styles.ratingContainer}>
        {ratingData.map((element, index) => (
          <View key={index} style={styles.ratingInnerContainer}>
            <View
              style={[
                styles.ratingPoint,
                { borderColor: element.color },
              ]}></View>
            <Text style={styles.ratingText}>{element.value}</Text>
          </View>
        ))}
      </View>
      {performanceData.map((element, index) => {
        return (
        <Fragment key={index}>
          {typeof element == 'string' ? (
            <Text style={styles.header}>
              {element}
              {index == performanceData.length - 2 && (
                <Text style={{ fontFamily: FONTS.FONT_REGULAR }}>
                  {' '}
                  (Average of last 7 days)
                </Text>
              )}
            </Text>
          ) : (
            <PerformanceCard
              heading={element.heading}
              information={element.information}
              rating={element.rating}
              ranking={element.rank}
              scale={element.scale}
            />
          )}
        </Fragment>
        );
      })}
    
    </ScrollView>
    <View style={styles.footerContainer}>
      <View style={styles.footerInnerContainer}>
        <Text style={styles.footerText}>Impact of Score</Text>
        <Text
          onPress={() => navigation.navigate('PerformanceDetailContainer')}
          style={styles.knowMore}>
          Know more
        </Text>
      </View>
    </View>
  </SimpleWrapper>

};

const PerformanceCard = ({
  heading,
  information,
  rating,
  ranking,
  scale,
}) => {
  // Debug log to see the props
  return (
    <View style={cardStyles.container}>
      <Text style={cardStyles.heading}>{heading}</Text>
      {!heading.includes("Missed Chat/Call") &&

      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row' }}>
          <View
            style={{
              width: calculateWidth(27),
              height: calculateHeight(1.5),
              backgroundColor: '#C92F38',
              borderTopLeftRadius: 100,
              borderBottomLeftRadius: 100,
            }}></View>
          <View
            style={{
              width: calculateWidth(27),
              height: calculateHeight(1.5),
              backgroundColor: '#FFD600',
            }}></View>
          <View
            style={{
              width: calculateWidth(27),
              height: calculateHeight(1.5),
              backgroundColor: '#2AB67E',
              borderTopRightRadius: 100,
              borderBottomRightRadius: 100,
            }}></View>
        </View>
        <View
          style={{
            width: calculateWidth(83),
            flexDirection: 'row',
            justifyContent: 'space-between',
          }}>
          {(scale || ["0.0", "5.0", "10.0", "20"]).map(it => {
            return (
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 12,
                  color: '#4A4A4A',
                }}>
                {it}
              </Text>
            )
          })}
        </View>
      </View>}
      <View
        style={{
          width: calculateWidth(89.5),
          marginLeft: calculateWidth(-3),
          borderBottomWidth: 1,
          borderColor: 'rgba(74, 74, 74, 0.50)',
          marginVertical: calculateHeight(1),
        }}></View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: calculateWidth(81),
          alignSelf: 'center',
        }}>
        <Text
          style={{
            color: '#4A4A4A',
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 15,
          }}>
         { heading == "Missed Chat/Call" ? "Number of missed Chat/Call" : "Your Score"}
        </Text>
        <Text style={{ color: '#4A4A4A', fontFamily: FONTS.FONT_REGULAR }}>
          {rating ? rating?.toFixed(2) : 0}
        </Text>
      </View>
      <View
        style={{
          width: calculateWidth(83),
          height: calculateHeight(1.8),
          backgroundColor: '#D9D9D9',
          borderRadius: 100,
          alignSelf: 'center',
          overflow: 'hidden'
        }}>
        <View
          style={{
            width:
              ((Number(rating) <= scale[3] ? Number(rating) : scale[3]) / scale[3]) *
              calculateWidth(83),
            height: '100%',
            backgroundColor: heading == "Missed Chat/Call" ? '#C92F38' : rating < scale[1] ? '#C92F38' : rating < scale[2] ? "#FFD600" : "#2AB67E",
            borderRadius: 100,
          }}></View>
      </View>
      <Text style={cardStyles.information}>{information}</Text>
    </View>
  );
};


const styles = StyleSheet.create({
  availabilityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#4A4A4A',
    borderRadius: 10,
    justifyContent: 'space-between',
    paddingVertical: calculateHeight(0.7),
    marginHorizontal: calculateWidth(5),
  },
  availabilityText: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
    marginLeft: calculateWidth(4),
  },
  rightIcon: {
    color: '#4A4A4A',
    fontSize: 25,
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginHorizontal: calculateWidth(3),
    marginVertical: calculateHeight(1),
  },
  ratingInnerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingPoint: {
    borderWidth: 8,
    borderRadius: 100,
    marginRight: calculateWidth(2),
  },
  ratingText: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
  },
  header: {
    paddingHorizontal: calculateWidth(6),
    paddingVertical: calculateHeight(1.5),
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_MEDIUM,
    fontSize: 18,
    marginVertical: calculateHeight(1),
  },
  footerContainer: {
    height: calculateHeight(10),
    backgroundColor: '#fff',
    justifyContent: 'center',
    elevation: 10,
  },
  footerInnerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'rgba(74, 74, 74, 0.50)',
    paddingVertical: calculateHeight(1.3),
    marginHorizontal: calculateWidth(5),
    borderRadius: 10,
  },
  footerText: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 17,
    marginLeft: calculateWidth(3),
  },
  knowMore: {
    color: '#fff',
    backgroundColor: '#C92F38',
    alignSelf: 'center',
    marginRight: calculateWidth(3),
    paddingHorizontal: calculateWidth(3),
    paddingVertical:
      Platform.OS == 'android' ? calculateHeight(0.5) : calculateHeight(0.8),
    borderRadius: 5,
    fontSize: 12,
    overflow: 'hidden',
  },
});

const cardStyles = StyleSheet.create({
  container: {
    ...Platform.select({
      android: {
        elevation: 10,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
      }
    }),
    backgroundColor: '#fff',
    marginVertical: calculateHeight(1.5),
    marginHorizontal: calculateWidth(5),
    borderRadius: 10,
    paddingVertical: calculateHeight(2),
    paddingHorizontal: calculateWidth(3),
  },
  heading: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_MEDIUM,
    fontSize: 15,
    marginLeft: calculateWidth(1.5),
    marginBottom: calculateHeight(1.5),
  },
  information: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    marginVertical: calculateHeight(1.5),
    textAlign: 'left',
    fontSize: 13,
  },
  rank: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_MEDIUM,
  },
});

export default PerformanceContainer;
