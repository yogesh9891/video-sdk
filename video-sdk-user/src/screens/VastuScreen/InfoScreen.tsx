import {
  View,
  Text,
  ImageBackground,
  Image,
  TouchableOpacity,
  ScrollView,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import React, {useState} from 'react';
import IMAGES from '../../constants/Images';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';
import MainButton from '../../components/ButtonComponent/MainButton';
import {responsiveWidth} from 'react-native-responsive-dimensions';
import {StyleSheet} from 'react-native';
import {Modal} from 'react-native';
import YoutubeIFrame from '../../components/YoutubeIframe/YoutubeIFrame';
import {showLog} from '../../utils/functions/commons';
import CustomHeader from '../../components/customHeader';
import { _appScreens } from '../_names';

const InfoScreen = ({navigation, route}: {navigation: any; route: any}) => {

  const [modalcall, setmodalcall] = useState(false);
  const [modalcallYT, setmodalcallYT] = useState(false);

  const data = route?.params?.data;
  const ytlinkInfo = route?.params?.ytlinkInfo;
  const thumbnail = route?.params?.thumbnail;
  // console.log("dddd===>",navigation?.goBack)

  return (
    <CustomHeader
      rightButton1={true}
      music={IMAGES.VASTU_INFO_ICON}
      musicIconStyle={{height: 20, width: 20}}
      onPressRightButton={() => {
        setmodalcall(true);
      }}
      commonHeading={'How to find the centre?'}
      navigation={navigation}
      tintColor={COLORS.WHITE}
      commonHeadingStyle={{color: COLORS.WHITE}}
      musictintcolor={COLORS.WHITE}
      notShowBackIcon
      style={{backgroundColor: COLORS.BLACK}}>
      <Modal animationType="slide" transparent={true} visible={modalcall}>
        <TouchableWithoutFeedback
          onPress={() => {
            setmodalcall(false);
          }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              backgroundColor: '#4A4A4A30',
            }}>
            <View style={styles.modalView}>
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexDirection: 'row',
                  marginHorizontal: 24,
                }}>
                <View />
                <Text
                  style={{
                    color: '#4A4A4A',
                    fontFamily: FONTS.FONT_MEDIUM,
                    fontSize: 16,
                    marginTop: 17,
                    marginLeft: responsiveWidth(4),
                    lineHeight: 19,
                  }}>
                  Disclaimer:
                </Text>
                <TouchableOpacity
                  style={{marginTop: 16}}
                  onPress={() => {
                    setmodalcall(false);
                  }}>
                  <Image
                    source={IMAGES.CLOSE_ICON}
                    style={{width: 18, height: 18}}
                  />
                </TouchableOpacity>
              </View>

              <View
                style={{height: 1, backgroundColor: '#4A4A4A80', marginTop: 10}}
              />

              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: COLORS.GRAY_29,
                  marginTop: 10,
                  marginHorizontal: 30,
                  lineHeight: 19,
                  marginBottom: 20,
                }}>
                The Vastu Compass feature in the Vedic Meet application is
                intended to provide a preliminary assessment of your home's
                Vastu. While the app can identify potential Vastu doshas, it is
                not a substitute for a consultation with a qualified Vastu
                expert. For a more comprehensive and accurate Vastu assessment,
                it is recommended to seek guidance from a professional Vastu
                consultant.
              </Text>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <Modal animationType="slide" transparent={true} visible={modalcallYT}>
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            backgroundColor: '#4A4A4A30',
          }}>
          <View style={styles.modalViewYT}>
            <View style={{paddingTop: 10}}>
              <TouchableOpacity
                style={{
                  alignItems: 'flex-end',
                  marginRight: 15,
                  marginBottom: 5,
                }}
                onPress={() => {
                  setmodalcallYT(false);
                }}>
                <Image
                  source={IMAGES.CLOSE_ICON}
                  style={{width: 19, height: 19}}
                  tintColor={'white'}
                />
              </TouchableOpacity>
              <YoutubeIFrame youtubelink={ytlinkInfo} />
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView style={{marginTop: 14}} showsVerticalScrollIndicator={false}>
        <View
          style={{
            borderWidth: 0.5,
            borderColor: '#4A4A4A',
            borderRadius: 10,
            height: 194,
            marginHorizontal: 17,
          }}>
          <TouchableOpacity
            onPress={() => {
              setmodalcallYT(true);
            }}>
            <ImageBackground
              source={{uri: thumbnail}}
              style={{
                height: 193,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              resizeMode="cover"
              imageStyle={{borderRadius: 10}}>
              <View>
                {/* <FontAwesome6 name='play' color={'#FFF'} style={{fontSize:45}}/> */}
                <Image
                  source={IMAGES.CURRENTLY_PLAY_ICON}
                  style={{height: 60, width: 60}}
                  tintColor={'#FFF'}
                  resizeMode="contain"
                />
              </View>
             
            </ImageBackground>
          </TouchableOpacity>
        </View>

        <View
          style={{
            marginTop: 14,
            backgroundColor: '#000',
            height: 36,
            justifyContent: 'center',
          }}>
          <Text
            style={{
              fontFamily: FONTS.FONT_MEDIUM,
              fontSize: 16,
              color: COLORS.WHITE,
              marginLeft: 17,
            }}>
            Finding the Center of Your Home
          </Text>
        </View>

        <View style={{marginTop: 8, marginHorizontal: 19}}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: COLORS.WHITE,
              lineHeight: 19,
              textAlign: 'left',
            }}>
            Determining the center of your home is crucial for accurate Vastu
            assessment using a Vastu compass or any other compass-based method.
            Here's a step-by-step guide to finding the center of your home:{' '}
            {'\n'} {'\n'}
            Locate the corners: Identify the four corners of your home, marking
            the points where walls intersect.{'\n'} {'\n'}
            Imagine a string: Imagine a long string attached to one corner of
            your home, extending to the opposite corner. {'\n'}
            Stretch the string: Visualize pulling the string taut, creating a
            diagonal line across the room. {'\n'}
            Repeat for another corner: Choose another corner and repeat the
            process, imagining a string extending diagonally from that corner to
            the opposite side. {'\n'}
            {'\n'}
            Observe the intersection: The point where the two imagined diagonal
            strings intersect represents the center of your home.
          </Text>
        </View>

        <View
          style={{
            marginHorizontal: 18,
            height: 124,
            backgroundColor: '#000',
            marginTop: 31,
          }}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: COLORS.WHITE,
              paddingHorizontal: 17,
              lineHeight: 19,
              paddingTop: 12,
              paddingBottom: 17,
            }}>
            Note:- This visual method doesn't require any mathematical
            calculations or geometrical concepts, making it accessible to
            everyone. Simply visualize the strings and their intersection to
            pinpoint the center of your home.
          </Text>
        </View>

        <View
          style={{
            marginTop: 14,
            backgroundColor: '#000',
            height: 36,
            justifyContent: 'center',
          }}>
          <Text
            style={{
              fontFamily: FONTS.FONT_MEDIUM,
              fontSize: 16,
              color: COLORS.WHITE,
              marginLeft: 17,
            }}>
            घर के क्रेन्द्र को ढूंढ़ने का आसान तरीका।
          </Text>
        </View>

        <View style={{marginTop: 30, marginHorizontal: 19}}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: COLORS.WHITE,
              lineHeight: 22,
              textAlign: 'left',
              marginBottom: 40,
            }}>
            कोनों पे निशान बनायें : घर के चारो कोनों पे, जहाँ दीवारें मिलती है
            वहाँ पे एक निशान बना लें । निशान किसी सफ़ेद रंग या ब्लैक मार्कर से
            करें। {'\n'} {'\n'}
            एक लम्बी डोरी (रस्सी )के बारे में सोचे : अब जो आपने निशान बनाये है,
            उसके अनुसार एक डोरी के बारे में सोचे जो दो कोनो को जोड़ता हो। {
              '\n'
            }{' '}
            {'\n'}
            अब सोचे हुए डोरी को ज़ोर ले कस के : अब आपको सोचे हुए डोरी को कसकर
            खींचना है और आप पाएंगे की कमरे में एक झुकी ही एक लाइन बन गयी है।{' '}
            {'\n'} {'\n'}
            अब दूसरी तरफ से दोहराएं: अब बाकि कोनों के लिए ऊपर दी गयी प्रक्रिया
            या process को दोहराएं। {'\n'} {'\n'}
            अब सबसे महत्वपूर्ण बात यह है की जब आप ध्यान से देखेंगे की सारी
            कल्पनात्मक तिरछी डोरियां एक बिन्दु में मिल रही है। वह बिन्दु ही आपके
            घर का केंद्र यानि center point है।
          </Text>
        </View>
      </ScrollView>
      {data == 'info' ? null : (
        <MainButton
          title={'Continue'}
          containerStyle={{
            marginHorizontal: 25,
            marginBottom: 12,
            marginTop: 10,
            borderRadius: 50,
            paddingVertical: 9,
          }}
          onPress={() => {
            navigation.navigate(_appScreens.compassScreen1, {
              data: data,
              ytlinkInfo: ytlinkInfo,
              thumbnail: thumbnail,
            });
          }}
        />
      )}
    </CustomHeader>
  );
};

export default InfoScreen;

const styles = StyleSheet.create({
  modalView: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    height: Platform.OS === 'android' ? 310 : 285,
    width: '90%',
  },
  modalViewYT: {
    backgroundColor: '#4A4A4A30',
    // borderRadius: 16,
    height: 260,
  },
});
