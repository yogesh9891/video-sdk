import React, { useEffect, useRef, useState } from 'react';
import { ENDPOINTS, _get } from '../../constants/Networking';
import ErrorToast from '../../components/ErrorToast';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import FONTS from '../../constants/Fonts';
import { calculateHeight, calculateWidth } from '../../constants/Dimensions';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import isBetween from 'dayjs/plugin/isBetween';

dayjs.extend(duration);
dayjs.extend(isBetween);
import { useAnalytics } from '../../hooks/useAnalytics';
import { SunriseIcon } from '../../assets/icons';
import SimpleWrapper from '../../components/simple-wrapper';
import { API_URL } from '../../utils/constants';
import { useIsFocused, useNavigation } from '@react-navigation/native';

const NotificationContainer = () => {
  const { logEvent } = useAnalytics('NotificationContainer');

  const navigation = useNavigation();
  const envRef = useRef({
    page: 1,
    nextPage: null,
    timeline: new Date(),
  });
  const ENV = envRef.current;
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const isFocused = useIsFocused();
  useEffect(() => {
    if (isFocused) {
      fetchNotificationCount();
    }
  }, [isFocused]);

  const fetchNotificationCount = async () => {
    const url = API_URL + ENDPOINTS.mainStack.fetchNotificationCount;
    try {
      const response = await _get(url);
      fetchNotifications(response.result);
    } catch (error) {
      ErrorToast(error);
    }
  };

  const fetchNotifications = async (count) => {
    ENV.page == 1 && setLoading(true);
    const url = `${API_URL}${ENDPOINTS.mainStack.fetchNotifications}?page=${ENV.page}`;
    try {
      const response = await _get(url);
      if (response.code == 200) {
        if (response.result.list.length % 10 == 0)
          ENV.nextPage = ENV.nextPage ? ENV.nextPage + 1 : 2;
        const list = response.result.list.map(
          (
            element,
            index,
          ) => {
            return {
              id: element._id,
              message: element.message,
              date: element.createdAt,
              unread: !element.isRead,
            };
          },
        );
        ENV.page == 1 ? setData(list) : setData(data.concat(list));
      }
    } catch (error) {
      setData([]);
      ErrorToast(error);
    }
    setLoading(false);
  };

  const readNotification = async (item) => {
    const url = API_URL + ENDPOINTS.mainStack.readNotification + item.id;
    try {
      const response = await _get(url);
      if (response?.result?.data?.screen) {
        navigation.navigate(response?.result?.data?.screen, response?.result?.data);
      }
      if (response.status == 200) {

        const list = data.map(element => {
          return element.id == item._id ? { ...element, unread: false } : element;
        });
        setData(list);
      }
    } catch (error) {
      ErrorToast(error);
    }
  };

  const renderItem = (element) => {
    const timeDifference = Math.floor(
      dayjs.duration(dayjs().diff(dayjs(element.item.date))).asHours(),
    );
    const displayTimeline =
      dayjs(element.item.date).format('DDMMYY') !=
      dayjs(ENV.timeline).format('DDMMYY');
    if (displayTimeline) ENV.timeline = element.item.date;
    return (
      <Pressable
        key={element.index}
        onPress={() => readNotification(element.item)}>
        {/* {displayTimeline && timeDifference > 24 && (
          <View style={styles.dateContainer}>
            <Text style={styles.dateText}>
              {timeDifference <= 48
                ? 'Yesterday'
                : dayjs(element.item.date).format('DD-MM-YYYY')}
            </Text>
          </View>
        )} */}
        <NotificationCard
          title={element.item.title}
          message={element.item.message}
          date={element.item.date}
          unread={element.item.unread}
        />
      </Pressable>
    );
  };

  const onEndReached = () => {
    if (!loading && ENV.nextPage && ENV.nextPage > ENV.page) {
      ENV.page = ENV.page + 1;
      fetchNotifications(0);
    }
  };

  const EmptyState = () => (
    <View style={{
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 40,
      marginTop: 100
    }}>
      <SunriseIcon w={48} c="#666" />
      <Text style={{
        fontSize: 14,
        color: '#000',
        textAlign: 'center',
        marginTop: 16,
        lineHeight: 20
      }}>Your stars are taking a break today...{'\n'}just like your notifications!</Text>
    </View>
  );

  return (
    <SimpleWrapper title="Notifications">
      {loading ? (
        <ActivityIndicator color="#CD2F38" style={{ top: calculateHeight(45) }} />
      ) : (
        <FlatList
          data={data}
          style={{ marginVertical: calculateHeight(1.5) }}
          onEndReachedThreshold={0.5}
          onEndReached={onEndReached}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState />}
        />
      )}
    </SimpleWrapper>
  );
};

const NotificationCard = ({ title, message, date, unread }) => {

  const timeDifference = Math.floor(
    dayjs.duration(dayjs().diff(dayjs(date))).asHours(),
  );

  const TimeStamp = () => {
    var timestamp = '';
    switch (timeDifference) {
      case 0:
        timestamp = 'Now';
        break;
      case 1:
        timestamp = '1 hour ago';
        break;
    }
    if (!timestamp) {
      if (timeDifference <= 24) timestamp = `${timeDifference} hours ago`;
      else if (timeDifference > 24 && timeDifference <= 48)
        timestamp = 'Yesterday';
      else if (timeDifference > 48)
        timestamp = dayjs().subtract(timeDifference, 'hours').format('h:mm A');
    }
    return <Text style={cardStyles.createdAt}>{timestamp}</Text>;
  };

  return (
    <View key={title} style={{
      backgroundColor: '#fff',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: '#eee'
    }}>
      <View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8
      }}>
        <Text style={{
          fontSize: 16,
          fontWeight: '600',
          color: '#000'
        }}>{title}</Text>
        <TimeStamp />
      </View>
      <Text style={{
        fontSize: 14,
        color: '#666',
        lineHeight: 20
      }}>{message}</Text>
    </View>
  )
};

const styles = StyleSheet.create({
  dateContainer: {
    borderWidth: 0.5,
    borderColor: '#4A4A4A',
    alignSelf: 'center',
    paddingHorizontal: calculateWidth(5),
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: calculateHeight(1),
  },
  dateText: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    paddingVertical: Platform.OS == 'ios' ? calculateHeight(0.5) : undefined,
  },
  emptyComponent: {
    color: '#000',
    fontFamily: FONTS.FONT_BOLD,
    fontSize: 20,
    alignSelf: 'center',
    marginTop: calculateHeight(Platform.OS == 'android' ? 42 : 37),
  },
});

const cardStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: calculateWidth(3),
    marginVertical: calculateHeight(0.5),
    paddingLeft: calculateWidth(3),
    paddingRight: calculateWidth(6),
    paddingVertical: calculateHeight(1),
    borderRadius: 10,
    borderColor: 'rgba(103, 103, 103, 0.50)',
  },
  message: {
    // width: calculateWidth(60),
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
  createdAt: { color: '#4A4A4A', fontFamily: FONTS.FONT_REGULAR, fontSize: 12 },
});

export default NotificationContainer;
