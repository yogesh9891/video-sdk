import React, {useCallback, useRef, useState} from 'react';
import Header from '../../../components/Header';
import {ENDPOINTS, _get} from '../../../constants/Networking';
import ErrorToast from '../../../components/ErrorToast';
import {FlatList, Platform, StyleSheet, Text} from 'react-native';
import {calculateHeight} from '../../../constants/Dimensions';
import NoticeBoardCard from '../../../components/NoticeBoardCard';
import {useFocusEffect} from '@react-navigation/native';
import {ActivityIndicator} from 'react-native';
import FONTS from '../../../constants/Fonts';
import { useAnalytics } from '../../../hooks/useAnalytics';
import { API_URL } from '../../../utils/constants';

const NoticeBoardContainer = () => {
  const pageRef = useRef(1);
  const {logEvent} = useAnalytics('NoticeBoardContainer');

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchData(1);
    }, []),
  );
  const onEndReached = () => {
    if (!loading && data.length % 10 == 0) {
      pageRef.current = pageRef.current + 1;
      fetchData(pageRef.current);
    }
  };
  const fetchData = async (page) => {
    const url = API_URL + ENDPOINTS.mainStack.fetchNotice + page;
    try {
      const response = await _get(url);
      const noticeArray = [];
      response.result.list.map(
        (element) => {
          const obj = {
            id: element._id,
            name: element.consultantName,
            content: element.title,
            timestamp: element.createdAt,
            newFlag: element.isNew,
          };
          noticeArray.push(obj);
        },
      );
      pageRef.current == 1
        ? setData(noticeArray)
        : setData([...data, ...noticeArray]);
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };
  return (
    <Header heading="Notice Board" elevation backType="drawer">
      {loading ? (
        <ActivityIndicator color="#CD2F38" style={{top: calculateHeight(45)}} />
      ) : (
        <FlatList
          data={data}
          style={{marginVertical: calculateHeight(1.5)}}
          showsVerticalScrollIndicator={false}
          onEndReachedThreshold={0.5}
          onEndReached={onEndReached}
          renderItem={element => {
            const item = element.item;
            const index = element.index;
            return <NoticeBoardCard key={index} item={item} />;
          }}
          ListEmptyComponent={<Text style={styles.error}>No Data Found</Text>}
        />
      )}
    </Header>
  );
};

const styles = StyleSheet.create({
  error: {
    color: '#000',
    fontFamily: FONTS.FONT_BOLD,
    fontSize: 20,
    alignSelf: 'center',
    marginTop: calculateHeight(Platform.OS == 'android' ? 45 : 40),
  },
});

export default NoticeBoardContainer;
