import {
  StyleSheet,
  Text,
  View,
  Image,
  TextInput,
  Platform,
  ImageBackground,
  TouchableOpacity,
} from 'react-native';
import React, { memo, useEffect, useState, useMemo, useRef } from 'react';
import COLORS from '../../constants/Colors';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
import { useSelector } from 'react-redux';
import { appliedCoupon, getRankingUserReviewNumber } from './PopularConsultantAPI';
import { StarRatingDisplay } from 'react-native-star-rating-widget';
import { FinalPriceText, getFinalPrice, showLog, setValueInAsyncStorage, getValueFromAsyncStorage } from '../../utils/functions/commons';
import { navigate } from '../_index';
import { _appScreens } from '../_names';
import { ConsultantViewJSX } from '../../components/uniques/consultant-view';

const ConsultantCard = ({
  index,
  consultMeRef,
  navigation,
  item,
  setData,
  selectScreen,
  selectScreen2,
  goBack,
  coupon,
  setCoupon,
  priceData,
  setPriceData,
  mediaData,
  userMembership,
  alreadyTakenConsultancies,
  canceledORMissedConsultancies,
  fromHomeScreen,
  topLevelPressHandler,
}) => {
  const isAlreadyTaken = alreadyTakenConsultancies?.find(e => e?.consultant_id === item?._id);
  const isCanceledORMissed = canceledORMissedConsultancies?.find(e => e?.consultant_id === item?._id);
  const userSeedInfo = useSelector(item => item?.user);
  const [viewConsultantFormRequest, setViewConsultantFormRequest] = useState(null);
  const [rankingData, setRankingData] = useState(null);
  const baseReviewNumberRef = useRef(null); // Store fixed base number (never changes)

  // Fetch ranking data on mount
  useEffect(() => {
    let isMounted = true;
    
    // Check if ranking data is already cached globally
    if (!global.rankingReviewData) {
      getRankingUserReviewNumber()
        .then(response => {
          if (isMounted && response?.success && response?.result) {
            global.rankingReviewData = response.result;
            setRankingData(response.result);
          }
        })
        .catch(err => {
          showLog('Error fetching ranking data:', err);
        });
    } else {
      setRankingData(global.rankingReviewData);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  // Calculate fixed base number ONCE (wait for ranking data to ensure correct rank)
  useEffect(() => {
    if (baseReviewNumberRef.current !== null || !item?._id) {
      return; // Base number already set or no item ID
    }

    // Wait for ranking data to be available before calculating base number
    // This ensures we use the correct rank from API, not fallback to index
    if (!rankingData || !Array.isArray(rankingData) || rankingData.length === 0) {
      // If ranking data is not loaded yet, wait (don't use index fallback)
      return;
    }

    // Find consultant's initial rank in the ranking data
    let initialRank = 31; // Default rank
    const consultantIndex = rankingData.findIndex(cons => cons._id === item._id);
    if (consultantIndex >= 0) {
      initialRank = consultantIndex + 1; // Rank is 1-based (index 0 = rank 1)
    } else {
      // If consultant not found in ranking, use default rank 31+ (100-200 range)
      initialRank = 31;
    }

    // Use consultant ID as seed for consistent random generation (ensures base number is fixed)
    // Create better random distribution using hash-like function with position
    const seed = item._id.split('').reduce((acc, char, idx) => acc + (char.charCodeAt(0) * (idx + 1)), 0);
    
    // Generate random number ensuring it doesn't end with 99
    // Strategy: Generate random number and if it ends with 99, regenerate with different seed
    let baseNumber;
    let attempt = 0;
    const maxAttempts = 1000;

    // Keep trying until we get a number that doesn't end with 99
    while (attempt < maxAttempts) {
      // Generate different random values for each attempt using multiple hash functions
      const hash1 = ((seed * (9301 + attempt * 17) + (49297 + attempt * 23)) % 233280);
      const hash2 = ((seed * (7919 + attempt * 31) + (12345 + attempt * 41)) % 233280);
      const hash3 = ((seed * (1103 + attempt * 7) + (4567 + attempt * 13)) % 233280);
      const hash4 = ((seed * (3571 + attempt * 19) + (6789 + attempt * 29)) % 233280);
      const combinedHash = (hash1 + hash2 + hash3 + hash4) % 233280;
      // Use range 0.02 to 0.98 to avoid edge cases that might result in 99
      const random = Math.max(0.02, Math.min(combinedHash / 233280, 0.98));

      if (initialRank >= 1 && initialRank <= 10) {
        // Rank 1-10: range 600-700 (avoid 699)
        // Generate in range 600-698 to avoid hitting 699
        baseNumber = Math.floor(random * (698 - 600 + 1)) + 600;
      } else if (initialRank >= 11 && initialRank <= 20) {
        // Rank 11-20: range 400-500 (avoid 499)
        // Generate in range 400-498 to avoid hitting 499
        baseNumber = Math.floor(random * (498 - 400 + 1)) + 400;
      } else if (initialRank >= 21 && initialRank <= 30) {
        // Rank 21-30: range 300-400 (avoid 399)
        // Generate in range 300-398 to avoid hitting 399
        baseNumber = Math.floor(random * (398 - 300 + 1)) + 300;
      } else {
        // Rank 31 aur uske baad sabhi: range 100-200 (avoid 199)
        // Generate in range 100-198 to avoid hitting 199
        baseNumber = Math.floor(random * (198 - 100 + 1)) + 100;
      }

      // Double check if number ends with 99 (shouldn't happen with above ranges, but safety check)
      if (baseNumber % 100 !== 99) {
        // Valid number found, break the loop
        break;
      }
      
      attempt++;
    }
    
    // Final safety: if still ends with 99 after all attempts, force change
    if (baseNumber % 100 === 99) {
      // Force to a number ending in 80-98 range (never 99)
      const hundreds = Math.floor(baseNumber / 100) * 100;
      const safeEnding = 80 + (seed % 18); // 80-97 (never 99)
      baseNumber = hundreds + safeEnding;
      
      // Final range check
      if (initialRank >= 1 && initialRank <= 10) {
        if (baseNumber < 600) baseNumber = 601;
        if (baseNumber > 700) baseNumber = 698;
      } else if (initialRank >= 11 && initialRank <= 20) {
        if (baseNumber < 400) baseNumber = 401;
        if (baseNumber > 500) baseNumber = 498;
      } else if (initialRank >= 21 && initialRank <= 30) {
        if (baseNumber < 300) baseNumber = 301;
        if (baseNumber > 400) baseNumber = 398;
      } else {
        if (baseNumber < 100) baseNumber = 101;
        if (baseNumber > 200) baseNumber = 198;
      }
    }

    // Set base number once, it will never change
    baseReviewNumberRef.current = baseNumber;
    
    // Trigger review count calculation by updating state
    if (baseNumber > 0) {
      setReviewCount(baseNumber);
    }
  }, [rankingData, item?._id, index]);

  // Get current rank for daily increment calculation (changes with rank)
  const dailyIncrement = useMemo(() => {
    if (!item?._id) return 0;

    // Find consultant's current rank in the ranking data
    let currentRank = 31; // Default rank
    if (rankingData && Array.isArray(rankingData)) {
      const consultantIndex = rankingData.findIndex(cons => cons._id === item._id);
      currentRank = consultantIndex >= 0 ? consultantIndex + 1 : (typeof index === 'number' ? index + 1 : 31);
    } else {
      currentRank = typeof index === 'number' ? index + 1 : 31;
    }

    // Daily increment based on CURRENT rank (changes when rank changes)
    if (currentRank >= 1 && currentRank <= 10) {
      return 9;
    } else if (currentRank >= 11 && currentRank <= 20) {
      return 7;
    } else if (currentRank >= 21 && currentRank <= 30) {
      return 4;
    } else {
      return 2; // Rank 31+
    }
  }, [rankingData, item?._id, index]);

  // Get initial base number (fixed, calculated once)
  const initialBaseNumber = baseReviewNumberRef.current || 0;
  const [reviewCount, setReviewCount] = useState(initialBaseNumber || 0);

  // Helper function to get increment based on rank
  const getIncrementForRank = (rank) => {
    if (rank >= 1 && rank <= 10) return 9;
    if (rank >= 11 && rank <= 20) return 7;
    if (rank >= 21 && rank <= 30) return 4;
    return 2; // Rank 31+
  };

  // Helper function to get maximum review count based on rank
  const getMaxReviewCountForRank = (rank) => {
    if (rank >= 1 && rank <= 10) return 699; // Max 699 (less than 700)
    if (rank >= 11 && rank <= 20) return 499; // Max 499 (less than 500)
    if (rank >= 21 && rank <= 30) return 399; // Max 399 (less than 400)
    return 199; // Rank 31+: Max 199 (less than 200)
  };

  // Calculate final review count: previous day's final + current day's increment
  // Each day's final number becomes next day's base
  useEffect(() => {
    if (!item?._id) {
      setReviewCount(0);
      return;
    }

    // If base number not calculated yet, wait
    if (initialBaseNumber === 0) {
      return;
    }

    const calculateReviewCount = async () => {
      // Calculate days since reference date
      // Use today as reference (day 0) so base number shows today, increments start from tomorrow
      const referenceDate = new Date();
      referenceDate.setHours(0, 0, 0, 0);
      const currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0);
      const daysSinceStart = Math.floor((currentDate - referenceDate) / (1000 * 60 * 60 * 24));
      
      // Ensure daysSinceStart is not negative
      // Today = day 0, so no increments added today
      const days = Math.max(0, daysSinceStart);

      // Get current rank
      let currentRank = 31;
      if (rankingData && Array.isArray(rankingData)) {
        const consultantIndex = rankingData.findIndex(cons => cons._id === item._id);
        currentRank = consultantIndex >= 0 ? consultantIndex + 1 : (typeof index === 'number' ? index + 1 : 31);
      } else {
        currentRank = typeof index === 'number' ? index + 1 : 31;
      }

      // Start with initial base
      let finalCount = initialBaseNumber;
      
      // Store today's rank if not already stored (non-blocking)
      const todayKey = `rank_${item._id}_${currentDate.toISOString().split('T')[0]}`;
      getValueFromAsyncStorage(todayKey).then(todayStoredRank => {
        if (!todayStoredRank) {
          setValueInAsyncStorage(todayKey, currentRank.toString()).catch(err => {
            showLog('Error storing today rank:', err);
          });
        }
      }).catch(() => {});

      // Optimize: For past days, use current rank if not stored (faster calculation)
      // Only check AsyncStorage for recent days to speed up
      const maxDaysToCheck = Math.min(days, 30); // Only check last 30 days from storage
      
      // Get all stored ranks in batch (if possible) or use current rank as fallback
      for (let day = 0; day < days; day++) {
        let dayRank = currentRank; // Default to current rank
        
        // Only check storage for recent days to speed up
        if (day >= days - maxDaysToCheck) {
          const dayDate = new Date(referenceDate);
          dayDate.setDate(dayDate.getDate() + day);
          const dayKey = `rank_${item._id}_${dayDate.toISOString().split('T')[0]}`;
          
          try {
            const storedRank = await getValueFromAsyncStorage(dayKey);
            if (storedRank) {
              dayRank = parseInt(storedRank, 10);
            }
          } catch (error) {
            // Use current rank as fallback
          }
        }

        // Get increment for this day's rank
        const dayIncrement = getIncrementForRank(dayRank);
        
        // Add increment: previous day's final + current day's increment
        finalCount += dayIncrement;
      }

      // Cap the review count based on current rank tier
      const maxCount = getMaxReviewCountForRank(currentRank);
      let cappedCount = Math.min(Math.floor(finalCount), maxCount);
      
      // Ensure final count doesn't end with 99
      if (cappedCount % 100 === 99) {
        // Adjust by subtracting 1-10 to avoid 99
        const adjustment = ((seed % 10) + 1); // 1-10
        cappedCount = cappedCount - adjustment;
        
        // Ensure we stay in valid range
        if (cappedCount < 100) {
          cappedCount = 101;
        } else if (cappedCount > maxCount) {
          cappedCount = maxCount - 1;
          // If maxCount itself ends with 99, go lower
          if (cappedCount % 100 === 99) {
            cappedCount = cappedCount - 1;
          }
        }
        
        // Final check - if still 99, force to a safe number
        if (cappedCount % 100 === 99) {
          const hundreds = Math.floor(cappedCount / 100) * 100;
          const safeEnding = 80 + ((seed + item._id.length) % 18); // 80-97
          cappedCount = hundreds + safeEnding;
          
          // Range check
          if (cappedCount < 100) cappedCount = 101;
          if (cappedCount > maxCount) cappedCount = maxCount - 1;
        }
      }
      
      setReviewCount(cappedCount);
    };

    // Show initial base number immediately while calculating
    if (initialBaseNumber > 0) {
      setReviewCount(initialBaseNumber);
    }
    
    calculateReviewCount();
  }, [initialBaseNumber, rankingData, item?._id, index]);

  const { isOffer, price, newPrice, text: OfferText } = getFinalPrice({
    userSeedInfo: userSeedInfo,
    actualPrice: item?.price?.default || item?.price,
    offer: item?.offer
  })

  // Generate fixed star rating (4, 4.5, or 5) based on consultant ID
  const fixedStarRating = useMemo(() => {
    if (!item?._id) return 4.5;
    
    // Specific consultant ratings
    if (item._id === '6708c5764e5133c9fc0c10fb') {
      return 5; // Asha consultant - 5 stars
    }
    if (item._id === '6706602468bc0ee2b8c25571') {
      return 4; // Pradeep - 4 stars
    }
    
    // Use consultant ID to generate a consistent hash for other consultants
    const hash = item._id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    // Map to one of three values: 4, 4.5, or 5
    const ratingOptions = [4, 4.5, 5];
    const selectedRating = ratingOptions[hash % 3];
    return selectedRating;
  }, [item?._id]);

  return (
    <>
      <TouchableOpacity
        onPress={() => {
          // handlePress();
          // handleid(item)
          if (topLevelPressHandler) {
            topLevelPressHandler(item);
            return;
          }
          navigate('app', { screen: _appScreens.consultantDetailPage, params: { id: item?._id } })
        }}
        key={index}
        style={[
          { flexDirection: 'row', marginTop: 12, borderRadius: 16 },
          styles.container1,
        ]}>
        <ImageBackground
          source={{ 
            uri: fromHomeScreen 
              ? `https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/${item?.profileImage}` 
              : item?.profileImage?.startsWith('http') 
                ? item?.profileImage 
                : `https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/${item?.profileImage}`
          }}
          defaultSource={IMAGES.PROFILE_IMAGE}
          resizeMode="cover"
          style={{
            width: responsiveWidth(30),
            justifyContent: item?.topConsultantStatus
              ? 'space-between'
              : 'flex-end',
            borderTopLeftRadius: 16,
            borderBottomLeftRadius: 16,
            overflow: 'hidden'
          }}>
          {(item?.topConsultantStatus && item?.name >= 'R') && (
            <View
              style={[
                {
                  backgroundColor: '#FF9A04',
                  marginTop: '10%',
                  marginLeft: '-60%',
                  paddingVertical: Platform.OS == 'android' ? 0 : 1,
                },
                { transform: [{ rotate: `${-38}deg` }] },
              ]}>
              <Text
                style={{
                  textAlign: 'center',
                  color: COLORS.BLACK,
                  fontSize: 11,
                  fontFamily: FONTS.FONT_REGULAR,
                  marginBottom: 2,
                  fontWeight: 500,
                }}>
                {item?.topConsultantStatus === 'top'
                  ? 'Top Rated'
                  : item?.topConsultantStatus === 'second'
                    ? 'Top Choice'
                    : item?.topConsultantStatus === 'third'
                      ? 'Must Try'
                      : item?.topConsultantStatus === 'new'
                        ? item?.name >= 'R'
                          ? 'New' : '' : ''}
              </Text>
            </View>
          )}

        </ImageBackground>
        <View
          style={{
            flex: 1,
            paddingHorizontal: 13,
            paddingVertical: 6,
            borderLeftWidth: 1,
            borderColor: COLORS.WHITE,
          }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text
                  style={{
                    color: COLORS.GRAY_29,
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 18,
                    fontWeight: '400'
                  }}>
                  {item?.accountName || item?.name || ''}
                </Text>
                {(item?.sessionsStatus?.isVoiceLive || item?.sessionsStatus?.isChatLive) && (
                  <View
                    style={{
                      height: 10,
                      width: 10,
                      borderRadius: 8,
                      backgroundColor: '#27C93F',
                      // marginTop: responsiveHeight(1),
                      marginLeft: 2,
                      borderWidth: 0.6,
                      borderColor: '#FFF',
                    }}
                  />
                )}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <FinalPriceText
                  isOffer={isOffer}
                  price={price}
                  newPrice={newPrice}
                />
              </View>

            </View>
            <Image
              source={
                item?.topConsultantStatus == 'top'
                  ? IMAGES.TAGS_IMAGE
                  : item?.topConsultantStatus === 'second'
                    ? IMAGES.TAGS_SILVER_IMAGE
                    : item?.topConsultantStatus === 'third'
                      ? IMAGES.TAGS_BRONZE_IMAGE
                      : ''
              }
              style={{ height: 20, width: 31 }}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            {item?.rating > 0 ? (
              <>
                <StarRatingDisplay
                  color="#FFA41C"
                  emptyColor={'#B8B3B3'}
                  starStyle={{
                    height: 12,
                    width: 0,
                  }}
                  style={{
                    marginVertical: 7,
                    alignItems: 'center',
                    gap: 8,
                    marginLeft: -4
                  }}
                  rating={fixedStarRating}
                  starSize={18}
                />
                {reviewCount > 0 && <Text style={{ fontSize: 12, fontFamily: FONTS.FONT_REGULAR, color: 'black', marginTop: 4 }}>({reviewCount})</Text>}
              </>
            ) : (
              <>
                  <StarRatingDisplay
                  color="#FFA41C"
                  emptyColor={'#B8B3B3'}
                  starStyle={{
                    height: 12,
                    width: 0,
                  }}
                  style={{
                    marginVertical: 7,
                    alignItems: 'center',
                    gap: 8,
                    marginLeft: -4
                  }}
                  rating={fixedStarRating}
                  starSize={18}
                />
                {reviewCount > 0 && <Text style={{ fontSize: 12, fontFamily: FONTS.FONT_REGULAR, color: 'black', marginTop: 4 }}>
                  ({reviewCount})
                </Text>}
              </>
            )}
          </View>
          <View style={{ flexDirection: 'row' }}>
            {Array.isArray(item?.expertise) && item.expertise.slice(0, 2).map((it, index) => {
              return (
                <View key={index}>
                  <Text
                    style={{
                      color: '#4A4A4ACC',
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 14,
                      marginTop: 4,
                    }}>
                    {`${it}${index === 0 && item?.expertise?.length > 1 ? ',' : ''} `}
                  </Text>
                </View>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row' }}>
            {Array.isArray(item?.language) && item.language.slice(0, 2).map((it, index) => {
              return (
                <View key={index}>
                  <Text
                    style={{
                      color: '#4A4A4ACC',
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 14,
                      marginTop: 4,
                    }}>
                    {`${it}${index === 0 && item?.language?.length > 1 ? ',' : ''} `}
                  </Text>
                </View>
              );
            })}
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
            <Text
              style={{
                color: '#4A4A4ACC',
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 14,
              }}>
              Exp : {item?.experienceYear} years{' '}
            </Text>

            {/* <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Image
              source={IMAGES.VEDIC_COIN}
              style={{height: 15, width: 15}}
              resizeMode="contain"
            />


            <Text
              style={{
                color: COLORS.GRAY_29,
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 16,
                marginLeft: 4,
              }}>
              {item?.price}/min
            </Text>
            </View> */}



            {!(selectScreen || selectScreen2) && (
              <TouchableOpacity
                onPress={() => {
                  if (topLevelPressHandler) {
                    topLevelPressHandler(item);
                    return;
                  }
                  setViewConsultantFormRequest(item?._id)
                  setData(item);
                }}
                style={{
                  borderWidth: 1,
                  paddingVertical: 7,
                  paddingHorizontal: item?.currentSession > 0 || item?._consultantWaitlistStatus?.status?.isBusy ? 12 : 6,
                  backgroundColor: item?.sessionsStatus?.isVoiceLive || item?.sessionsStatus?.isChatLive? (item?.currentSession > 0 || item?._consultantWaitlistStatus?.status?.isBusy) ? '#FF4444' : '#4CAF50' : '#f0f0f0',
                  borderRadius: 8,
                  borderColor: item?.sessionsStatus?.isVoiceLive || item?.sessionsStatus?.isChatLive ? (item?.currentSession > 0 || item?._consultantWaitlistStatus?.status?.isBusy) ? '#FF4444' : '#4CAF50' : COLORS.BLACK,
                  marginLeft: 3,
                  marginBottom: 4
                }}>
                <Text
                  style={{
                    color: item?.sessionsStatus?.isVoiceLive || item?.sessionsStatus?.isChatLive ? COLORS.WHITE : COLORS.BLACK,
                    fontFamily: FONTS.FONT_REGULAR,
                    fontSize: 12,
                  }}>
                  {(item?.currentSession > 0 || item?._consultantWaitlistStatus?.status?.isBusy)
                    ? 'Busy ' 
                    : (item?.sessionsStatus?.isVoiceLive || item?.sessionsStatus?.isChatLive) 
                      ? isCanceledORMissed ? "Reconnect" : 'Consult Me' 
                      : 'Offline'
                  }
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </TouchableOpacity>
        {isAlreadyTaken && (item?.sessionsStatus?.isVoiceLive || item?.sessionsStatus?.isChatLive || item?.sessionsStatus?.isVideoLive) && (
          <View style={{
            backgroundColor: '#c92f38',
            padding: 8,
            borderRadius: 8,
            marginTop: 2,
            borderLeftWidth: 3,
            borderLeftColor: '#c92f38'
          }}>
            <Text style={{
              color: COLORS.WHITE,
              fontFamily: FONTS.FONT_MEDIUM,
              fontSize: 11,
              textAlign: 'center'
            }}>
              Last Connected: {new Date(isAlreadyTaken?.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })} at {new Date(isAlreadyTaken?.createdAt).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Text>
          </View>
        )}

{isCanceledORMissed?.status === 'missed' && (
          <View style={{
            backgroundColor: '#c92f38',
            padding: 8,
            borderRadius: 8,
            marginTop: 2,
            borderLeftWidth: 3,
            borderLeftColor: '#c92f38'
          }}>
            <Text style={{
              color: COLORS.WHITE,
              fontFamily: FONTS.FONT_MEDIUM,
              fontSize: 11,
              textAlign: 'center'
            }}>
                 We tried calling you but you missed the call at  {new Date(isCanceledORMissed?.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })} at {new Date(isCanceledORMissed?.createdAt).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Text>
          </View>
        )}
      {viewConsultantFormRequest && <ConsultantViewJSX
        id={viewConsultantFormRequest}
        closeCons={() => { setViewConsultantFormRequest(null) }}
      />
      }

    </>
  );
};

export default memo(ConsultantCard);

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
    paddingHorizontal: 24,
  },
  searchView: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    paddingHorizontal: 15,
    alignItems: 'center',
    borderColor: '#A4A4A4',
    borderRadius: 48,
  },
  searchText: {
    flex: 1,
    paddingVertical: 0,
    color: '#484848',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
  },
  container1: {
    borderRadius: 16,
    borderColor: 'rgba(74, 74, 74, 0.50)',
    backgroundColor: COLORS.WHITE,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  container: {
    borderRadius: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(74, 74, 74, 0.50)',
    backgroundColor: '#F5F7F6',
    ...Platform.select({
      // ios: {
      //   shadowColor: '#000',
      //   shadowOffset: {width: 1, height: 1},
      //   shadowOpacity: 0.5,
      //   shadowRadius: 10,
      // },
      // android: {
      //   elevation: 5,
      // },
    }),
  },
});
