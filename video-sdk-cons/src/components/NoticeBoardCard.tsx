import React from 'react';
import {Image, Linking, Platform, Pressable, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import FONTS from '../constants/Fonts';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';
import dayjs from 'dayjs';
import {useNavigation} from '@react-navigation/native';
import Hyperlink from 'react-native-hyperlink';
import { _appScreens } from '../screens/_names';

type props = {
  item: {
    id: string;
    name: string;
    content: string;
    timestamp: string;
    newFlag: boolean;
  };
};

const NoticeBoardCard = ({item}: props) => {
  const navigation = useNavigation();
  const timestamp = dayjs(item.timestamp).format('DD MMM YY, hh:mm A');
  const handlePress = () => {
  navigation.navigate(_appScreens.noticeDetailContainer, {
    id: item.id,
    name: item.name,
    timestamp: timestamp,
  });
  };
  return (
    <TouchableOpacity
      style={[
        styles.container,
        {backgroundColor: item.newFlag ? '#C92F380D' : '#fff'},
      ]}
      onPress={handlePress}
     >
      {item.newFlag && <Text style={styles.newText}>New</Text>}
      <Hyperlink onPress={(url,text)=>{
        Linking.openURL(url);
      }} linkDefault={Platform.OS === 'android'?false:true} linkStyle={{color: 'blue'}}>
        <Text style={styles.content}>
          Dear {item.name},{'\n'}
          {'\n'}
          {item.content}
          {'\n'}
          {'\n'}Regards{'\n'}Team Vedic Meet{'\n'}
        </Text>
      </Hyperlink>
      <View style={styles.timestampContainer}>
        <Text style={styles.timestamp}>{timestamp}</Text>
        <Image
          source={require('../assets/icons/NoticeBoard.png')}
          style={styles.icon}
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: '#4A4A4A',
    marginVertical: calculateHeight(1.5),
    marginHorizontal: calculateWidth(5),
    paddingHorizontal: calculateWidth(3),
    paddingTop: calculateHeight(2),
    paddingBottom: calculateHeight(1),
    borderRadius: 10,
  },
  newText: {
    color: '#C92F38',
    fontFamily: FONTS.FONT_REGULAR,
    position: 'absolute',
    alignSelf: 'flex-end',
    paddingRight: calculateWidth(3),
    paddingTop: calculateHeight(0.5),
  },
  content: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
  },
  timestampContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timestamp: {
    color: '#4A4A4A',
    opacity: 0.5,
    fontFamily: FONTS.FONT_REGULAR,
  },
  icon: {
    width: calculateWidth(10),
    height: calculateHeight(4),
    objectFit: 'contain',
  },
});

export default NoticeBoardCard;
