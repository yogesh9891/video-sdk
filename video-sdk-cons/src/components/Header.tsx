import {
  View,
  Text,
  StyleSheet,
  Platform,
  StatusBar,
  SafeAreaView,
  Image,
  TouchableOpacity,
  ScrollView,
  DeviceEventEmitter,
} from 'react-native';
import React, { ReactNode, useCallback, useEffect } from 'react';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveScreenFontSize,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import FONTS from '../constants/Fonts';
import IMAGES from '../constants/Images';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { calculateHeight, calculateWidth } from '../constants/Dimensions';
import MaterialCommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import {ENDPOINTS, _get } from '../constants/Networking';
import ErrorToast from './ErrorToast';
import { openDrawer, navigate } from '../screens/_index';

const Header = ({
  children,
  heading,
  pageNumber,
  elevation,
  extraComponent,
  isBackButton,
  onBackPress,
  backType = 'default',
  fromScreen = null,
}: {
  children?: any;
  heading?: string;
  pageNumber?: number;
  elevation?: boolean;
  extraComponent?: ReactNode;
  isBackButton?: boolean;
  onBackPress?: () => void;
  backType?: 'default' | 'smart' | 'home' | 'drawer' | 'auto';
  fromScreen?: string | null;
}) => {
  const navigation = useNavigation();
  return (
    <View style={styles().container}>
      <SafeAreaView
        style={[
          { paddingTop: StatusBar.currentHeight },
          // {paddingTop: marginTop + (Platform.OS === 'android' ? 14 : 0)},
          !pageNumber ? styles(elevation).header : styles(elevation).header_2,
        ]}>
        <View
          style={{
            width: '100%',
            // backgroundColor: 'red',
            paddingTop: calculateHeight(1),
            paddingBottom:
              Platform.OS == 'android'
                ? calculateHeight(1)
                : calculateHeight(2.9),
            // height: responsiveHeight(8),
            flexDirection: 'row',
            // borderWidth: 1,
            alignItems: 'center',
          }}>
          <TouchableOpacity
            style={{
              marginLeft: responsiveWidth(4),
              padding: 8,
              minWidth: 44,
              minHeight: 44,
              justifyContent: 'center',
              alignItems: 'center',
              borderRadius: 8
            }}
            activeOpacity={0.7}
            onPress={() => {
              console.log('=== BACK BUTTON PRESSED ===');
              console.log('Back button pressed, backType:', backType);
              console.log('canGoBack():', navigation.canGoBack());
              
              if (onBackPress) {
                onBackPress();
              } else if (backType === 'smart') {
                if (navigation.canGoBack()) {
                  console.log('Going back to previous screen');
                  const state = navigation.getState();
                  console.log('Current index:', state?.index);
                  console.log('Routes:', state?.routes?.map((route, index) => `${index}: ${route.name}`));
                  
                  // Check if the previous screen is a drawer screen
                  if (state && state.index > 0) {
                    const previousRoute = state.routes[state.index - 1];
                    console.log('Previous route:', previousRoute.name);
                    
                    // If previous screen is a drawer screen, go to home instead
                    if (previousRoute.name === 'app') {
                      console.log('Previous screen is drawer, going to home');
                      navigate('app', { screen: 'home' });
                      return;
                    }
                    
                    if (previousRoute.name === 'home') {
                      console.log('WARNING: Going back to home, this might be wrong!');
                    }
                  }
                  
                  try {
                    navigation.goBack();
                  } catch (error) {
                    console.log('goBack error:', error);
                    navigate('app', { screen: 'home' });
                  }
                } else {
                  console.log('No previous screen, going to home');
                  navigate('app', { screen: 'home' });
                }
              } else if (backType === 'home') {
                navigate('app', { screen: 'home' });
              } else if (backType === 'auto') {
                // Auto-detect previous screen and navigate back
                console.log('=== AUTO BACK NAVIGATION ===');
                
                // If fromScreen is provided, navigate to it
                if (fromScreen) {
                  console.log('Navigating to fromScreen:', fromScreen);
                  navigate('app', { screen: fromScreen });
                } else {
                  // First try to go back normally
                  if (navigation.canGoBack()) {
                    console.log('Can go back, using goBack()');
                    navigation.goBack();
                  } else {
                    console.log('Cannot go back, going to home');
                    navigate('app', { screen: 'home' });
                  }
                }
              } else if (backType === 'drawer') {
                // Smart drawer back navigation - check if we can go back first
                if (navigation.canGoBack()) {
                  console.log('Can go back, going to previous screen instead of opening drawer');
                  const state = navigation.getState();
                  if (state && state.index > 0) {
                    const previousRoute = state.routes[state.index - 1];
                    console.log('Previous route:', previousRoute.name);
                    
                    // If previous screen is a drawer screen, go to home
                    if (previousRoute.name === 'app') {
                      console.log('Previous screen is drawer, going to home');
                      navigate('app', { screen: 'home' });
                      return;
                    }
                  }
                  
                  try {
                    navigation.goBack();
                  } catch (error) {
                    console.log('goBack error, opening drawer as fallback:', error);
                    openDrawer();
                  }
                } else {
                  console.log('No previous screen, opening drawer');
                  openDrawer();
                }
              } else if (backType === 'default' && isBackButton) {
                navigation.navigate('HomeScreen', {
                  screen: 'Orders'
                });
              } else {
                navigation.goBack();
              }
            }}>
            <Image source={IMAGES.BACK_ARROW} style={{ height: 20, width: 22 }} />
          </TouchableOpacity>

          <Text
            style={{
              flex: 1,
              textAlign: 'center',
              // marginTop: responsiveWidth(4.8),
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: responsiveFontSize(2.5),
              paddingLeft: responsiveWidth(6),
              paddingRight:
                extraComponent || pageNumber
                  ? responsiveWidth(0)
                  : responsiveWidth(11),
              color: '#4A4A4A',
            }}>
            {heading}
          </Text>
          {extraComponent && extraComponent}
          {pageNumber && (
            <Text
              style={{
                fontSize: responsiveScreenFontSize(2),
                color: '#4A4A4A',
                paddingRight: responsiveWidth(7),
                // marginTop: responsiveHeight(2.8),
                fontFamily: FONTS.FONT_REGULAR,
              }}>{`${pageNumber}/4`}</Text>
          )}
        </View>
      </SafeAreaView>
      {children}
    </View>
  );
};

export default Header;

const styles = (elevation?: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#FFF',
    },
    header: {
      backgroundColor: '#FFF',
      ...(Platform.OS === 'ios'
        ? elevation
          ? {
            shadowOffset: { width: 0, height: 10 },
            shadowColor: 'rgba(0, 0, 0, 0.10)',
            shadowRadius: 10,
            shadowOpacity: 1.5,
          }
          : { borderBottomWidth: elevation ? 0 : 0.5 }
        : {
          borderBottomWidth: elevation ? 0 : 0.5,
          borderBottomColor: elevation ? '#fff' : undefined,
          elevation: elevation ? 10 : 0,
        }),
      flexDirection: 'column-reverse',
    },
    header_2: {
      borderBottomWidth: 1,
      borderColor: 'rgba(74, 74, 74, 0.50)',
    },
  });
