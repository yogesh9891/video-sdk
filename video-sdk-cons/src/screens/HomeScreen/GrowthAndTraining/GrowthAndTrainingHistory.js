import React, {useEffect, useState} from 'react';
import Header from '../../../components/Header';
import {ENDPOINTS, _get} from '../../../constants/Networking';
import ErrorToast from '../../../components/ErrorToast';
import {FlatList, Platform, StyleSheet, Text} from 'react-native';
import IFrameThumbnail from '../../../components/IFrameThumbnail';
import IFrame from '../../../components/IFrame';
import {calculateHeight, calculateWidth} from '../../../constants/Dimensions';
import FONTS from '../../../constants/Fonts';
import { useAnalytics } from '../../../hooks/useAnalytics';
import { API_URL } from '../../../utils/constants';


const GrowthAndTrainingHistory = () => {
  const {logEvent} = useAnalytics('GrowthAndTrainingHistory');

  const [data, setData] = useState([]);
  const [play, setPlay] = useState({state: false, value: ''});

  useEffect(() => {
    fetchHistory();
  }, []);
  const enableIFrame = (url) => {
    const videoID = extractVideoID(url);
    setPlay({
      state: true,
      value: videoID,
    });
  };

  const disableIFrame = () => {
    setPlay({
      state: false,
      value: '',
    });
  };

  const extractVideoID = (element) => {
    if (element.includes('youtube.com/watch'))
      return element.substring(element.indexOf('?') + 3);
    else if (element.includes('youtube.com/live'))
      return element.substring(
        element.indexOf('live') + 5,
        element.indexOf('?'),
      );
    else if (element.includes('youtu.be')) {
      if (element.includes('?'))
        return element.substring(
          element.indexOf('y') + 9,
          element.indexOf('?'),
        );
      else return element.substring(element.indexOf('y') + 9);
    } else if (element.includes('shorts')) {
      if (element.includes('?'))
        return element.substring(
          element.indexOf('shorts') + 7,
          element.indexOf('?'),
        );
      else return element.substring(element.indexOf('shorts') + 7);
    }
  };
  const fetchHistory = async () => {
    const url = API_URL + ENDPOINTS.mainStack.growthHistory;
    try {
      const response = await _get(url);
      const rawArray = [];
      response.result.list.map((element) => {
        const videoID = extractVideoID(element.videoLink);
        const obj = {
          thumbnail: `https://img.youtube.com/vi/${videoID}/0.jpg`,
          url: element.videoLink,
        };
        rawArray.push(obj);
      });
      setData(rawArray);
    } catch (error) {
      ErrorToast(error);
    }
  };

  return (
    <Header heading="History" elevation backType="drawer">
      <FlatList
        data={data}
        numColumns={2}
        columnWrapperStyle={{marginHorizontal: calculateWidth(1)}}
        renderItem={element => {
          const item = element.item;
          const index = element.index;
          return (
            <IFrameThumbnail
              key={index}
              thumbnail={item.thumbnail}
              enableIFrame={() => enableIFrame(item.url)}
            />
          );
        }}
        ListEmptyComponent={<Text style={styles.emptyText}>No Data Found</Text>}
      />
      <IFrame play={play} disableIFrame={disableIFrame} />
    </Header>
  );
};

const styles = StyleSheet.create({
  emptyText: {
    color: '#000',
    fontFamily: FONTS.FONT_BOLD,
    fontSize: 20,
    alignSelf: 'center',
    marginTop: calculateHeight(Platform.OS == 'android' ? 45 : 40),
  },
});

export default GrowthAndTrainingHistory;
