import {View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import React from 'react'
import FastImage from 'react-native-fast-image';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';
import { responsiveHeight } from 'react-native-responsive-dimensions';
const MainButton = ({
    title,
    subtitle,
    containerStyle,
    onPress,
    textStyle,
    subtitleStyle,
    disabled,
    icon
}) => {
  return (
    <TouchableOpacity disabled={disabled} onPress={onPress} style={[styles.mainView,containerStyle]}>
      <View style={styles.contentContainer}>
        <View style={styles.textContainer}>
          <Text style={[styles.titleView, textStyle, icon && styles.titleWithIcon]}>{title}</Text>
          {subtitle && (
            <Text style={[styles.subtitleView, subtitleStyle]}>{subtitle}</Text>
          )}
        </View>
        {icon && (
          <FastImage 
            source={icon} 
            style={styles.iconStyle}
            resizeMode="contain"
          />
        )}
      </View>
    </TouchableOpacity>
  )
}
const styles = StyleSheet.create({
    mainView: {
      flexDirection: 'row',
      alignItems: 'center',
    //   borderWidth: 1,
      paddingVertical: responsiveHeight(1.4),
      justifyContent: 'center',
      borderRadius: 12,
      backgroundColor:COLORS.PRIMARY_COLOR,
    //   borderColor: '#4A4A4A80',
    },
    contentContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    textContainer: {
      alignItems: 'center',
    },
    iconStyle: {
      width: 20,
      height: 20,
      marginLeft: 16,
    },
    titleView: {
      fontSize: 20,
      fontFamily: FONTS.FONT_REGULAR,
      color: COLORS.WHITE,
      // marginLeft: 15,
    },
    subtitleView: {
      fontSize: 14,
      fontFamily: FONTS.FONT_REGULAR,
      color: COLORS.WHITE,
      opacity: 0.8,
      marginTop: 2,
    },
    titleWithIcon: {
      marginLeft: 0,
    },
  });

export default MainButton