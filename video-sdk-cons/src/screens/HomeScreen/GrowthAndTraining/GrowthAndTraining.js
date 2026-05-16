import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {ENDPOINTS, _get } from '../../../constants/Networking';
import ErrorToast from '../../../components/ErrorToast';
import { calculateHeight, calculateWidth } from '../../../constants/Dimensions';
import EvilIcons from 'react-native-vector-icons/EvilIcons';
import { useNavigation } from '@react-navigation/native';
import IFrame from '../../../components/IFrame';
import IFrameThumbnail from '../../../components/IFrameThumbnail';
import MaterialCommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAnalytics } from '../../../hooks/useAnalytics';
import SimpleWrapper from '../../../components/simple-wrapper';
import { API_URL } from '../../../utils/constants';
import { _appScreens } from '../../_names';
import { navigate } from '../../_index';

const GrowthAndTraining = ({ route }) => {
  const { logEvent } = useAnalytics('GrowthAndTrainingList');

  const navigation = useNavigation();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [play, setPlay] = useState({ id: '', state: false, value: '' });

  useEffect(() => {
    setLoading(true);
    fetchCategories();
  }, []);

  // Check if a video was selected from home screen
  useEffect(() => {
    if (route?.params?.selectedVideo) {
      const { selectedVideo } = route.params;
      const videoID = extractVideoID(selectedVideo.videoLink);
      if (videoID) {
        setPlay({
          id: selectedVideo.id,
          state: true,
          value: videoID,
        });
      }
    }
  }, [route?.params?.selectedVideo]);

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

  const fetchCategories = async () => {
    const url = API_URL + ENDPOINTS.mainStack.growthCategories;
    try {
      const response = await _get(url);
      const rawArray = [];
      response.result.list.map(
        (element) => {
          const media = element.growthTrainingMedia.map(
            (mediaElement) => {
              const videoID = extractVideoID(mediaElement.videoLink);
              return {
                ...mediaElement,
                thumbnail: `https://img.youtube.com/vi/${videoID}/0.jpg`,
              };
            },
          );
          const obj = {
            id: element._id,
            title: element.title,
            media: media,
          };
          media.length > 0 && rawArray.push(obj);
        },
      );
      setData(rawArray);
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };

  const RenderItem = ({
    item,
  }) => {
    return (
      <IFrameThumbnail
        thumbnail={item.thumbnail}
        enableIFrame={() => enableIFrame(item._id, item.videoLink)}
      />
    );
  };

  const enableIFrame = (id, url) => {
    const videoID = extractVideoID(url);
    setPlay({
      id: id,
      state: true,
      value: videoID,
    });
  };

  const disableIFrame = () => {
    setPlay({ ...play, id: '', state: false, value: '' });
  };
  return (
    <SimpleWrapper
      title="Training Sessions"
      rightHeader={
        <MaterialCommunityIcon
          name="history"
          style={styles.historyIcon}
          onPress={() => navigate(_appScreens.GrowthAndTrainingHistory)}
        />
      }
    >
      {loading ? (
        <ActivityIndicator
          animating
          color="#CD2F38"
          style={{ marginTop: calculateHeight(45) }}
        />
      ) : (
        (data?.length > 0) ? <FlatList
          data={data}
          showsVerticalScrollIndicator={false}
          renderItem={element => {
            const item = element.item;
            const index = element.index;
            return (
              <View key={index}>
                <View style={styles.headingContainer}>
                  <Text style={{ color: '#000' }}>{item.title}</Text>
                  <Pressable
                    onPress={() =>
                      navigation.navigate(_appScreens.GrowthAndTrainingHistory, {
                        id: item.id,
                        title: item.title,
                        media: item.media,
                      })
                    }
                    style={styles.viewAllContainer}>
                    <Text style={styles.viewAll}>View all</Text>
                    <EvilIcons name="chevron-right" style={styles.icon} />
                  </Pressable>
                </View>
                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={item.media}
                  keyExtractor={item => item._id}
                  renderItem={RenderItem}
                />
              </View>
            );
          }}
        /> : <Text style={{ textAlign: 'center', marginTop: 60 }}>No Videos Found!</Text>
      )}
      <IFrame flag play={play} disableIFrame={disableIFrame} />
    </SimpleWrapper>
  );
};

const styles = StyleSheet.create({
  historyIcon: {
    color: '#000',
    fontSize: 25,
    marginRight: calculateWidth(4),
  },
  headingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: '3%',
    paddingVertical: calculateHeight(1.5),
    backgroundColor: '#F4F4F4',
  },
  viewAllContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAll: {
    color: '#000',
    paddingRight: '3%',
  },
  icon: {
    color: '#000',
    fontSize: 17,
  },
});

export default GrowthAndTraining;
