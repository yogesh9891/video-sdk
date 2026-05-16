import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  FlatList,
  Linking,
} from 'react-native';
import React, { useState, useEffect, memo } from 'react';
import CustomHeader from '../../components/customHeader';
import IMAGES from '../../constants/Images';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';
import MainButton from '../../components/ButtonComponent/MainButton';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
import {getRemedyTask} from './RemedyScreenAPI';
import {showLog} from '../../utils/functions/commons';
import Hyperlink from 'react-native-hyperlink';
import { useAnalytics } from '../../hooks/useAnalytics';
import { _appScreens } from '../_names';
const limit = 10;

const Remedies = ({navigation}) => {
  const {logEvent} = useAnalytics("Remedies_Screen");
  let [page, setPage] = useState(1);
  const [suggestedList, setSuggestedList] = useState([]);
  const [totalList, setTotalList] = useState(0);
  const [loader, setLoader] = useState(false);
  useEffect(() => {
    getSuggestedRemedy();
  }, []);
  const getSuggestedRemedy = () => {
    setLoader(true);
    getRemedyTask({page, limit})
      .then(it => {
        console.log("it321=====>",it)
        if (it?.success) {
          showLog(it)
          if (suggestedList?.length > 0 && page > 1) {
            setTotalList(it?.data?.total);
            setSuggestedList(item => [...item, ...it?.data?.list]);
          } else {
            setTotalList(it?.data?.total);
            setSuggestedList(it?.data?.list);
          }
        }
      })
      .catch(err => {
        console.log("err=====>",err)
        showLog(err);
      }).finally(()=>{
        setLoader(false);
      });
  };
  const loadMoreData = item => {
    if (
      page <= Math.ceil(totalList / limit) &&
      suggestedList?.length >= limit
    ) {
      page = page + 1;
      setPage(page);
      getSuggestedRemedy();
    }
  };
  const RenderData = memo(({item, index}) => {
    showLog("ghjkghjk",JSON.stringify(item),index);
    return (
      <View key={item?._id}>
        <View style={styles.viewTopContainer}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Image
              style={{height: 38, width: 38, marginRight: 11}}
              source={IMAGES.OM_CHANTING_ICON}
            />
            <Text
              style={{
                color: COLORS.GRAY_29,
                fontSize: 16,
                fontFamily: FONTS.FONT_REGULAR,
              }}>
              {item?.title}
            </Text>
          </View>
          <TouchableOpacity onPress={()=>navigation.navigate(_appScreens.addTask,{item:item})} style={styles.addButton}>
            <Text
              style={{
                color: COLORS.WHITE,
                fontSize: 14,
                fontFamily: FONTS.FONT_REGULAR,
              }}>
              Add
            </Text>
            <Image
              style={{height: 10, width: 10, marginLeft: 5}}
              source={IMAGES.PLUS_ICON}
            />
          </TouchableOpacity>
        </View>
        <View style={styles.viewMiddleContainer}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 18,
              color: COLORS.GRAY_29,
            }}>
            {item?.areaOfConcern}
          </Text>
          {/* <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: COLORS.GRAY_29,
              marginTop: 10,
            }}>
            Health
          </Text> */}
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: '#4A4A4A80',
            }}>
            {item?.remedy}
          </Text>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: COLORS.GRAY_29,
              marginTop: 10,
            }}>
            Description
          </Text>
          <Hyperlink onPress={(url,text)=>{
        Linking.openURL(url);
      }} linkDefault={Platform.OS === 'android'?false:true} linkStyle={{color: 'blue'}}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: '#4A4A4A80',
            }}>
            {item?.description}
          </Text>
          </Hyperlink>
        </View>
        <View style={styles.viewDownContainer}>
          <View style={{flexDirection: 'row'}}>
            <Image
              source={item?.consDetails?.profileImage?{uri:item?.consDetails?.profileImage}:IMAGES.PROFILE_IMAGE}
              style={{height: 24, width: 24,borderRadius:12}}
            />
            <Text
              numberOfLines={1}
              style={{
                fontSize: 14,
                fontFamily: FONTS.FONT_REGULAR,
                color: COLORS.GRAY_29,
                marginLeft: 8,
                maxWidth:'80%'
              }}>
              {item?.type=='AREAOFCONCERN'?"Send by Admin":'Send by Consultant'}
            </Text>
          </View>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Image source={IMAGES.TIME_ICON} style={{height: 12, width: 12}} />
            <Text
              style={{
                fontSize: 14,
                fontFamily: FONTS.FONT_REGULAR,
                color: COLORS.GRAY_29,
                marginLeft: 8,
              }}>
              {dayjs(item?.createdAt).format('DD MMM,YYYY')}
            </Text>
          </View>
        </View>
      </View>
    );
  });
  return (
    <CustomHeader
      navigation={navigation}
      rightButton1={true}
      commonHeading={'Remedies'}
      rightSpace={true}
      loader={loader}
      style={{backgroundColor:COLORS.WHITE}}
      >
      {suggestedList.length > 0 ? (
        <FlatList
          data={suggestedList}
          contentContainerStyle={{flexGrow:1}}
          showsVerticalScrollIndicator={false}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.1}
          renderItem={element => <RenderData item={element?.item} index={element?.index}/>}
        />
      ) : (
        <Text
          style={{
            fontFamily: FONTS.FONT_MEDIUM,
            fontSize: 25,
            color: COLORS.GRAY_29,
            textAlign: 'center',
            marginTop: 80,
          }}>
          No remedies
        </Text>
      )}
    </CustomHeader>
  );
};

export default Remedies;

const styles = StyleSheet.create({
  viewTopContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 0.5,
    borderColor: '#4A4A4A80',
    marginTop: 19,
    marginHorizontal: 25,
    padding: 14,
    borderTopStartRadius: 16,
    borderTopEndRadius: 16,
  },
  viewMiddleContainer: {
    borderRightWidth: 0.5,
    borderLeftWidth: 0.5,
    borderBottomWidth: 0.5,
    marginHorizontal: 25,
    borderColor: '#4A4A4A80',
    padding: 14,
  },
  viewDownContainer: {
    flexDirection: 'row',
    borderRightWidth: 0.5,
    borderLeftWidth: 0.5,
    borderBottomWidth: 0.5,
    marginHorizontal: 25,
    borderColor: '#4A4A4A80',
    padding: 14,
    borderBottomStartRadius: 16,
    borderBottomEndRadius: 16,
    justifyContent: 'space-between',
  },
  addButton: {
    backgroundColor: COLORS.PRIMARY_COLOR,
    flexDirection: 'row',
    paddingVertical: 5,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
});
