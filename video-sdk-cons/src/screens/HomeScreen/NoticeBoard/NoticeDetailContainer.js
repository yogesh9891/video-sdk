import {useRoute} from '@react-navigation/native';
import React, {useEffect, useState} from 'react';
import {ENDPOINTS, _get} from '../../../constants/Networking';
import ErrorToast from '../../../components/ErrorToast';
import {Image, Linking, Platform, ScrollView, StyleSheet, Text} from 'react-native';
import Header from '../../../components/Header';
import FONTS from '../../../constants/Fonts';
import {calculateHeight, calculateWidth} from '../../../constants/Dimensions';
import Hyperlink from 'react-native-hyperlink';
import { useAnalytics } from '../../../hooks/useAnalytics';
import { API_URL } from '../../../utils/constants';

const NoticeDetailContainer = () => {
  const {logEvent} = useAnalytics('NoticeDetailContainer');

  const {id, name, timestamp} = useRoute().params;
  const [content, setContent] = useState('');
  useEffect(() => {
    fetchData();
  }, []);
  const fetchData = async () => {
    const url = API_URL + ENDPOINTS.mainStack.fetchNoticeDetails + id;
    try {
      const response = await _get(url);
      setContent(response.result.noticeBoard.title);
    } catch (error) {
      ErrorToast(error);
    }
  };
  return (
    <Header heading="Notice Board" elevation>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.container}>
      <Hyperlink onPress={(url,text)=>{
        Linking.openURL(url);
      }} linkDefault={Platform.OS === 'android'?false:true} linkStyle={{color: 'blue'}}>
        <Text style={styles.content}>
          Dear {name},{'\n'}
          {'\n'}
          {content}
          {'\n'}
          {'\n'}Regards{'\n'}Team Vedic Meet{'\n'}
        </Text>
      </Hyperlink>

        <Text style={styles.timestamp}>{timestamp}</Text>
      </ScrollView>
      <Image
        source={require('../../../assets/icons/NoticeBoard.png')}
        style={styles.icon}
      />
    </Header>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: calculateWidth(5),
    marginVertical: calculateHeight(2),
  },
  content: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
  timestamp: {
    color: '#4A4A4A',
    opacity: 0.5,
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
  icon: {
    width: calculateWidth(10),
    height: calculateHeight(6),
    objectFit: 'contain',
    alignSelf: 'flex-end',
    position: 'absolute',
    top: calculateHeight(93),
    right: calculateWidth(5),
  },
});

export default NoticeDetailContainer;
