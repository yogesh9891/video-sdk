import React, { Fragment, useEffect, useState } from 'react';
import Header from '../../../components/Header';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import FONTS from '../../../constants/Fonts';
import { ENDPOINTS, _get } from '../../../constants/Networking';
import ErrorToast from '../../../components/ErrorToast';
import { calculateHeight, calculateWidth } from '../../../constants/Dimensions';
import dayjs from 'dayjs';
import { useSelector } from 'react-redux';
import { useAnalytics } from '../../../hooks/useAnalytics';
import { API_URL } from '../../../utils/constants';
import { useIsFocused, useNavigation } from '@react-navigation/native';

const dataMapping = [
  { heading: 'Chat', arrayKey: 'chat' },
  { heading: 'Call', arrayKey: 'call' },
  { heading: 'Video', arrayKey: 'video' },
];

const CategoryListContainer = () => {
  const { logEvent } = useAnalytics('CategoryListContainer');

  const { user } = useSelector((state) => state.user);
  const [data, setData] = useState({ chat: [], call: [], video: [] });
  const [loading, setLoading] = useState(false);
  const isFocused = useIsFocused();

  const navigation = useNavigation();
  const fetchData = async () => {
    setLoading(true);
    const url = API_URL + ENDPOINTS.mainStack.fetchAvailability + user._id;
    try {
      const response = await _get(url);
      if (response.code == 200) {
        setData({
          chat: response.result?.chat,
          call: response.result?.call,
          video: response.result?.video,
        });
      }
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };
  useEffect(() => {
    if (isFocused) {
      fetchData();
    }
  }, [isFocused]);
  return (
    <Header heading="Availabilities"
    onBackPress={() => {
      navigation.navigate('app', { screen: 'categoryContainer' });
  }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator
            animating
            color="#CD2F38"
            style={{ top: calculateHeight(45) }}
          />
        ) : data.chat?.length == 0 &&
          data.call.length == 0 &&
          data.video.length == 0 ? (
          <Text style={styles.emptyComponent}>No Data Found</Text>
        ) : (
          <View>
            {dataMapping.map((element, index) => (
              <Fragment key={index}>
                {data[element.arrayKey].length > 0 && (
                  <Fragment>
                    <Text style={styles.heading}>{element.heading}</Text>
                    <View style={styles.textContainer}>
                      {data[element.arrayKey]?.map(
                        (childElement, childIndex) => (
                          <Fragment key={childIndex}>
                            <Text style={styles.date}>
                              {dayjs(childElement._id).format('DD-MM-YYYY')}
                            </Text>
                            {childElement.entries[0].time.map(
                              (entries, entryIndex) => (
                                <Text key={entryIndex} style={styles.text}>
                                  {entries.startTime} - {entries.endTime}
                                </Text>
                              ),
                            )}
                          </Fragment>
                        ),
                      )}
                    </View>
                  </Fragment>
                )}
              </Fragment>
            ))}
          </View>
        )}
      </ScrollView>
    </Header>
  );
};

const styles = StyleSheet.create({
  heading: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 20,
    marginLeft: calculateWidth(5),
    marginBottom: Platform.OS == 'ios' ? calculateHeight(1) : undefined,
  },
  date: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
  textContainer: {
    borderWidth: 0.5,
    borderColor: '#4A4A4A',
    borderRadius: 6,
    paddingVertical:
      Platform.OS == 'android' ? calculateHeight(0.5) : calculateHeight(1),
    paddingLeft: calculateWidth(3),
    marginHorizontal: calculateWidth(5),
    marginBottom: calculateHeight(2),
  },
  text: { color: '#4A4A4A', fontFamily: FONTS.FONT_REGULAR, fontSize: 12 },
  emptyComponent: {
    color: '#000',
    fontFamily: FONTS.FONT_BOLD,
    fontSize: 20,
    alignSelf: 'center',
    marginTop: calculateHeight(Platform.OS == 'android' ? 48 : 43),
  },
});

export default CategoryListContainer;
