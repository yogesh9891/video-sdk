import React, {useEffect, useState} from 'react';
import Header from '../../../components/Header';
import {FlagModal, ReviewCard} from './ReviewContainer';
import {ActivityIndicator, FlatList, Platform, RefreshControl, StyleSheet, Text} from 'react-native';
import {calculateHeight} from '../../../constants/Dimensions';
import {useIsFocused, useRoute} from '@react-navigation/native';
import ErrorToast from '../../../components/ErrorToast';
import {ENDPOINTS, _get} from '../../../constants/Networking';
import FONTS from '../../../constants/Fonts';
import { useAnalytics } from '../../../hooks/useAnalytics';
import { API_URL } from '../../../utils/constants';

const PinnedReviewContainer = () => {
  const {logEvent} = useAnalytics('PinnedReviewContainer');
  const isFocused = useIsFocused();
  const route = useRoute();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [modalVisible, setModalVisible] = useState({state: false, name: '', id: ''});

  const fetchReviews = async (page, resetPagination) => {
    if (page === 1) {
      setLoading(true);
    }
    
    const suffix = route.params?.type == 'flagged' ? 'FLAG' : 'PIN';
    const url =
      API_URL +
      ENDPOINTS.mainStack.fetchReviews +
      '?type=' +
      suffix +
      '&page=' +
      page;
      console.log("url-------rrrrrrrr", url);
    
    try {
      const response = await _get(url);
      const responseData = response?.data || response;

      if (responseData.code == 200) {
        const newData = responseData.result.list || [];
        const totalItems = responseData.result.total || 0;
        const itemsPerPage = 10;
        
        // Calculate if there are more pages
        const totalPages = Math.ceil(totalItems / itemsPerPage);
        const hasMorePages = page < totalPages;
        
        setHasMore(hasMorePages);
        
        if (resetPagination || page === 1) {
          setData(newData);
        } else {
          setData(prevData => [...prevData, ...newData]);
        }
      }
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };

  const handleModal = (name, id) => {
    setModalVisible({state: !modalVisible.state, name: name ? name : '', id: id ? id : ''});
  };

  const onEndReached = () => {
    if (!loading && hasMore) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchReviews(nextPage);
    }
  };

  const reload = () => {
    setCurrentPage(1);
    setHasMore(true);
    setData([]);
    fetchReviews(1, true);
  };

  useEffect(() => {
    if (isFocused) {
      setCurrentPage(1);
      setHasMore(true);
      setData([]);
      fetchReviews(1, true);
    }
  }, [isFocused]);

  return (
    <Header
      heading={route.params?.type ? 'Flagged Reviews' : 'Pinned Reviews'}
      elevation backType="drawer">
        {loading ? (
          <ActivityIndicator
            animating
            color="#CD2F38"
            style={{marginTop: calculateHeight(45)}}
          />
        ) : (
          <FlatList
            data={data}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={loading} onRefresh={reload} />
            }
            renderItem={element => (
              <ReviewCard
                key={element.index}
                item={element.item}
                handleModal={handleModal}
                reload={route.params?.type ? () => {} : reload}
              />
            )}
            onEndReachedThreshold={0.5}
            onEndReached={onEndReached}
            ListEmptyComponent={
              <Text style={styles.emptyComponent}>No Data Found</Text>
            }
            ListFooterComponent={
              loading && data.length > 0 ? (
                <ActivityIndicator
                  animating
                  color="#CD2F38"
                  style={{marginVertical: 20}}
                />
              ) : null
            }
          />
        )}
      <FlagModal name={modalVisible.name} id={modalVisible.id} modalVisible={modalVisible.state} reload={reload} handleModal={handleModal} />
    </Header>
  );
};

const styles = StyleSheet.create({
  emptyComponent: {
    color: '#000',
    fontFamily: FONTS.FONT_BOLD,
    fontSize: 20,
    alignSelf: 'center',
    marginTop: calculateHeight(Platform.OS == 'android' ? 45 : 40),
  },
});

export default PinnedReviewContainer;
