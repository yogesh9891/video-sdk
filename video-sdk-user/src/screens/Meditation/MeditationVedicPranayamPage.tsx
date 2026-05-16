import {
  View,
  Text,
  StatusBar,
  StyleSheet,
  Platform,
  Dimensions,
  Image,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ActivityIndicator,
  ScrollView,
  ImageBackground,
  Modal,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import FONTS from '../../constants/Fonts';
import IMAGES from '../../constants/Images';
import { getMasterList } from './MeditationAPI';
import { showLog } from '../../utils/functions/commons';
import YoutubeIFrame from '../../components/YoutubeIframe/YoutubeIFrame';
import { useAnalytics } from '../../hooks/useAnalytics';
import CommonHeader from '../../components/commonHeader';
import { _appScreens } from '../_names';



const MeditationVedicPranayamPage = ({ navigation }: { navigation: any }) => {
  const { logEvent } = useAnalytics("Vedic Pranayam");
  const extra = StatusBar.currentHeight || 0;
  const [onpressevent, setOnpressevent] = useState(true);
  const [vedicPranayamData, setVedicPranayamData] = useState({});
  const [fullScreen, setFullScreen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const videoRef = useRef(null);
  const [seekValue, setSeekValue] = useState(0);
  const [load, setLoad] = useState(true);
  const [modalcallYT, setmodalcallYT] = useState(false);

  const onProgress = data => {
    showLog('cndjncjdsncjdsncjdnc', data);
    setCurrentTime(data.currentTime);
    setDuration(data?.seekableDuration);
    if (data.currentTime === data?.seekableDuration) {
      setCurrentTime(0);
      videoRef.current.seek(0, 0);
      setPaused(true);
    }
  };


  const onSeek = time => {
    videoRef?.current?.seek(parseInt(time));
    setCurrentTime(parseInt(time));
    // setSeekValue(parseFloat(time));
  };

  useEffect(() => {
    const getVedicPranayamData = () => {
      getMasterList()
        .then(data => {
          showLog('jnsjncjdsnc', JSON.stringify(data));
          if (data?.success) {
            showLog('data?.result?.categoryList', data?.result?.vedicPranayam);
            setVedicPranayamData(data?.result?.vedicPranayam);
          }
        })
        .catch(error => {
          showLog(error);
        });
    };
    getVedicPranayamData();
  }, []);
  const [show, setShow] = useState(true);
  // const [timeoutId, setTimeoutId] = useState(null);
  const [loading, setloading] = useState(false);
  const [timeoutId, setTimeoutId] = useState(null);
  useEffect(() => {
    // let id;
    if (show) {
      const id = setTimeout(() => {
        setShow(false);
      }, 5000);
      setTimeoutId(id);
    } else {
      clearTimeout(timeoutId);
    }
    return () => {
      clearTimeout(timeoutId);
    };
  }, [show]);

  return (
    <>
      <CommonHeader
        title={'Vedic Pranayam'}
        navigation={navigation}
        onPressBack={() => navigation.navigate(_appScreens.meditationHomePage)}
      />
      <Modal animationType="slide" transparent={true} visible={modalcallYT}>
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            backgroundColor: '#4A4A4A30',
          }}>
          <View style={styles.modalViewYT}>
            <View style={{ paddingTop: 10 }}>
              <TouchableOpacity
                style={{ alignItems: 'flex-end', marginRight: 15, marginBottom: 5 }}
                onPress={() => {
                  setmodalcallYT(false);
                }}>
                <Image
                  source={IMAGES.CLOSE_ICON}
                  style={{ width: 19, height: 19 }} tintColor={'white'}
                />
              </TouchableOpacity>
              <YoutubeIFrame
                youtubelink={'https://youtu.be/Fx9sK8gmKG0'}
              />
            </View>
          </View>
        </View>

      </Modal>

      <View style={{ height: 194 }}>
        <TouchableWithoutFeedback onPress={() => { setmodalcallYT(true) }}>
          <View style={{ position: 'relative', height: 250 }}>
            <View style={{ borderWidth: 0.5, borderColor: '#4A4A4A', borderRadius: 10, marginHorizontal: 10,marginVertical:10 }}>
              <ImageBackground source={{ uri: 'https://firebasestorage.googleapis.com/v0/b/occult-science-vedicmeet.appspot.com/o/apps%2FVedic%20Pranayam.webp?alt=media' }} style={{ height: 193, alignItems: 'center', justifyContent: 'center' }} resizeMode='cover' imageStyle={{ borderRadius: 10 }}>
                <View>
                  <Image source={IMAGES.CURRENTLY_PLAY_ICON} style={{ height: 60, width: 60 }} tintColor={'#FFF'} resizeMode='contain' />
                </View>
              </ImageBackground>
            </View>

          </View>
        </TouchableWithoutFeedback>
      </View>

      {!fullScreen && Platform.OS === 'android' ? (
        <View style={{ flex: 1 }}>
          <View style={{ marginHorizontal: 16, marginTop: 12, flex: 1 }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 20,
                color: '#4A4A4A',
              }}>
              {'Vedic Pranayam'}
            </Text>

            <View
              style={{
                borderWidth: 0.5,
                borderColor: 'rgba(74, 74, 74, 0.50)',
                marginTop: 10,
              }}></View>



            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ marginTop: 10 }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: '#4A4A4A',
                }}>
                {`Pranayam is a part of Sandhya or Evening Worship. Pranayam is a part of Sandhya or Evening Worship. Before understanding pranayam, let’s understand what Sandhya is and how to do it because pranayam is an important part of Sandhya. 
For people belonging to the twice-born classes, Sandhya is a very important ritual. Without it, they cannot properly perform other worship rituals. So, it is essential for them to do Sandhya.

According to Nityakram Pooja Prakash

To understand Pranayam, let's first understand what Sandhya is and how to do it, as Pranayama is an important part of Sandhya or Evening Worship.

Benefits of Pranayam

Pranayam purifies the mind and body. It burns internal impurities like fire purifies metals extracted from mountains. Regular practice of Pranayama makes a person radiant and healthy, and it is essential for achieving long life and spiritual progress.

The proper intake and regulation of breath ensure that oxygen reaches every part of the lungs, thus purifying the blood and distributing nutrients throughout the body. Regular Pranayama practice can even improve one's beauty and health significantly.

Pranayam, when practiced correctly, helps in burning internal impurities and achieving mental and physical well-being. It also aids in attaining spiritual growth and long life. Even if one cannot perform the complete Sandhya ritual, a brief practice of Pranayam with Gayatri mantra can fulfill the requirement.`}
              </Text>
            </ScrollView>

            {/* </SafeAreaView> */}
          </View>

        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <View style={{ marginHorizontal: 16, marginTop: 12, flex: 1 }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                fontSize: 20,
                color: '#4A4A4A',
              }}>
              {vedicPranayamData?.title}
            </Text>

            <View
              style={{
                borderWidth: 0.5,
                borderColor: 'rgba(74, 74, 74, 0.50)',
                marginTop: 10,
              }}></View>

            <Text
              style={{
                fontFamily: FONTS.FONT_MEDIUM,
                fontSize: 16,
                color: '#4A4A4A',
                marginTop: 12,
              }}>
              Description
            </Text>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ marginTop: 10, marginBottom: 10 }}>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: '#4A4A4A',
                }}>
                {vedicPranayamData?.description}
              </Text>
            </ScrollView>

            {/* </SafeAreaView> */}
          </View>

        </View>
      )}
      {/* </SafeAreaView> */}
    </>
  );
};

export default MeditationVedicPranayamPage;

const styles = StyleSheet.create({
  sliderContainer: {
    flex: 1,
    alignItems: 'stretch',
    justifyContent: 'center',
    marginHorizontal: 20,
  },
  modalView: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    height: Platform.OS === "android" ? 280 : 285,
    width: '90%'

  },
  modalViewYT: {
    backgroundColor: '#4A4A4A30',
    // borderRadius: 16,
    height: 260,

  },
});
