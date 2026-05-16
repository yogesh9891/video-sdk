import { Image, Platform, StatusBar, Text, View, TouchableOpacity } from "react-native";
import { handlePress } from "../screens/HomeScreen/home";
import IMAGES from "../constants/Images";
import COLORS from "../constants/Colors";
import FONTS from "../constants/Fonts";
import { goBack, openDrawer, navigate } from "../screens/_index";
import { _appScreens } from "../screens/_names";
import CommonBackButton from "./CommonBackButton";


export default function CommonHeader({drawer, drawerStyle, title, onPressBack,rightButton,onPressRightButton,fromDrawer, fromFriendCircle, fromBottomTab, shouldGoBack, rightButtonStyle, icon, iconColor, iconStyle }) {
  const handleBackPress = () => {

    // 1. If a custom back handler is provided, use it.
    if (onPressBack) {
      onPressBack();
      return;
    }

    goBack();
  };
   
  return (
    <>
      <View style={{ position: 'relative', backgroundColor: COLORS.PRIMARY_COLOR, height: Platform.OS === 'ios' ? 95 : 60, width: '100%' }}>
      </View>
      <View style={{
        position: 'absolute',
        top: Platform.OS === 'ios' ? (StatusBar.currentHeight || 0) + 40 : (10),
        zIndex: 2,
        width: '100%'
      }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <TouchableOpacity
            onPress={handleBackPress}
            style={{
              marginLeft: 12,
            }}>
            <Image
              style={drawerStyle?drawerStyle:{
                height: Platform.OS === 'ios' ? 44 : 45,
                width: Platform.OS === 'ios' ? 44 : 45,
              }}
              source={drawer?IMAGES.NEW_MENU_BAR_ICON:IMAGES.NEW_BACK_ICON}
              resizeMode="contain"
            />
          </TouchableOpacity>
          <Text style={{ color: COLORS.WHITE, fontSize: 18, fontFamily: FONTS.FONT_REGULAR, fontWeight: '400' }}>{title}</Text>
          <View style={{ marginRight: 12 }}>
          {icon && (
            <TouchableOpacity onPress={onPressRightButton}
            style={iconStyle?iconStyle:{}}
            >
              <Image source={icon} style={iconStyle?iconStyle:{}} tintColor={iconColor} />
            </TouchableOpacity>
          )}
          {rightButton && (
            <TouchableOpacity onPress={onPressRightButton}
            style={rightButtonStyle?rightButtonStyle:{}}
            >
              <Text>{rightButton}</Text>
            </TouchableOpacity>
          )}
          </View>
        </View>
      </View>
    </>
  )
}



export function HeaderCMP({
  title
}) {


  return (
    <>
      <View style={{ position: 'relative', backgroundColor: COLORS.PRIMARY_COLOR, height: Platform.OS === 'ios' ? 85 : 60, width: '100%' }}>
      </View>
      <View style={{
        position: 'absolute',
        top: Platform.OS === 'ios' ? (StatusBar.currentHeight || 0) + 40 : (10),
        zIndex: 2,
        width: '90%'
      }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <TouchableOpacity
            onPress={goBack}
            style={{
              marginLeft: 12,
            }}>
            <Image
              style={{
                height: Platform.OS === 'ios' ? 44 : 45,
                width: Platform.OS === 'ios' ? 44 : 45,
              }}
              source={IMAGES.NEW_BACK_ICON}
              resizeMode="contain"
            />
          </TouchableOpacity>
          <Text style={{ color: COLORS.WHITE, fontSize: 18, fontFamily: FONTS.FONT_REGULAR, fontWeight: '400' }}>{title}</Text>
          <View></View>
        </View>
      </View>
    </>
  )
}