import { View, Text, FlatList, TouchableWithoutFeedback } from 'react-native';
import React, { useEffect, useState } from 'react';
import CustomHeader from '../../components/customHeader';
import FONTS from '../../constants/Fonts';
import { getNotificationList, readNotification, markAllNotificationsAsRead } from './notificationAPI';
import { showLog } from '../../utils/functions/commons.js';
import { useIsFocused } from '@react-navigation/native';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import COLORS from '../../constants/Colors';
import { useAnalytics } from '../../hooks/useAnalytics';
import { _appScreens } from '../_names.js';
import CommonHeader from '../../components/commonHeader.js';
const limit = 10;
const NotificationScreen = ({ navigation, route }) => {
  const { logEvent } = useAnalytics("Notification_screen");

  const count = route?.params?.count;
  const isFocused = useIsFocused();
  const [hasVisitedThisSession, setHasVisitedThisSession] = useState(false);
  const [initiallyUnreadNotifications, setInitiallyUnreadNotifications] = useState(new Set());
  
  useEffect(() => {
    if (isFocused && !hasVisitedThisSession) {
      // First time visiting this session - mark all notifications as read
      markAllNotificationsAsRead()
        .then(response => {
          if (response?.success) {
            showLog('All notifications marked as read');
            setHasVisitedThisSession(true);
          }
        })
        .catch(err => {
          showLog('Error marking notifications as read:', err);
        });
      getList();
    } else if (isFocused) {
      // Subsequent visits - just get the list
      getList();
    }
  }, [isFocused, hasVisitedThisSession]);
  
  let [page, setPage] = useState(1);
  const [notificationList, setNotificationList] = useState([]);
  const [totalList, setTotalList] = useState(0);
  const [tappedNotifications, setTappedNotifications] = useState(new Set());
  
  const getList = () => {
    getNotificationList({ page, limit })
      .then(item => {
        showLog(item);
        if (item?.success) {
          if (notificationList?.length > 0 && page > 1) {
            setTotalList(item?.result?.total);
            const newNotifications = item?.result?.list;
            setNotificationList(it => [...it, ...newNotifications]);
          } else {
            setTotalList(item?.result?.total);
            const updatedList = item?.result?.list;
            setNotificationList(updatedList);
            
            // On first visit, track which notifications were initially unread
            if (!hasVisitedThisSession && updatedList.length > 0) {
              const unreadNotificationIds = updatedList
                .filter(notification => !notification.isRead)
                .map(notification => notification._id);
              setInitiallyUnreadNotifications(new Set(unreadNotificationIds));
            }
          }
        }
      })
      .catch(err => {
        showLog(err);
      });
  };
  
  const loadMoreData = item => {
    if (
      page <= Math.ceil(totalList / limit) &&
      notificationList?.length >= limit
    ) {
      page = page + 1;
      setPage(page);
      getList();
    }
  };

  const handleNotificationTap = (notificationId) => {
    showLog(`Tapping notification: ${notificationId}`);
    setTappedNotifications(prev => {
      const newSet = new Set([...prev, notificationId]);
      showLog(`Updated tapped notifications:`, Array.from(newSet));
      return newSet;
    });
  };

  const RenderNotificationBox = React.memo(({ item, index, tappedNotifications, onNotificationTap, hasVisitedThisSession, initiallyUnreadNotifications }) => {
    const readNotifee = () => {
      onNotificationTap(item?._id);
      
      readNotification({ notificationId: item?._id })
        .then((it) => {
          if (it?.result?.data?.screen) {
            navigation.navigate('app', {
              screen: it?.result?.data?.screen,
              params: {
                ...it?.result?.data,
                isFromNotification: true
              }
            })
          }
        })
        .catch(err => {
          showLog(err);
        });
    };
    
    const isTapped = tappedNotifications.has(item?._id);
    const wasInitiallyUnread = initiallyUnreadNotifications.has(item?._id);
    
    // Determine background color:
    // - First visit: initially unread notifications = gray, others = white
    // - Second visit: all notifications = white
    let backgroundColor = '#ffffff'; // default white
    
    if (!hasVisitedThisSession && wasInitiallyUnread) {
      // First visit and this notification was initially unread
      backgroundColor = '#EDEDEE';
    }
    // Second visit - all notifications are white (default)
    
    return (
      <>
        <TouchableWithoutFeedback onPress={readNotifee}>
          <View
            style={{
              paddingHorizontal: 24,
              paddingVertical: 14,
              backgroundColor: backgroundColor,
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 16,
                color: '#4A4A4A',
                width: '90%',
              }}>
              {item?.title}
            </Text>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 14,
                color: '#4A4A4A',
                width: '90%',
              }}>
              {item?.message}
            </Text>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 12,
                color: '#4A4A4A',
                marginTop: 12,
              }}>
              {dayjs(item?.createdAt).calendar()}
            </Text>
          </View>
        </TouchableWithoutFeedback>
        <View
          style={{ borderBottomWidth: 0.8, borderBottomColor: '#4A4A4A80' }}
        />
      </>
    );
  });
  
  return (
    <>

    <CommonHeader
    title="Notifications"
    navigation={navigation}
     />
      {
        notificationList.length > 0 ?

          <FlatList
            data={notificationList}
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
            keyExtractor={({ item, index }) => item?._id}
            renderItem={({ item, index }) => {
              return <RenderNotificationBox 
                item={item} 
                index={index} 
                tappedNotifications={tappedNotifications}
                onNotificationTap={handleNotificationTap}
                hasVisitedThisSession={hasVisitedThisSession}
                initiallyUnreadNotifications={initiallyUnreadNotifications}
              />;
            }}
            onEndReached={loadMoreData}
            onEndReachedThreshold={0.1}
          /> :
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 20, color: COLORS.GRAY_29, textAlign: 'center' }}>No notifications</Text>
          </View>}
    </>
  );
};

export default NotificationScreen;
