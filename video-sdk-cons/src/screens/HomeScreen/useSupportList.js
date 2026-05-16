import { View, Text, TouchableOpacity, StyleSheet, FlatList, Image, StatusBar } from 'react-native'
import React, { useEffect, useState } from 'react'
import controller from '../../utils/controller/_index';
import { _appScreens } from '../_names';
import { goBack, navigate } from '../_index';
import { useSelector } from 'react-redux';
import FONTS from '../../constants/Fonts';
import { BackwardIcon2, SunriseIcon } from '../../utils/icons';
import { useIsFocused, useNavigation } from '@react-navigation/native';



export default function UserSupportList() {
  const navigation = useNavigation();
  const [load, setLoad] = useState(false);
  const [sessions, setSessions] = useState([]);
  const state = useSelector((state) => state.user);
  const { _id, name, profilePicture, userName } = state.user;
  const isFocused = useIsFocused();

  const fetchData = async () => {
    setLoad(true);
    const { success, result, message } = await controller.support.support_queries('consultantId=' + _id);
    if (result?.queries) {
      setSessions(result?.queries);
    }
    setLoad(false);
  };


  useEffect(() => {
    if (_id && isFocused) {
      fetchData();
    }
  }, [_id, isFocused]);

  const onRefresh = React.useCallback(() => {
    setLoad(true);
    fetchData().then(() => setLoad(false));
  }, []);

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.itemContainer} onPress={() => {
      navigate('app', {
        screen: _appScreens.LeaveAMessageChatScreen, params: {
          userId: item?.user?._id,
          fromScreen: 'useSupportList'
        }
      })
    }}>
      <Image source={item?.user?.profileImage ? { uri: item?.user?.profileImage } : require('../../assets/images/DummyProfilePicture.jpg')} style={styles.avatar} />
      <View style={styles.details}>
        <Text style={[styles.name, { color: '#000' }]}>{item?.user.name} ({item?.user.userId})</Text>
        {!!item.message && <Text style={styles.message}>{item?.message || 'No new message'}</Text>}
      </View>
      <View style={styles.right}>
        <Text style={styles.date}>{new Date(item?.createdAt).toDateString()}</Text>
      </View>
    </TouchableOpacity>
  );

  return <View
    style={{ flex: 1, backgroundColor: '#fff' }}
  >
    <View style={{ position: 'relative', backgroundColor: '#c92f38', height: 90, width: '100%' }}>
    </View>
    <View style={{
      position: 'absolute',
      top: Platform.OS === 'ios' ? (StatusBar.currentHeight || 0) + 50 : (10),
      left: 12,
      zIndex: 2,
      width: '90%'
    }}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <TouchableOpacity onPress={() => {
          // Check if we can go back in the navigation stack
          // If we can go back, use goBack() to return to the previous screen (home)
          // If we can't go back, navigate to home
          if (navigation.canGoBack()) {
            goBack();
          } else {
            // If no previous screen, go to home
            navigate('app', { screen: 'home' });
          }
        }}>
          <BackwardIcon2 w={30} />
        </TouchableOpacity>
        <Text style={{ color: '#fff', fontSize: 20, fontFamily: FONTS.FONT_REGULAR, fontWeight: '400' }}>Customer Queries</Text>
        <View></View>
      </View>
    </View>
    <FlatList
      onRefresh={onRefresh}
      refreshing={load}
      data={sessions}
      renderItem={renderItem}
      keyExtractor={item => item.id}
      contentContainerStyle={{ padding: 16 }}
      style={{ flex: 1, backgroundColor: '#fff' }}
      ListEmptyComponent={<EmptyState />}
    />
  </View>
}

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
    }}>No support queries found</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50, // adjust if using a custom header
    paddingHorizontal: 16,
  },
  header: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  itemContainer: {
    flexDirection: 'row',
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: '#eee',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  dateTime: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    color: '#000',
    fontWeight: '500',
  },
  value: {
    fontSize: 14,
    color: '#000',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  button: {
    flex: 1,
    backgroundColor: '#DC2626',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  noteText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 16,
    marginHorizontal: 16,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ddd',
  },
  details: {
    flex: 1,
    marginHorizontal: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: '500',
  },
  message: {
    fontSize: 14,
    color: 'gray',
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
  date: {
    fontSize: 12,
    color: 'gray',
    marginBottom: 4,
  },
  badge: {
    backgroundColor: '#ccc',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeActive: {
    backgroundColor: 'red',
  },
  badgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
});