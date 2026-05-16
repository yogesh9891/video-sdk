import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View, Linking, Alert } from "react-native";
import { _appScreens } from "../../screens/_names";
import { useSelector } from "react-redux";
import IMAGES from "../../constants/Images";
import COLORS from "../../constants/Colors";
import FONTS from "../../constants/Fonts";
import DeviceInfo from 'react-native-device-info';
import { responsiveWidth } from "react-native-responsive-dimensions";
import { SafeAreaView } from "react-native-safe-area-context";
import { navigate, getCurrentRouteName } from "../../screens/_index";


export default function CustomDrawerContent({ navigation }) {

  const userData = useSelector(item => item?.user?.user);
  const appVersion = DeviceInfo.getVersion();

  // Get current route name to check if we should show "Go to Home" option
  const currentRoute = getCurrentRouteName();

  // List of screens where "Go to Home" should be shown
  const showHomeOptionScreens = [
    _appScreens.orderHistory,
    _appScreens.myReportsHistory,
    _appScreens.community,
    _appScreens.myFollowing,
    _appScreens.TicketHistoryScreen
  ];

  // Check if current screen is in the list where "Go to Home" should be shown
  const shouldShowHomeOption = showHomeOptionScreens.includes(currentRoute);

  

  const Data = [


    {
      id: 4,
      title: 'Consultation History',
      image: IMAGES.CONSULTATION_HISTORY_ICON,
      component: () =>
        navigation?.navigate(_appScreens.orderHistory),

    },
    {
      id: 5,
      title: 'V-Compass Report',
      image: IMAGES.VASTU_REPORT_ICON,
      component: () =>
        navigation?.navigate(_appScreens.myReportsHistory),
    },
    {
      id: 7,
      title: 'My Following',
      image: IMAGES.MY_FOLLOWING_ICON,
      component: () =>
        navigation?.navigate(_appScreens.myFollowing),
    },

    {
      id: 11,
      title: 'Customer Support',
      image: IMAGES.NEW_SUPPORT_ICON,
      component: () =>
        navigation?.navigate(_appScreens.TicketHistoryScreen, { fromDrawer: true }),
    }
  ];

  const renderItem = ({ image, title, index, onPress }) => {
    return (
      <View>
        <TouchableOpacity
          onPress={onPress}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'flex-start',
            width: '96%',
            marginTop: 15,
            paddingVertical: 15,
            paddingHorizontal: 15,
            backgroundColor: '#fff',
            borderRadius: 10,
            shadowColor: '#000',
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.1,
            shadowRadius: 3.84,
            elevation: 3,
            marginLeft: 5,
          }}

        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Image
              style={{ height: 20, width: 20, marginRight: 8, tintColor: COLORS.BLACK }}
              source={image}
              resizeMode="contain"
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 16,
                color: `${COLORS.GRAY_29}`,
              }}>
              {title}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  };


  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>

      <View style={styles.drawerContainer}>
        <View style={styles.drawerHeader}>
          <TouchableOpacity
            onPress={() => {
              navigation?.navigate(_appScreens.profileScreen)
              navigation.closeDrawer();
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              marginTop: 5,
              paddingRight: 10,
            }}>
            <Image
              style={{
                height: 36,
                width: 36,
                marginRight: 5,
                borderRadius: 18,
              }}
              source={
                (userData?.profileImage==null && { uri: userData?.profileImage }) ||
                IMAGES.PROFILE_IMAGE
              }
            />
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 20,
                color: COLORS.MATTER_HORN,
                marginRight: responsiveWidth(10),
                marginLeft: 5,
              }}>
              {userData?.name || `Dear`}
            </Text>
          </TouchableOpacity>
        </View>


        <View style={{ flex: 1, paddingBottom: 10 }}>
          <ScrollView
            scrollEnabled={true}
            showsVerticalScrollIndicator={false}>
            {shouldShowHomeOption && (
              <View style={{}}>
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '96%',
                    marginTop: 15,
                    paddingTop: 20,
                    paddingBottom: 10,
                    paddingHorizontal: 15,
                    backgroundColor: '#fff',
                    borderRadius: 10,
                    shadowColor: '#000',
                    shadowOffset: {
                      width: 0,
                      height: 2,
                    },
                    shadowOpacity: 0.1,
                    shadowRadius: 3.84,
                    elevation: 3,
                    marginBottom: 10,
                    marginLeft: 5,
                  }}
                  onPress={() => {
                    navigation.navigate(
                      _appScreens.home,
                    );
                    navigation.closeDrawer();
                  }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Image
                      style={{ height: 20, width: 20 }}
                      source={IMAGES.NEW_MENU_BAR_ICON}
                      resizeMode="contain"
                    />
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 16,
                        color: `${COLORS.GRAY_29}`,
                      }}>
                      {'Home'}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row' }}>
                    <Text
                      style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 16,
                        color: COLORS.GRAY_29,
                      }}>
                      Go to Home
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}
            <View style={{}}>
              <TouchableOpacity
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '96%',
                  marginTop: 15,
                  paddingVertical: 15,
                  paddingHorizontal: 15,
                  backgroundColor: '#fff',
                  borderRadius: 10,
                  shadowColor: '#000',
                  shadowOffset: {
                    width: 0,
                    height: 2,
                  },
                  shadowOpacity: 0.1,
                  shadowRadius: 3.84,
                  elevation: 3,
                  marginBottom: 10,
                  marginLeft: 5,
                }}
                onPress={() => {
                  navigation.navigate(
                    _appScreens.topUp,
                    { fromDrawer: true }
                  );
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center'}}>
                  <Image
                    style={{ height: 20, width: 20 }}
                    source={IMAGES.WALLET_ICON}
                    resizeMode="contain"
                  />
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      color: `${COLORS.GRAY_29}`,
                    }}>
                   {' '} My Wallet
                  </Text>
                </View>
                <View style={{ flexDirection: 'row' }}>
                  <Image
                    style={{ height: 20, width: 20 }}
                    source={IMAGES.VEDIC_COIN}
                  />
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      color: COLORS.GRAY_29,
                    }}>
                    {Number(userData?.wallet || 0).toFixed(2)}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
            <View style={{ paddingBottom: 5,textAlign:'center' }}>
              {Data.map((item, index) => {
                return renderItem({
                  style: {
                    justifyContent: 'center',
                    alignItems: 'center',
                  },
                  image: item.image,
                  title: item.title,
                  index: index,
                  onPress: () => {
                    item.component();
                  },
                });
              })}
            </View>
          </ScrollView>
        </View>

        <View>
          <TouchableOpacity
            onPress={() => {
              navigation.navigate(_appScreens.settingScreen);
            }}
            style={{
              borderWidth: 0.5,
              paddingTop: 20,
              paddingBottom: 10,
              paddingHorizontal: 15,
              borderColor: '#4A4A4A80',
              borderRadius: 10,
              backgroundColor: '#F4F4F4',
              flexDirection: 'row',
              alignItems: 'center',

              marginBottom: 10,
            }}>
            <Image
              style={{ height: 16, width: 16 }}
              source={IMAGES.SETTINGS_ICON}
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 18,
                color: COLORS.GRAY_29,
                marginLeft: 8,
              }}>
              Settings
            </Text>
          </TouchableOpacity>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              alignSelf: 'center',
              marginTop: 10,
              marginBottom: 10,
            }}>
            <Image
              source={IMAGES.VEDIC_IMAGE_II}
              style={{ height: 32, width: 32 }}
            />
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 16,
                color: COLORS.GRAY_29,
                marginLeft: 8,
              }}>
              Version {appVersion}
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  drawerContainer: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 20,
    paddingHorizontal: 15
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    marginBottom: 20
  },
  logo: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2F3C7E'
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666'
  },
  menuContainer: {
    flex: 1,
    gap: 10
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    backgroundColor: '#DF7575'
  },
  menuText: {
    marginLeft: 15,
    fontSize: 20,
    color: '#fff',
    fontWeight: 'bold'
  }
});
