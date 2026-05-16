import React, {useCallback, useRef, useState} from 'react';
import Header from '../../../components/Header';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
} from 'react-native';
import {API_URL,} from '../../../utils/constants';
import ErrorToast from '../../../components/ErrorToast';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import WarningCard from '../../../components/WarningCard';
import dayjs from 'dayjs';
import {calculateHeight, calculateWidth} from '../../../constants/Dimensions';
import FONTS from '../../../constants/Fonts';
import FastImage from 'react-native-fast-image';
import { useAnalytics } from '../../../hooks/useAnalytics';
import { ENDPOINTS, _get } from '../../../constants/Networking';

const WarningContainer = () => {
  const {logEvent} = useAnalytics('WarningContainer');

  const pageRef = useRef(1);
  const [data, setData] = useState([]);
  const [acknowledgementAnimation, setAcknowledgementAnimation] =
    useState(false);
  const [loading, setLoading] = useState(false);
  const isFocused = useIsFocused();
  const fetchData = async (pageNumber) => {
    const url =
      API_URL +
      ENDPOINTS.mainStack.fetchWarning +
      '?limit=10&page=' +
      pageNumber;
    try {
      const response = await _get(url);
      console.log("url===>",url)
      console.log(" warningresponse===>",response)
      if (response.code == 200) {
        const arr = [];
        response.result.list.map(
          (element) => {
            const obj = {
              id: element._id,
              subject: element.subject,
              heading: element.heading,
              message: element.warning,
              status: element.warningStatus ? 'Acknowledged' : 'Pending',
              date: dayjs(element.createdAt).format('DD MMM YYYY, h:mm A'),
            };
            arr.push(obj);
          },
        );
        pageNumber == 1 ? setData(arr) : setData([...data, ...arr]);
      }
    } catch (error) {
      console.log("warning error===>",error)
      ErrorToast(error);
    }
    setLoading(false);
  };
  const onEndReached = () => {
    if (!loading && data.length % 10 == 0) {
      pageRef.current = pageRef.current + 1;
      fetchData(pageRef.current);
    }
  };

  const triggerAnimation = () => {
    setAcknowledgementAnimation(true);
    setTimeout(() => {
      setAcknowledgementAnimation(false);
    }, 2000);
  };
  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchData(1);
    }, [isFocused]),
  );
  return (
    <Header heading="Warnings" elevation backType="home">
      {loading ? (
        <ActivityIndicator
          animating
          color="#CD2F38"
          style={{marginTop: calculateHeight(45)}}
        />
      ) : (
        <FlatList
          data={data}
          renderItem={element => {
            return (
              <WarningCard
                key={element.index}
                item={element.item}
                triggerAnimation={triggerAnimation}
              />
            );
          }}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No Data Found</Text>
          }
        />
      )}
      <Modal
        visible={acknowledgementAnimation}
        animationType="slide"
        transparent>
        <FastImage
          source={require('../../../assets/gif/WarningAcknowledgement.gif')}
          style={styles.acknowledgeAnimation}
          resizeMode={FastImage.resizeMode.cover}
        />
      </Modal>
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
  acknowledgeAnimation: {
    width: calculateWidth(40),
    height: calculateHeight(20),
    position: 'absolute',
    top: calculateHeight(15),
    left: calculateWidth(35),
  },
});

export default WarningContainer;
