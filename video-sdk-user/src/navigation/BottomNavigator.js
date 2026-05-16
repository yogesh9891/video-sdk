import React, { useState } from 'react';
import { View, Dimensions, Platform, Image, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import IMAGES from '../constants/Images';
import { _appScreens } from "../screens/_names";

import HomeScreen from '../screens/HomeScreen/home';
import FONTS from '../constants/Fonts';
import COLORS from '../constants/Colors';
import Animated, {
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSelector } from 'react-redux';
import useCache from '../hooks/useCache.js';
import ConsultancyScreen from '../screens/ConsultancyScreen/index.js';
import useSocketInit from '../hooks/useSocketInit.js';
import { APP_SOCKET_URI } from '../utils/constant.js';
import Notification from '../components/uniques/notification.js';
import Explore from '../screens/ExploreScreen/index.js';

const Tab = createBottomTabNavigator();
const { height, width } = Dimensions.get('screen');
const AnimatedImage = Animated.createAnimatedComponent(Image);

export default function BottomNavigator({ navigation }) {
  const [showCommunityModal, setShowCommunityModal] = useState(false);
  const [cacheData, setCacheData] = useState(null);
  const masterData = useSelector(it => it?.userData?.communityCommonMessage)
  const colorProgress = useSharedValue(0);
  const [getCache, setCache, del] = useCache();


  // Start animation on mount
  React.useEffect(() => {
    colorProgress.value = withRepeat(
      withTiming(1, { duration: 2000 }), // 2-second cycle
      -1, // Infinite repeats
      true // Reverses direction
    );
  }, []);


  const { socket, isConnected, getSocket } = useSocketInit(`${APP_SOCKET_URI}/app`);

  // Tab bar height (should match your tabBarStyle height)
  const TAB_BAR_HEIGHT = Platform.OS === 'ios' ? height * 0.08 : height * 0.07;

  // Define a shadow style for reuse
  const shadowStyle = Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18,
      shadowRadius: 8,
    },
    android: {
      elevation: 8,
    },
  });

  return (
    <>
      {/* Notification bar absolutely positioned above the tab bar */}
      <View style={[styles.notificationWrapper, { bottom: TAB_BAR_HEIGHT }]}>
        <Notification socket={socket} key={`${socket?.id}-${isConnected}`} />
      </View>

      <Tab.Navigator
        backBehavior="firstRoute"
        activeColor={COLORS.PRIMARY_COLOR}
        inactiveColor={COLORS.GRAY_29}
        shifting={false}
        initialRouteName="HomeScreen"
        screenOptions={() => ({
          headerShown: false,
          tabBarActiveTintColor: COLORS.PRIMARY_COLOR,
          tabBarInactiveTintColor: COLORS.GRAY_29,
          tabBarLabelStyle: {
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 10,
            textAlign: 'center',
            paddingBottom: 0,
            paddingTop: 0,
            marginTop: 0,
          },
          tabBarIconStyle: {
            marginBottom: 0,
          },
          tabBarItemStyle: {
            justifyContent: 'center',
            alignItems: 'center',
            paddingVertical: 0,
          },
          tabBarStyle: {
            height: Platform.OS === 'ios' ? height * 0.08 : height * 0.07,
            position: 'absolute',
            width: '100%',
            alignSelf: 'center',
            backgroundColor: "#FFFFFF",
            ...shadowStyle,
          },
          tabBarLabelPosition: "below-icon"
        })}>
        <Tab.Screen
          name="HomeScreen"
          component={HomeScreen}
          options={{
            tabBarLabel: 'Home',
            tabBarIcon: ({ focused, color }) => (
              <Image
                source={IMAGES.HOME_ICON}
                style={{ height: 20, width: 20 }}
                resizeMode="contain"
                tintColor={color}
              />
            ),
          }}
        />
        <Tab.Screen
          name="ConsultancyScreen"
          component={ConsultancyScreen}
          options={{
            unmountOnBlur: true,
            tabBarLabel: 'Consult',
            tabBarIcon: ({ focused, color }) => (
              <AnimatedImage
                source={IMAGES.CONSULT_ICON}
                style={{ height: 25, width: 25 }}
                resizeMode="contain"
                tintColor={color}
              />
            ),
          }}
        />
        <Tab.Screen
          name="ExploreScreen"
          component={Explore}
          options={{
            unmountOnBlur: true,
            tabBarLabel: 'Explore',
            tabBarIcon: ({ focused, color }) => (
              <Image
                source={IMAGES.EXPLOREBOTTOM_ICON}
                style={{ height: 35, width: 35 }}
                resizeMode="contain"
                tintColor={color}
              />
            ),
          }}
        />
       
      </Tab.Navigator>

    </>
  );
}

const styles = StyleSheet.create({
  notificationWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    // You can adjust zIndex if needed
    zIndex: 100,
    // Optionally add pointerEvents if you want touches to pass through
    // pointerEvents: 'box-none',
  },
  image: {
    height: 30,
    width: 30,
  },
});