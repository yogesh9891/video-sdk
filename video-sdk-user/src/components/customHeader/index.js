import {
  View,
  Text,
  StyleSheet,
  Platform,
  SafeAreaView,
  Image,
  TouchableOpacity,
  onPressBack,
} from 'react-native';
import React from 'react';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';
import { responsiveWidth } from 'react-native-responsive-dimensions';
import LinearGradient from 'react-native-linear-gradient';
import { handlePress } from '../../screens/HomeScreen/home';
import FastImage from 'react-native-fast-image';
import Loader from './Loader';
import CommonBackButton from '../CommonBackButton';


const CustomHeader = ({
  children,
  style,
  heading,
  navigation,
  skip,
  homeHeading,
  onSkipPress,
  rightButton,
  rightButton1,
  rightButton2,
  rightButton1Disabled,
  commonHeading,
  onPressRightButton,
  rightSpace,
  commonHeadingStyle,
  ch1,
  music,
  musicIconStyle,
  notShowBackIcon,
  google,
  commonHeadingViewStyle,
  tintColor,
  filter,
  musictintcolor,
  onPressBack,
  loader,
  imageHeading,
  onPressCoin,
  notificationCount,
  chatScreen,
  consultantImage,
  consultantName,
  leftMessageCount,
  isInfiniteMessage,
  matchMaking,
  onPressLeftButton,
  handleShare,
  matchMaking1,
  drawer,
  drawerStyle
}) => {

  return (
    <View style={[{ flex: 1 }, style]}>
      {matchMaking ? (
        <View
          style={[
            { marginTop: Platform.OS === 'android' && 30 },
            styles.mainConatiner,
          ]}>
          <SafeAreaView>
            {matchMaking && (

              <View
                style={[
                  styles.heading,
                  {
                    paddingHorizontal: 25,
                    paddingBottom: 15,
                    // borderBottomWidth: 0.5,
                    marginHorizontal: 0,
                    // borderColor: '#00000080',
                  },
                  commonHeadingViewStyle,
                ]}>
                {!ch1 && (
                  <CommonBackButton
                    onPress={
                      !onPressBack
                        ? () =>
                          navigation
                            ? navigation?.goBack()
                            : NavigationService?.goBack()
                        : () => onPressBack()
                    }
                    style={{ marginLeft: -10 }}
                  />
                )}
                <Text
                  style={[
                    {
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 20,
                      color: COLORS.GRAY_29,
                      marginLeft: 5,
                    },
                    commonHeadingStyle,
                  ]}>
                  Kundali Matching
                </Text>

                <TouchableOpacity
                  onPress={onPressRightButton}
                  disabled={rightButton1Disabled}
                  style={{}}>
                  {/* <Image
                      style={[
                        {
                          alignSelf: 'center',
                          marginTop: 2,
                          height: 20,
                          width: 23,
                        },
                      ]}
                      source={IMAGES.CONSULTATION_HISTORY_ICON}
                      resizeMode="contain"
                    /> */}
                </TouchableOpacity>
              </View>
              // </LinearGradient>
            )}
          </SafeAreaView>

          {children}
        </View>
      ) : (
        <SafeAreaView
          style={[
            // { marginTop: Platform.OS === 'android' && 30 },
            styles.mainConatiner,
          ]}>
          {filter && (
            <View
              style={[
                styles.heading,
                {
                  paddingHorizontal: 25,
                  paddingBottom: 15,
                  //    borderBottomWidth: 1,
                  marginHorizontal: 0,
                  // borderColor: '#00000080',
                },
              ]}>
              <View
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                <Text
                  style={{
                    fontSize: 22,
                    fontFamily: FONTS.FONT_REGULAR,
                    color: COLORS.GRAY_29,
                  }}>
                  Filter
                </Text>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                  <Text
                    style={{
                      fontSize: 20,
                      fontFamily: FONTS.FONT_REGULAR,
                      color: '#707070',
                    }}>
                    close
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          {homeHeading && (
            <View
              style={{
                backgroundColor: COLORS.PRIMARY_COLOR,
                paddingTop: Platform.OS === 'ios' ? 40 : 20,
                paddingBottom: 10,
              }}>
              <View
                style={[
                  styles.heading,
                  {
                    paddingHorizontal: 20,
                    // borderBottomWidth: 10,
                    paddingBottom: 5,
                    marginHorizontal: 0,
                    // borderBottomColor: '#FBFBFB',
                  },
                ]}>
              <View
                style={{ flexDirection: 'row', flex: 1, alignItems: 'center' }}>
                <TouchableOpacity
                  onPress={() => {
                    handlePress();
                    navigation.openDrawer()
                  }}
                  style={{}}>
                  <Image
                    style={{ width: 27, height: 24, marginRight: 8 }}
                    source={IMAGES.NEW_MENU_BAR_ICON}
                  />
                </TouchableOpacity>
                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    fontSize: 20,
                    fontFamily: FONTS.FONT_REGULAR,
                    color: COLORS.WHITE,
                    marginRight: 50,
                    fontWeight: '500',
                  }}>
                  VedicMeet
                </Text>
              </View>
              <View style={{ flexDirection: 'row' }}>
                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate(NAVIGATION_KEYS.MY_WALLET_SCREEN)
                  }
                  style={{ padding: 5, marginRight: 20 }}>
                  <Image
                    style={{ width: 28, height: 28 }}
                    source={IMAGES.VEDIC_COIN}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  style={{ padding: 5 }}
                  onPress={() =>
                    navigation.navigate(NAVIGATION_KEYS.NOTIFICATIONS_SCREEN, {
                      count: notificationCount,
                    })
                  }>
                  <Image
                    style={{ width: 19, height: 24 }}
                    source={IMAGES.BELL_ICON}
                  />
                  {notificationCount != 0 && (
                    <View
                      style={{
                        paddingVertical: 3,
                        borderRadius: 10,
                        backgroundColor: '#f00',
                        alignItems: 'center',
                        position: 'absolute',
                        paddingHorizontal: notificationCount > 9 ? 3 : 6,
                        right: 0,
                      }}>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_REGULAR,
                          fontSize: 9,
                          color: COLORS.WHITE,
                        }}>
                        {notificationCount > 9 ? `9+` : notificationCount}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>
            </View>
          )}
          {heading && (
            <View style={styles.heading}>
              {notShowBackIcon ? (
                <View />
              ) : (
                <CommonBackButton
                  onPress={() => navigation.goBack()}
                  style={{ marginLeft: -10 }}
                />
              )}

              {skip && (
                <TouchableOpacity
                  onPress={onSkipPress}
                  style={{
                    flexDirection: 'row',
                    borderWidth: 1,
                    paddingRight: 11,
                    paddingLeft: 14,
                    paddingVertical: 5,
                    alignItems: 'center',
                    borderRadius: 22,
                    borderColor: '#CBCBCB',
                  }}>
                  <Text
                    style={{
                      color: '#555555',
                      fontSize: 14,
                      fontFamily: FONTS.FONT_REGULAR,
                    }}>
                    Skip
                  </Text>
                  <Image
                    style={{
                      width: 12,
                      height: 9,
                      alignSelf: 'center',
                      marginTop: 2,
                    }}
                    source={IMAGES.NEXT_ICON}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              )}
            </View>
          )}
          {commonHeading && (
            <View
              style={{
                backgroundColor: COLORS.PRIMARY_COLOR,
                paddingTop: Platform.OS === 'ios' ? 40 : 20,
                paddingBottom: 10,
              }}>
              <View
                style={[
                  styles.heading,
                  {
                    paddingHorizontal: 20,
                    paddingBottom: 10,
                    // borderBottomWidth: 0.5,
                    marginHorizontal: 0,
                    // borderColor: '#00000080',
                  },
                  commonHeadingViewStyle,
                ]}>
              {ch1 && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <CommonBackButton
                    onPress={() => navigation.goBack()}
                    style={{ marginLeft: -10 }}
                  />
                  <Text
                    style={[
                      {
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 20,
                        color: COLORS.WHITE,
                        marginLeft: 5,
                      },
                      commonHeadingStyle,
                    ]}>
                    {commonHeading}
                  </Text>
                </View>
              )}

              {!ch1 && !notShowBackIcon ? (
                drawer ? (
                  <TouchableOpacity
                    onPress={() => {
                      if (onPressLeftButton) {
                        onPressLeftButton();
                        return;
                      }
                      if (onPressBack) {
                        onPressBack();
                        return;
                      }
                      if (navigation) {
                        navigation?.goBack();
                        return;
                      }
                      NavigationService?.goBack();
                    }}
                    style={{
                      paddingHorizontal: 10,
                      marginLeft: -10,
                    }}>
                    <Image
                      style={drawerStyle?drawerStyle:{ height: 18, width: 20 }}
                      source={IMAGES.NEW_MENU_BAR_ICON}
                      tintColor={tintColor ? tintColor : COLORS.WHITE}
                    />
                  </TouchableOpacity>
                ) : (
                  <CommonBackButton
                    onPress={() => {
                      if (onPressLeftButton) {
                        onPressLeftButton();
                        return;
                      }
                      if (onPressBack) {
                        onPressBack();
                        return;
                      }
                      if (navigation) {
                        navigation?.goBack();
                        return;
                      }
                      NavigationService?.goBack();
                    }}
                    style={{ marginLeft: -10 }}
                    iconStyle={drawerStyle}
                  />
                )
              ) : (
                <View />
              )}
              {!ch1 &&
                (imageHeading ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Image
                      source={IMAGES.HEADING_VEDIC_IMAGE}
                      style={{ height: 35, width: 40, marginTop: 2 }}
                      resizeMode="contain"
                    />
                    <Text
                      style={[
                        {
                          fontFamily: FONTS.FONT_REGULAR,
                          fontSize: 20,
                          color: COLORS.WHITE,
                          marginLeft: 2,
                        },
                        commonHeadingStyle,
                      ]}>
                      {commonHeading}
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={[
                      {
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 18,
                        color: COLORS.WHITE,
                        marginLeft: 5,
                      },
                      commonHeadingStyle,
                    ]}>
                    {commonHeading}
                  </Text>
                ))}

              {rightButton && (
                <TouchableOpacity
                  onPress={onPressRightButton}
                  style={{
                    flexDirection: 'row',
                    // borderWidth: 1,
                    // paddingRight: 11,
                    // paddingLeft: 14,
                    paddingVertical: 5,
                    justifyContent: 'center',
                    borderRadius: ch1 ? 30 : 6,
                    width: ch1 ? responsiveWidth(15) : responsiveWidth(12),
                    // alignItems:'center',
                    // borderColor: '#CBCBCB',
                    backgroundColor: COLORS.PRIMARY_COLOR,
                  }}>
                  <Text
                    style={{
                      color: COLORS.WHITE,
                      fontSize: 14,
                      fontFamily: FONTS.FONT_REGULAR,
                    }}>
                    {rightButton}
                  </Text>
                  {/* <Image
                  style={{
                    width: 12,
                    height: 9,
                    alignSelf: 'center',
                    marginTop: 2,
                  }}
                  source={IMAGES.NEXT_ICON}
                  resizeMode="contain"
                /> */}
                </TouchableOpacity>
              )}
              {rightButton1 && (
                <TouchableOpacity
                  onPress={onPressRightButton}
                  disabled={rightButton1Disabled}
                  style={{}}>
                  <Image
                    style={[
                      {
                        width: 30,
                        height: 30,
                        alignSelf: 'center',
                        marginTop: 2,
                      },
                      musicIconStyle,
                    ]}
                    tintColor={musictintcolor}
                    source={music}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              )}
              {rightButton2 && (
                <TouchableOpacity
                  onPress={onPressRightButton}
                  disabled={rightButton1Disabled}
                  style={{}}>
                  <FastImage
                    tintColor={musictintcolor}
                    style={[
                      {
                        width: 40,
                        height: 40,
                        alignSelf: 'center',
                        marginTop: 2,
                      },
                      musicIconStyle,
                    ]}
                    source={music}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              )}
              
                {matchMaking1 && (
                  <TouchableOpacity onPress={handleShare}>
                    <Image source={IMAGES.SHARE_ICON} style={{ width: 20, height: 20 }} tintColor={COLORS.BLACK} />
                  </TouchableOpacity>)}
              
              {rightSpace && <View style={{ height: 20, width: 22 }} />}
            </View>
            </View>
          )}

          {matchMaking && (
            <LinearGradient
              colors={['#FFEBF5', '#FFFDFE']}
              style={styles.gradient}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}>
              <View
                style={[
                  styles.heading,
                  {
                    paddingHorizontal: 25,
                    paddingBottom: 15,
                    // borderBottomWidth: 0.5,
                    marginHorizontal: 0,
                    // borderColor: '#00000080',
                  },
                  commonHeadingViewStyle,
                ]}>
                {!ch1 && (
                  <CommonBackButton
                    onPress={
                      !onPressBack
                        ? () =>
                          navigation
                            ? navigation?.goBack()
                            : NavigationService?.goBack()
                        : () => onPressBack()
                    }
                    style={{ marginLeft: -10 }}
                  />
                )}
                <Text
                  style={[
                    {
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 20,
                      color: COLORS.GRAY_29,
                      marginLeft: 5,
                    },
                    commonHeadingStyle,
                  ]}>
                  Match Making
                </Text>

                <TouchableOpacity
                  onPress={onPressRightButton}
                  disabled={rightButton1Disabled}
                  style={{}}>
                  <Image
                    style={[
                      {
                        alignSelf: 'center',
                        marginTop: 2,
                        height: 20,
                        width: 23,
                      },
                    ]}
                    source={IMAGES.CONSULTATION_HISTORY_ICON}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              </View>
            </LinearGradient>
          )}

          {chatScreen && (
            <View
              style={[
                styles.heading,
                {
                  paddingHorizontal: 25,
                  paddingBottom: 15,
                  // borderBottomWidth: 0.5,
                  marginHorizontal: 0,
                  // borderColor: '#00000080',
                },
              ]}>
              <View style={{ flexDirection: 'row' }}>
                <CommonBackButton
                  onPress={() => navigation.goBack()}
                  style={{ marginLeft: -10 }}
                />
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Image
                    source={
                      consultantImage
                        ? { uri: consultantImage }
                        : IMAGES.PROFILE_IMAGE
                    }
                    style={{ height: 40, width: 40, borderRadius: 20 }}
                  />
                  <View style={{ marginLeft: 10 }}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontFamily: FONTS.FONT_REGULAR,
                        color: COLORS.GRAY_29,
                      }}>
                      {consultantName || `Consultant`}
                    </Text>
                    {isInfiniteMessage ? (
                      <Text
                        style={{
                          fontSize: 12,
                          fontFamily: FONTS.FONT_REGULAR,
                          color: COLORS.PRIMARY_COLOR,
                        }}>
                        On Call
                      </Text>
                    ) : (
                      <Text
                        style={{
                          fontSize: 12,
                          fontFamily: FONTS.FONT_REGULAR,
                          color: COLORS.PRIMARY_COLOR,
                        }}>
                        {leftMessageCount < 0 ? 0 : leftMessageCount} messages
                        left
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            </View>
          )}

          {children}
        </SafeAreaView>
      )}
      {loader && <Loader />}
    </View>
  );
};

const styles = StyleSheet.create({
  mainConatiner: {
    flex: 1,
    // backgroundColor:'green'
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginTop: Platform.OS === 'ios' ? 6 : 10,
  },
});

export default CustomHeader;
