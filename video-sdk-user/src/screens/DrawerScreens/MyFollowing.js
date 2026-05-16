import { StyleSheet, Text, View, Image, Modal, TouchableWithoutFeedback, TouchableOpacity, FlatList, RefreshControl } from 'react-native'
import React, { useState } from 'react'
import COLORS from '../../constants/Colors'
import IMAGES from '../../constants/Images'
import FONTS from '../../constants/Fonts'
import MainButton from '../../components/ButtonComponent/MainButton'
import { useSelector } from 'react-redux'
import { getFollowList } from './myFollowingAPI'
import { showLog, showToast } from '../../utils/functions/commons'
import { useEffect } from 'react'
import { useAnalytics } from '../../hooks/useAnalytics'
import { _appScreens } from '../_names'
import CommonHeader from '../../components/commonHeader'
import { useIsFocused } from '@react-navigation/native'
import { followConsultant } from '../PopularConsultant/PopularConsultantAPI'
const limit = 10;
const MyFollowing = ({ navigation }) => {
  const { logEvent } = useAnalytics("My_Following");

  const userData = useSelector(it => it?.userData?.userData);
  const [modalcall, setmodalcall] = useState(false);
  const [followedList, setFollowedList] = useState([]);
  let [page, setPage] = useState(1);
  const [followedListTotal, setFollowedListTotal] = useState(0);
  const [selectedFollower, setSelectedFollower] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const isFocused = useIsFocused();

  const getList = () => {
    console.log("i am here")
    let formData = new FormData();
    formData.append("type", "FOLLOWLIST");
    formData.append("userType", "user");
    formData.append("userId", userData?._id);
    formData.append("limit", limit);
    formData.append("page", page);
    showLog(formData);
    console.log("formData :: ", formData);
    getFollowList(formData).then(
      it => {
        console.log("it :: ", it);
        showLog("djhvd", it?.result?.list)
        if (it?.success) {
          if (followedList?.length > 0 && page > 1) {
            setFollowedList(item => [...item, ...it?.result?.list]);
            setFollowedListTotal(it?.result?.total);
          } else {
            setFollowedList(it?.result?.list);
            setFollowedListTotal(it?.result?.total);
          }
        }
        setRefreshing(false);
      }
    ).catch(err => {
      showLog(err);
      setRefreshing(false);
    })
  }
  const loadMoreData = item => {
    showLog('nknjn')
    if (
      page <= Math.ceil(followedListTotal / limit) &&
      followedList?.length >= limit
    ) {

      page = page + 1;
      setPage(page);
      getList();
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    getList();
  };

  const unFollowConsultant = () => {
    let formData = new FormData();
    formData.append("type", "FOLLOW");
    formData.append("consultantId", selectedFollower?.consultantId?._id);
    formData.append("userId", userData?._id);
    formData.append("userType", 'user');
    followConsultant(formData).then(
      it => {
        showLog(it)
        if (it?.success) {
          showToast("Unfollow successfully");
          setmodalcall(false);
          onRefresh();
        }
      }
    ).catch(err => {
      showLog(err);
    })
  }
  useEffect(() => {
    if(isFocused){
      getList();
    }
  }, [isFocused])
  console.log('followedList -> ', followedList)
  return (
    <>
    <CommonHeader navigation={navigation} title="Following" shouldGoBack={true} />
      {followedList.length > 0 ? <FlatList
        data={followedList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.PRIMARY]}
            tintColor={COLORS.PRIMARY}
          />
        }
        renderItem={({ item, index }) => {
          return (
            <TouchableOpacity onPress={() => navigation.navigate(_appScreens.consultantDetailPage, {
              id: item?.consultantId?._id,
            })} style={{ marginHorizontal: 24, marginTop: 19, alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>

              <View style={{ flexDirection: 'row', alignItems: 'center' }} >
                <Image source={{ uri: item?.consultantId?.profileImage }} style={{ height: 36, width: 36, borderRadius: 36 }} resizeMode='cover' />

                <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: '#4A4A4A', marginLeft: 8 }}>{item?.consultantId?.accountName}</Text>
              </View>


              <MainButton
                title={'unfollow'}
                onPress={() => {
                  setSelectedFollower(item)
                  setmodalcall(true);
                }}
                containerStyle={{
                  paddingVertical: 5,
                  borderRadius: 6,
                  backgroundColor: '#D9D9D9',
                  paddingHorizontal: 10

                }}
                textStyle={{ fontSize: 12, color: '#4A4A4A' }}
              />

            </TouchableOpacity>
          )
        }}
        onEndReached={loadMoreData}
        onEndReachedThreshold={0.5}
      />
        :
        <Text numberOfLines={2} style={{ fontFamily: FONTS.FONT_BOLD, fontSize: 20, textAlign: 'center', color: COLORS.GRAY_29, marginTop: 40, width: '80%', alignSelf: 'center' }}>You haven't followed any consultant.</Text>
      }

      {/* <View style={{marginHorizontal:24,marginTop:19,alignItems:'center',flexDirection:'row',justifyContent:'space-between'}}>
        
         <View style={{flexDirection:'row',alignItems:'center'}} >
          <Image source={IMAGES.PROFILE_PHOTO} style={{height:36,width:36,borderRadius:36}} resizeMode='cover'/>
          
          <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:16,color:'#4A4A4A',marginLeft:8}}>Ruby Sharma</Text>
         </View>


         <MainButton 
            title={'unfollow'}
            onPress={()=>{setmodalcall(true)}}
            containerStyle={{
              paddingVertical: 5,
              borderRadius: 6,
              backgroundColor:'#D9D9D9',
              paddingHorizontal:10             
              
            }}
            textStyle={{fontSize: 12,color:'#4A4A4A'}}
            />

      </View> */}
      <Modal animationType="slide" transparent={true} visible={modalcall}>

        <TouchableWithoutFeedback onPress={() => { setmodalcall(false) }}>

          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              backgroundColor: '#4A4A4A30'
            }}>
            <TouchableWithoutFeedback>
              <View style={styles.modalView}>

                <View style={{ justifyContent: 'space-between', flexDirection: 'row', marginHorizontal: 25, }}>

                  <Text
                    style={{
                      color: '#4A4A4A',
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      marginTop: 22
                    }}>
                    Are you sure you want to unfollow {'\n'}
                    {selectedFollower?.consultantId?.name}?
                  </Text>
                  <TouchableOpacity style={{ marginTop: 24, marginBottom: 15 }} onPress={() => { setmodalcall(false) }}>
                    <Image source={IMAGES.CLOSE_ICON} style={{ width: 18, height: 18 }} />
                  </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 49, marginHorizontal: 25 }}>

                  <View style={{ flex: 1, marginRight: 14 }}>
                    <MainButton
                      title={'Cancel'}
                      onPress={() => { setmodalcall(false) }}
                      containerStyle={{
                        paddingVertical: 8,
                        borderRadius: 30,
                        backgroundColor: '#DFDFDF',

                      }}
                      textStyle={{ fontSize: 18, color: '#4A4A4A' }}
                    />
                  </View>

                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <MainButton
                      title={'Unfollow'}
                      onPress={() => { unFollowConsultant() }}
                      containerStyle={{
                        paddingVertical: 8,
                        borderRadius: 30,
                        backgroundColor: '#CD2F38',
                      }}
                      textStyle={{ fontSize: 18, color: '#FFFFFF' }}
                    />
                  </View>
                </View>

              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  )
}

export default MyFollowing

const styles = StyleSheet.create({

  modalView: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    // height: Platform.OS==="android"? 290:285,
    width: '90%',
    paddingBottom: 23
  },

})