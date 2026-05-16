import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import React from 'react';
import FastImage from 'react-native-fast-image';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';
import { responsiveHeight } from 'react-native-responsive-dimensions';

const SocialButton = ({ image, title, containerStyle, onPress }) => {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.mainView, containerStyle]}>
      <View>
        <FastImage
          source={image}
          resizeMode="contain"
          style={{ height: 20, width: 20 }}
        />
      </View>
      {/* <Text style={styles.titleView}>{title}</Text> */}

    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  mainView: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingVertical: responsiveHeight(1.3),
    justifyContent: 'center',
    borderRadius: 100,
    width: 60,
    height: 60,
    borderRadius: 100,
    borderColor: '#4A4A4A80'

  },
  titleView: {
    fontSize: 18,
    fontFamily: FONTS.FONT_REGULAR,
    color: COLORS.GRAY_29,
    marginLeft: 15,
  },
});

export default SocialButton;
