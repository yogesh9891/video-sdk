import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import Header from '../../components/Header';
import {
  responsiveFontSize,
  responsiveHeight,
} from 'react-native-responsive-dimensions';
import TextInputComponent from '../../components/TextInputComponent';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import {useSelector} from 'react-redux';
import Clipboard from '@react-native-clipboard/clipboard';
import Toast from 'react-native-toast-message';
import {calculateHeight, calculateWidth} from '../../constants/Dimensions';
import FastImage from 'react-native-fast-image';

const EditProfile = () => {
  const state = useSelector((state) => state.user);

  const userData =  state.user;
  const handleClipboard = () => {
    Clipboard.setString(userData.id);
    Toast.show({type: 'success', text1: 'Copied.'});
  };

  return (
    <Header heading="Profile" elevation backType="home">
      <ScrollView
        style={{backgroundColor: '#fff'}}
        showsVerticalScrollIndicator={false}>
        <View
          style={{
            flexDirection: 'column',
            alignItems: 'center',
            marginTop: responsiveHeight(4),
          }}>
          {/* <Pressable onPress={handleProfilePicture}> */}
          <FastImage
           source={{ uri: userData.profileImage }}
            style={{height: 100, width: 100, borderRadius: 500}}
          />
        

          <Text
            style={{
              color: '#4A4A4A',
              marginTop: responsiveHeight(1.5),
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: responsiveFontSize(2),
            }}>
            ID : {userData.referCode}
          </Text>

          <TouchableOpacity
            style={{
              borderWidth: 0.5,
              borderColor: '#4A4A4A',
              marginTop: responsiveHeight(0.5),
              borderRadius: 6,
              backgroundColor: '#F4F4F4',
            }}
            onPress={handleClipboard}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 7,
                paddingVertical: 2,
              }}>
              <Image
                source={IMAGES.COPY_ICON}
                style={{height: 12, width: 10}}
              />
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  marginLeft: 4,
                  color: '#4A4A4A',
                }}>
                Copy
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <TextInputComponent
          head="Name"
          value={userData.name}
          // setValue={setName}
          editable={false}
        />

        <TextInputComponent
          head="Email"
          // input={'Enter Your Email'}
          value={userData.details.email}
          editable={false}
        />
        <TextInputComponent
          head="Bio"
          value={userData.bio}
          editable={false}
          multiline
          style={styles.bioContainer}
        />
      </ScrollView>
    </Header>
  );
};

const styles = StyleSheet.create({
  editIcon: {
    width: calculateWidth(10),
    height: calculateHeight(5),
    objectFit: 'contain',
    alignSelf: 'flex-end',
    bottom: calculateHeight(5),
  },
  bioContainer: {
    height: undefined,
    textAlignVertical: 'top',
    paddingBottom: Platform.OS == 'ios' ? calculateHeight(1.5) : undefined,
    paddingTop: Platform.OS == 'ios' ? calculateHeight(1.5) : undefined,
  },
});

export default EditProfile;
