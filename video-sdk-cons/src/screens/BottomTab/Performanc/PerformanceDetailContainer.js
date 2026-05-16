import React, {Fragment, useState} from 'react';
import Header from '../../../components/Header';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import FONTS from '../../../constants/Fonts';
import {calculateHeight, calculateWidth} from '../../../constants/Dimensions';
import FastImage from 'react-native-fast-image';
import {useRoute, useNavigation} from '@react-navigation/native';
import { _appScreens } from '../../_names';
import { useAnalytics } from '../../../hooks/useAnalytics';

const performanceData = [
  'Categories',
  {
    header: '1. Ratings',
    image: {
      uri: require('../../../assets/images/Rating.png'),
      width: calculateWidth(80),
      height: calculateHeight(15),
    },
  },
  "Imagine your ratings as a scorecard that shows how well you've been doing as a consultant on Vedic Meet. Just like in school, higher ratings mean you're doing a great job, while lower ratings indicate areas for improvement.",
  {
    question: 'Q1: What are ratings?',
    answer:
      "Think of ratings as an average of all the grades your 'students' (consultants) give you after your sessions. These grades are based on your consultations, not any promotional offers. The system considers all reviews, even if they've been deleted.",
  },
  {
    question: 'Q2: What does my rank mean?',
    answer:
      "Your rank compares your overall rating performance to other consultants on Vedic Meet. It's like your position in class. A higher rank means you're among the top consultants, while a lower rank suggests there's room for improvement.",
  },
  {
    question: 'Q3: When will I see my updated rank?',
    answer:
      "Just like your grades aren't updated every minute, your rank is updated every night between 4-7AM (IST). So, check back in the morning to see your latest standing.",
  },
  {
    question: 'Q4: What does my ratings score mean?',
    answer: `Think of your ratings score as a report card. Excellent (Green) means you're doing fantastic! Keep up the great work, and the system will promote you to more customers. 

Average (Yellow) indicates there's room for improvement. Work on enhancing your consultations to attract more clients. Improve your consultations to attract more customers. Otherwise getting work will not be that easy.
      
Poor (Red) is a wake-up call. Take significant steps to improve your consultations, or it may be difficult to find clients.`,
  },
  {
    header: '2. Performance',
    image: {
      uri: require('../../../assets/images/Performance.png'),
      width: calculateWidth(80),
      height: calculateHeight(15),
    },
  },
  {
    question: 'Q1: What are ratings?',
    answer:
      "Think of ratings as an average of all the grades your 'students' (consultants) give you after your sessions. These grades are based on your consultations, not any promotional offers. The system considers all reviews, even if they've been deleted.",
  },
  {
    question: 'Q2: What does my rank mean?',
    answer:
      "Your rank compares your overall rating performance to other consultants on Vedic Meet. It's like your position in class. A higher rank means you're among the top consultants, while a lower rank suggests there's room for improvement.",
  },
  {
    header: '3. Earnings',
    image: {
      uri: require('../../../assets/images/Earnings.png'),
      width: calculateWidth(80),
      height: calculateHeight(15),
    },
  },
  {
    question: 'Q1: What are ratings?',
    answer:
      "Think of ratings as an average of all the grades your 'students' (consultants) give you after your sessions. These grades are based on your consultations, not any promotional offers. The system considers all reviews, even if they've been deleted.",
  },
  {
    question: 'Q2: What does my rank mean?',
    answer:
      "Your rank compares your overall rating performance to other consultants on Vedic Meet. It's like your position in class. A higher rank means you're among the top consultants, while a lower rank suggests there's room for improvement.",
  },
  {
    header: '4. Followers',
    image: {
      uri: require('../../../assets/images/Follower1.png'),
      width: calculateWidth(80),
      height: calculateHeight(15),
    },
  },
  {
    question: 'Q1: What are ratings?',
    answer:
      "Think of ratings as an average of all the grades your 'students' (consultants) give you after your sessions. These grades are based on your consultations, not any promotional offers. The system considers all reviews, even if they've been deleted.",
  },
  {
    question: 'Q2: What does my rank mean?',
    answer:
      "Your rank compares your overall rating performance to other consultants on Vedic Meet. It's like your position in class. A higher rank means you're among the top consultants, while a lower rank suggests there's room for improvement.",
  },
];

const tagData = [
  'How do I get the Must Try/Top Coice/Top Rated tag?',
  {
    header:
      'To qualify for the “Must Try” tag, you need to meet a few criteria:',
  },
  {
    bullet: true,
    text: 'Your Customer Satisfaction score should be greater than or equals to 90',
  },
  {
    bullet: true,
    text: 'Your New Customer conversion percentage should be greater than or equals to 5',
  },
  {
    bullet: true,
    text: 'You must have an average of 5 hours of busy time in the last 7 days or 30 days, or your earnings in the last 7 days or 30 days should be more than 3 lac (3,00,000 INR).',
  },
  {
    bullet: true,
    text: 'Your loyal customers percentage should be greater than or equal to 25.',
  },
  {
    bullet: true,
    text: 'Your percentage of Promotional Orders (POs) properly should be greater than or equals to 84',
  },
  {
    header:
      'To qualify for the “Top Choice” tag, you need to meet a few criteria:',
  },
  {
    bullet: true,
    text: 'Your Customer Satisfaction score should be greater than or equals to 90',
  },
  {
    bullet: true,
    text: 'Your New Customer conversion percentage should be greater than or equals to 5',
  },
  {
    bullet: true,
    text: 'You must have an average of 6 hours of busy time in the last 7 days or 30 days, or your earnings in the last 7 days or 30 days should be more than 4 lac (4,00,000 INR).',
  },
  {
    bullet: true,
    text: 'Your loyal customers percentage should be greater than or equal to 25.',
  },
  {
    bullet: true,
    text: 'Your percentage of Promotional Orders (POs) properly should be greater than or equals to 84',
  },
  {
    header:
      'To qualify for the “Top Rated” tag, you need to meet a few criteria:',
  },
  {
    bullet: true,
    text: 'Your Customer Satisfaction score should be greater than or equals to 90',
  },
  {
    bullet: true,
    text: 'Your New Customer conversion percentage should be greater than or equals to 5',
  },
  {
    bullet: true,
    text: 'You must have an average of 8 hours of busy time in the last 7 days or 30 days, or your earnings in the last 7 days or 30 days should be more than 5 lac (5,00,000 INR).',
  },
  {
    bullet: true,
    text: 'Your loyal customers percentage should be greater than or equal to 25.',
  },
  {
    bullet: true,
    text: 'Your percentage of Promotional Orders (POs) properly should be greater than or equals to 84',
  },
];

const PerformanceDetailContainer = () => {
  const navigation = useNavigation();
  const {logEvent} = useAnalytics('PerformanceDetailContainer');

  const route = useRoute();
  const heading =
    route.params?.tag == undefined ? 'Performance Dashboard' : 'Tags';
  const data = route.params?.tag == undefined ? performanceData : tagData;

  const [loading, setLoading] = useState(false);
  return (
            <Header heading={heading} elevation backType="smart" onBackPress={() => {
          // Custom back handler to go back to performance_dashboard with preserved parameters
          const fromScreen = route?.params?.fromScreen;
          navigation.navigate('app', { 
            screen: 'performance-dashboard',
            params: { fromScreen: fromScreen }
          });
        }}>
      {loading ? (
        <ActivityIndicator color="#CD2F38" style={{top: calculateHeight(45)}} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {data.map((element, index) => {
            const firstElement = index == 0;
            return (
              <Fragment key={index}>
                {typeof element == 'string' ? (
                  <Text
                    style={[
                      styles.text,
                      {
                        fontFamily: firstElement
                          ? FONTS.FONT_MEDIUM
                          : FONTS.FONT_REGULAR,
                        fontSize: firstElement ? 18 : 15,
                      },
                    ]}>
                    {element}
                  </Text>
                ) : element.image ? (
                  <View>
                    <Text style={styles.header}>{element.header}</Text>

                    <View style={styles.imageContainer}>
                      <FastImage
                        source={element.image.uri}
                        style={{
                          width: element.image.width,
                          height: element.image.height,
                        }}
                        resizeMode={FastImage.resizeMode.contain}
                      />
                    </View>
                  </View>
                ) : element.bullet ? (
                  <View style={styles.bulletContainer}>
                    <Text style={styles.bulletPoint}>•</Text>
                    <Text style={styles.bulletText}>{element.text}</Text>
                  </View>
                ) : (
                  <Text style={styles.question}>
                    {element.question}
                    <Text style={styles.answer}>{'\n\n' + element.answer}</Text>
                  </Text>
                )}
              </Fragment>
            );
          })}
          <Text
            style={[
              styles.header,
              {
                width: calculateWidth(100),
                paddingRight: calculateWidth(7),
                color: '#CD2F38',
                alignSelf: 'center',
                textAlign: 'center',
              },
            ]}>
            EXTRA'S
          </Text>
          <Text
            style={{
              marginHorizontal: calculateWidth(6),
              marginVertical: calculateHeight(2),
              color: '#4A4A4A',
              fontFamily: FONTS.FONT_REGULAR,
              paddingRight: calculateWidth(3),
            }}>
            If you want to have an average of 4 hours of being busy, it means
            you should aim for either a total of 28 hours of being busy in the
            last 7 days or 120 hours in the last 30 days. The idea behind this
            is that if you take 2-3 days off, you should still ensure that
            either the 7-day or 30-day total busy time requirement is met. The
            system doesn't have a way to skip the days you were on leave. This
            is how we calculate the average busy time for everyone.
          </Text>
        </ScrollView>
      )}
    </Header>
  );
};

const styles = StyleSheet.create({
  text: {
    marginHorizontal: calculateWidth(4),
    marginVertical: calculateHeight(2),
    color: '#4A4A4A',
  },
  header: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_MEDIUM,
    fontSize: 17,
    backgroundColor: '#F4F4F4',
    paddingVertical: calculateHeight(1.5),
    paddingLeft: calculateWidth(5),
  },
  imageContainer: {
    backgroundColor: '#F4F4F4',
    marginTop: calculateHeight(1.5),
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: calculateHeight(2),
    overflow: 'hidden',
  },
  videoContainer: {
    marginVertical: calculateHeight(4),
    paddingVertical: calculateHeight(3),
    paddingHorizontal: calculateWidth(5),
    backgroundColor: '#fff',
    borderRadius: 10,
    borderColor: '#994D00',
    borderWidth: 1,
  },
  video: {width: calculateWidth(60), height: calculateHeight(20)},
  bulletContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: calculateWidth(5),
  },
  bulletPoint: {
    fontSize: 15,
    color: '#4A4A4A',
    alignSelf: 'flex-start',
    marginTop: calculateHeight(1.4),
    // marginBottom: calculateHeight(2.2),
    // marginLeft: calculateWidth(1),
  },
  bulletText: {
    marginLeft: calculateWidth(2),
    // marginRight: calculateHeight(4),
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    marginVertical: calculateHeight(1),
  },
  question: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_MEDIUM,
    fontSize: 16,
    marginHorizontal: calculateWidth(4),
    marginVertical: calculateHeight(1),
  },
  answer: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 15,
  },
});

export default PerformanceDetailContainer;
