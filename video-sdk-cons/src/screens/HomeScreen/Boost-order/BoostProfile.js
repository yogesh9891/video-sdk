import React from 'react';
import Header from '../../../components/Header';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import FONTS from '../../../constants/Fonts';
import {calculateHeight, calculateWidth} from '../../../constants/Dimensions';
import { useAnalytics } from '../../../hooks/useAnalytics';

const data = [
  {
    heading: 'What is Boost?',
    information:
      "Boost is a special feature that helps you get noticed by more users on our app. It's like making your profile shine brighter so that new people can easily find you. By boosting your profile regularly, you can attract new customers and build a bigger base.",
  },
  {
    heading: 'How Does Boost Work?',
    information: `Imagine there are special "boost slots" available throughout the day. When you turn on Boost, the system automatically puts your profile in these slots, making you more visible for 30 minutes each time. But remember, you can only get boosted if:`,
    points: [
      `You're online and available for consultations.`,
      `There's no one waiting to connect with you in your queue.`,
    ],
  },
  {
    heading: 'Important Points:',
    information:
      "While boosted, you'll earn 30% of your usual customer price for each new user who joins your waitlist during that time. But don't worry, it gets better! Once a user has spent a total of 30 minutes with you, your earnings for that user will increase to the full 50% of your customer price.",
  },
  {
    heading: "Don't pay boost charges for past clients!",
    information:
      "If someone who has already connected with you in the past 7 days joins your waitlist during a boost slot, you won't be charged the boost fee for them. That way, you can focus on connecting with new clients while still earning from existing ones.",
  },
  {
    heading: 'Who can use Boost?',
    information:
      'Only exclusive astrologers, those with the green tick, are eligible for boost. This ensures that only the most qualified and trusted professionals get the opportunity to reach more clients.',
  },
  {
    heading: 'More than just ratings',
    information:
      "While customer ratings are important, your eligibility for boost is based on a broader set of factors related to the quality of your work and performance. These factors are confidential to maintain fairness and a positive environment for all consultants.\n\nIf you're not currently eligible for a boost, don't worry! You can improve your profile quality by focusing on providing excellent service and exceeding customer expectations. This will ultimately help you attract more clients and unlock the benefits of using Boost.\n\n\nThink of it like this: boosting gives you a head start to attract new clients, and the more you connect with them, the more you earn!",
  },
];

const BoostProfileContainer = () => {
  const {logEvent} = useAnalytics('BoostProfileContainer');

  return (
    <Header heading="Boost Profile" elevation backType="drawer">
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.heading}>
          Boost Your Profile and Be Seen by More Users!
        </Text>
        {data.map((element, index) => (
          <View key={index} style={{marginHorizontal: calculateWidth(5)}}>
            <Text style={styles.subheading}>{element.heading}</Text>
            <Text style={styles.information}>{element.information}</Text>
            <View style={{marginVertical: calculateHeight(1)}}>
              {element.points &&
                element.points.map((childElement, childIndex) => (
                  <View
                    key={childIndex}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      marginHorizontal: calculateWidth(2),
                    }}>
                    <View
                      style={{
                        borderColor: '#4A4A4A',
                        borderWidth: 2.5,
                        borderRadius: 100,
                        marginTop: calculateHeight(1.6),
                        marginRight: calculateWidth(2),
                        backgroundColor: '#4A4A4A',
                      }}></View>
                    <Text
                      style={{
                        color: '#4A4A4A',
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 15,
                      }}>
                      {childElement}
                    </Text>
                  </View>
                ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </Header>
  );
};

const styles = StyleSheet.create({
  heading: {
    backgroundColor: '#F4F4F4',
    paddingHorizontal: calculateWidth(5),
    paddingVertical: calculateHeight(1.5),
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_MEDIUM,
    fontSize: 15,
    marginTop: calculateHeight(0.2),
  },
  subheading: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_MEDIUM,
    fontSize: 15,
    marginVertical: calculateHeight(1),
  },
  information: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 15,
  },
});

export default BoostProfileContainer;
