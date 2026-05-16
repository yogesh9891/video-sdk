import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import FONTS from '../../constants/Fonts';
import ErrorToast from '../../components/ErrorToast';
import { useSelector } from 'react-redux';
import FastImage from 'react-native-fast-image';
import { calculateHeight, calculateWidth } from '../../constants/Dimensions';
import dayjs from 'dayjs';
import { useAnalytics } from '../../hooks/useAnalytics';
import SimpleWrapper from '../../components/simple-wrapper';
import { _post, ENDPOINTS } from '../../constants/Networking';
import { API_URL, COLORS } from '../../utils/constants';
import { useIsFocused } from '@react-navigation/native';
import SearchIcon from '../../assets/icons/SearchIcon';

const FollowerContainer = () => {
  const { logEvent } = useAnalytics('FollowerContainer');

  const id = useSelector((state) => state.user.user?._id);
  console.log("id===>",id)
  const paginationRef = useRef({ page: 1, nextPage: false });
  const PAGINATION = paginationRef.current;
  const [data, setData] = useState({ count: 0, list: [] });
  const [loading, setLoading] = useState(false);
  const isFocused = useIsFocused();

  const fetchData = async (page, search) => {
    if (page === 1) {
      setLoading(true);
      setData({ count: 0, list: [] }); // Reset data for first page
    }
    
    const url = API_URL + ENDPOINTS.mainStack.fetchFollowerList;
    const _payload = {
      type: 'FOLLOWLIST',
      userType: 'cons',
      consultantId: id,
      page: page.toString(), // Use the actual page parameter
    };
    console.log("payload===>",_payload)
    if (search) _payload['search'] = search;
    console.log("url===>",url)
    try {
      const response = await _post(url, _payload);
      console.log("response===>",response)
      
      // Handle response data properly
      const responseData = response?.data || response;
      
      if (responseData?.code === 200) {
        const totalItems = responseData.result?.total || 0;
        const itemsPerPage = 10;
        const totalPages = Math.ceil(totalItems / itemsPerPage);
        
        // Set nextPage to true if there are more pages available
        PAGINATION.nextPage = page < totalPages;
        
        const list = responseData.result?.list?.map(
          (element) => {
            return {
              referId: element.userId?.userId || element.userId?.name || '-',
              name: element.userId?.name || '',
              date: dayjs(element.userId?.createdAt).format('DD MMM YYYY'),
              profilePicture: element.userId?.profileImage
                ? element.userId.profileImage
                : Image.resolveAssetSource(
                  require('../../assets/images/DummyProfilePicture.jpg'),
                ).uri,
            };
          },
        ) || [];
        
        setData(prevData => ({
          count: responseData.result?.count || 0,
          list: page === 1 ? list : [...prevData.list, ...list],
        }));
      }
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };
  
  const ListHeaderComponent = useCallback(({ count }) => {
    const [searchInput, setSearchInput] = useState('');
    
    useEffect(() => {
      const resetPagination = () => {
        PAGINATION.page = 1;
        PAGINATION.nextPage = false;
      };
      
      resetPagination();
      if (searchInput) {
        const timer = setTimeout(() => {
          fetchData(1, searchInput);
        }, 1000);
        return () => clearTimeout(timer); // Fixed: clearTimeout instead of clearInterval
      } else {
        fetchData(1);
      }
    }, [searchInput]); // Removed the 1000 dependency as it's not needed
    
    return (
      <View style={styles.searchContainer}>
        <SearchIcon width={24} height={24} color="#4A4A4A" />
        <TextInput
          placeholder="Search"
          placeholderTextColor={"#000000"}
          onChangeText={setSearchInput}
          style={styles.textInput}
        />
        <Text style={styles.followerCountText}>{count} Followers</Text>
      </View>
    );
  }, []);

  const RenderItem = (element) => (
    <FollowerCard
      key={element.index}
      name={`${element.item.name} (${element.item.referId || '-'})`}
      date={element.item.date}
      profilePicture={element.item.profilePicture}
    />
  );

  const onEndReached = () => {
    if (!loading && PAGINATION.nextPage) {
      const nextPage = PAGINATION.page + 1;
      PAGINATION.page = nextPage;
      fetchData(nextPage);
    }
  };
  
  useEffect(() => {
    if(isFocused){
      // Reset pagination when screen is focused
      PAGINATION.page = 1;
      PAGINATION.nextPage = false;
      fetchData(1);
    }
  }, [isFocused]);
  
  return (
    <SimpleWrapper hideElevation={false} title="My Followers" backType="home">
      {/* <Header heading="My Followers" elevation> */}
        <View style={{ marginHorizontal: calculateWidth(5) }}>
          <ListHeaderComponent count={data.count} />
          {loading && data.list.length === 0 ? (
            <ActivityIndicator
              animating
              color="#CD2F38"
              style={{ marginTop: calculateHeight(35) }}
            />
          ) : (
            <FlatList
              data={data.list}
              renderItem={RenderItem}
              showsVerticalScrollIndicator={false}
              onEndReachedThreshold={0.5}
              onEndReached={onEndReached}
              ListEmptyComponent={
                <Text style={styles.emptyComponent}>No Data Found</Text>
              }
              ListFooterComponent={
                loading && data.list.length > 0 ? (
                  <ActivityIndicator
                    animating
                    color="#CD2F38"
                    style={{ marginVertical: calculateHeight(10) }}
                  />
                ) : null
              }
            />
          )}
        </View>
      {/* </Header> */}
    </SimpleWrapper>
  );
};

const FollowerCard = memo(
  ({
    name,
    date,
    profilePicture,
  }) => (
    <View style={followerCardStyles.container}>
      <FastImage
        source={{ uri: profilePicture }}
        style={followerCardStyles.image}
        resizeMode={FastImage.resizeMode.cover}
      />
      <View>
        {[
          { element: name, style: followerCardStyles.name },
          { element: date, style: followerCardStyles.date },
        ].map((element, index) => (
          <Text key={index} style={element.style}>
            {element.element}
          </Text>
        ))}
      </View>
    </View>
  ),
);

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: calculateHeight(3),
    borderWidth: 1,
    borderColor: '#A4A4A4',
    borderRadius: 100,
  },
  searchIcon: { color: '#484848', fontSize: 25, marginLeft: calculateWidth(3) },
  textInput: {
    flex: 1,
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
    color: "#000000",
    marginLeft: calculateWidth(3),
    paddingVertical: calculateHeight(1),
  },
  followerCountText: {
    color: 'rgba(74, 74, 74, 0.5)',
    fontFamily: FONTS.FONT_REGULAR,
    marginRight: calculateWidth(5),
  },
  emptyComponent: {
    color: '#000',
    fontFamily: FONTS.FONT_BOLD,
    fontSize: 20,
    alignSelf: 'center',
    marginTop: calculateHeight(Platform.OS == 'android' ? 35 : 30),
  },
});
const followerCardStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: calculateHeight(3),
  },
  image: {
    width: calculateWidth(14),
    height: calculateWidth(14),
    marginRight: calculateWidth(3),
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.43)',
    borderRadius: 100,
  },
  name: { color: '#4A4A4A', fontFamily: FONTS.FONT_REGULAR, fontSize: 16 },
  date: { color: 'rgba(74, 74, 74, 0.5)', fontFamily: FONTS.FONT_REGULAR },
});
export default FollowerContainer;
