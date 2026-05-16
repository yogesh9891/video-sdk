import React, { Fragment, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import FONTS from '../../../constants/Fonts';
import { calculateHeight, calculateWidth } from '../../../constants/Dimensions';
import { FlatList } from 'react-native';
import FastImage from 'react-native-fast-image';
import {ENDPOINTS, _get } from '../../../constants/Networking';
import ErrorToast from '../../../components/ErrorToast';
import { useSelector } from 'react-redux';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { LeftIcon, RankIcon, RightArrowIcon } from '../../../assets/icons';
import { API_URL } from '../../../utils/constants';
import { navigate } from '../../_index';
import { _appScreens } from '../../_names';

const RankingContainer = () => {


  const navigation = useNavigation();
  const state = useSelector((state) => state.user);
  const id = state.user._id;
  const name = state.user.name;
  const profilePicture = state.user.profileImage;
  const userName = state.user.accountName;
  const [data, setData] = useState({ rankerList: [], list: [] });
  const [rank, setRank] = useState({});
  const [loading, setLoading] = useState(false);
  const [skills, setSkills] = useState([]);
  const isFocused = useIsFocused();

  useEffect(() => {
    if(isFocused){
      fetchRanking();
    }
  }, [isFocused]);
  const fetchRanking = async () => {
    setLoading(true);
    const url1 = API_URL + ENDPOINTS.mainStack.fetchRanking;
    try {
      const url = API_URL + ENDPOINTS.mainStack.fetchDetails;
      try {
        const response = await _get(url);
        if (response && response.status === 200 && response.result) {
          const skillArray = [];
          if (response.result.expertise && Array.isArray(response.result.expertise)) {
            response.result.expertise.forEach((element) => {
              skillArray.push(element);
            });
            setSkills(skillArray);
          }
        }
      } catch (error) {
        ErrorToast(error);
      }

      const response = await _get(url1);
      if (response && response.code === 200 && response.result && response.result ) {
        const rankerList = [];
        const list = [];
        response.result.map(
          (
            element,
            index,
          ) => {
            if (element._id == id)
              setRank({
                name: element.name,
                profilePicture: element.image,
                amount: element.totalWeeklyAmount,
                rank: index + 1,
              });
              list.push({
                name: element.name,
                amount: element.totalWeeklyAmount,
                profilePicture: element.image,
              });
          },
        );
        setData({
          rankerList: [rankerList[1], rankerList[0], rankerList[2]],
          list: list,
        });
      }
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };
  return (
    
    <>

      {loading ? (
        <ActivityIndicator
          animating
          color="#CD2F38"
          style={{ marginTop: calculateHeight(45) }}
        />
      ) : (
        <Fragment>
        
            <FlatList
              data={data.list}
              showsVerticalScrollIndicator={false}
              style={{ backgroundColor: '#fff' }}
              ListHeaderComponent={
                <Fragment>
                  <View style={{
                    backgroundColor: '#c92f38',
                  }}>
                    {/* Header with Back Button and Title */}
                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 20,
                      marginBottom: 20,
                      paddingTop: Platform.OS == 'android' ? 30 : 50,
                    }}>
                      <TouchableOpacity
                        style={{
                          padding: 8,
                          marginRight: 16,
                        }}
                        onPress={() => navigation.goBack()}>
                        <LeftIcon w={20} h={20} c="#fff" />
                      </TouchableOpacity>
                      <Text style={{
                        flex: 1,
                        color: '#fff',
                        fontSize: 20,
                        fontWeight: '600',
                        textAlign: 'center',
                      }}>Performance</Text>
                      <View style={{ width: 36 }} /> 
                    </View>
                    {/* Profile Info */}
                    <View style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      paddingHorizontal: 20,
                      paddingBottom: 70,
                      paddingTop: 30,
                    }}>
                      <View style={{ flex: 2 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          <Image
                            source={{ uri: profilePicture }}
                            style={{
                              width: 64,
                              height: 64,
                              borderRadius: 100,
                              borderWidth: 2,
                              borderColor: '#fff'
                            }}
                            resizeMode={FastImage.resizeMode.cover}
                          />
                          <View>
                            <Text style={{
                              fontSize: 20,
                              color: '#fff',
                              fontWeight: '500',
                              marginBottom: 4,
                              textTransform: 'capitalize'
                            }}>{userName}</Text>
                            {
                              skills.length > 0 &&
                            <Text style={{
                              fontSize: 12,
                              color: '#fff',
                              opacity: 0.9,
                              marginBottom: 2
                            }}>{skills.slice(0, 2).join(', ')}</Text>
                            }
                            {
                              state.user.language && state.user.language.length > 0 &&
                            <Text style={{
                              fontSize: 12,
                              color: '#fff',
                              opacity: 0.9
                            }}>{state.user.language?.join(', ')}</Text>
                            }
                          
                          </View>
                        </View>
                        <View>
                          {/* Performance Button */}
                          <TouchableOpacity
                                onPress={() => {
                              navigate(_appScreens.performanceDashboard, { fromScreen: 'performance' });
                            }}
                            style={{
                              marginTop: 15,
                              backgroundColor: '#fff',
                              paddingVertical: 6,
                              paddingHorizontal: 16,
                              borderRadius: 100,
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              shadowColor: '#000',
                              shadowOffset: {
                                width: 0,
                                height: 2,
                              },
                              shadowOpacity: 0.1,
                              shadowRadius: 8,
                              elevation: 5
                            }}>
                            <Text style={{
                              fontSize: 12,
                              color: '#C92F38',
                              fontWeight: '500'
                            }}>Your Performance</Text>
                            <RightArrowIcon width={20} height={20} c="#C92F38" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={{ flex: 1, alignItems: 'center' }}>
                        {/* <RankIcon width={52} height={52} /> */}
                        <Image
                          source={{ uri: 'https://firebasestorage.googleapis.com/v0/b/occult-science-vedicmeet.appspot.com/o/apps%2Fassests%2Fperformance_1.png?alt=media' }}
                          style={{ width: 80, height: 80, borderRadius: 100 }}
                        />
                        <Text style={{
                          fontSize: 18,
                          color: '#fff',
                          fontWeight: '600',
                          marginTop: 4
                        }}>RANK {rank.rank}</Text>
                      </View>
                    </View>
                  </View>
                  <Text style={{
                    fontSize: 14,
                    color: '#000',
                    fontWeight: '600',
                    marginBottom: 12,
                    textAlign: 'center',
                    paddingTop: 12,
                    borderTopLeftRadius: 20,
                    borderTopRightRadius: 20,
                    marginTop: -20,
                    backgroundColor: '#fff'
                  }}>Rankings</Text>
                  <View style={{
                    height: 1,
                    backgroundColor: '#eee',
                    marginBottom: 20
                  }} />


                </Fragment>
              }
              renderItem={({ item, index }) => (
                <RankingTile
                  key={index}
                  profilePicture={item.profilePicture}
                  element={item.name}
                  value={`₹${item.amount?.toFixed(2)}`}
                  textStyle={{ marginVertical: calculateHeight(0.8) }}
                  index={index}
                />
              )}
            />
        </Fragment>
      )}
      {/* {rank.name && (
        <View style={styles.personalRankingContainer}>
          <FastImage
            source={RankingBackgroundImage}
            style={styles.personalRankingBackground}
            resizeMode={FastImage.resizeMode.cover}
          />
          <View style={styles.personalRankingInnerContainer}>
            <Text style={styles.personalRankingText}>
              {rank.rank}.{'\t'}
            </Text>
            <Text style={[styles.personalRankingText, { flex: 1 }]}>
              {rank.name}
            </Text>
            <Text style={styles.personalRankingText}>
              ₹{rank.amount.toFixed(2)}
            </Text>
          </View>

        </View>
      )} */}
      </>
  );
};

const RankingTile = ({
  element,
  value,
  textStyle,
  profilePicture,
  index
}) => {
  const rankNumber = index + 1; // Start from rank 2
  return <View
    key={profilePicture}
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
      paddingHorizontal: 20
    }}
  >
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Image
        source={{ uri: profilePicture }}
        style={{
          width: 48,
          height: 48,
          borderRadius: 24
        }}
      />
      <Text style={{
        fontSize: 16,
        color: '#000',
        fontWeight: '400'
      }}>{element}</Text>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <RankIcon width={28} height={28} w={28} c="#000" />
      <Text style={{
        fontSize: 16,
        color: '#000',
        fontWeight: '500'
      }}>RANK {rankNumber}</Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
     backgroundColor: '#c92f38',
    paddingTop: 37,
  },
  emptyComponent: {
    color: '#000',
    fontFamily: FONTS.FONT_BOLD,
    fontSize: 20,
    alignSelf: 'center',
    marginTop: calculateHeight(Platform.OS == 'android' ? 47 : 42),
  },
  heading: {
    fontFamily: FONTS.FONT_MEDIUM,
    fontSize: 20,
    marginVertical: calculateHeight(1),
  },
  personalRankingContainer: {
    width: calculateWidth(90),
    height: calculateHeight(7),
    alignSelf: 'center',
    marginBottom:
      Platform.OS == 'android' ? calculateHeight(1.5) : calculateHeight(-1.5),
  },
  personalRankingBackground: { width: '100%', height: '100%', borderRadius: 10 },
  personalRankingInnerContainer: {
    position: 'absolute',
    width: calculateWidth(80),
    height: calculateHeight(7),
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  personalRankingText: {
    fontSize: 18,
    color: '#fff',
    fontFamily: FONTS.FONT_REGULAR,
  },
});

const rankingTileStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: calculateWidth(10),
  },
  text: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
});

export default RankingContainer;
