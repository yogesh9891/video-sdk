import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Platform,
} from 'react-native';
import Header from '../../components/Header';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import Button from '../../components/Button';
import FONTS from '../../constants/Fonts';
import {ENDPOINTS, _get, _post} from '../../constants/Networking';
import ErrorToast from '../../components/ErrorToast';
import {calculateHeight, calculateWidth} from '../../constants/Dimensions';
import FastImage from 'react-native-fast-image';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import ImageCropPicker from 'react-native-image-crop-picker';
import Toast from 'react-native-toast-message';
import ImageView from 'react-native-image-viewing';
import { useAnalytics } from '../../hooks/useAnalytics';
import { API_URL } from '../../utils/constants';
import { requestPermissions } from '../../utils/request-permissions';
import { useSelector } from 'react-redux';




const GalleryPage = ({navigation}) => {
  const {logEvent} = useAnalytics('GalleryPage');
  const id = useSelector(state => state.user.user._id)
  const [onpressevent, setOnpressevent] = useState(true);
  const [data, setData] = useState(['']);
  const [loading, setLoading] = useState(false);
  const [imageView, setImageView] = useState([]);

  const checkPermission = async () => {
    await requestPermissions();
  }

  useEffect(() => {
    checkPermission();
    setLoading(true);
    fetchGalleryData();
  }, [onpressevent]);

  const handleImageSelection = async () => {
    try {
      const image = await ImageCropPicker.openPicker({
        cropping: true,
        mediaType: 'photo',
        multiple: true,
      });
      image.length == 1 && await ImageCropPicker.openCropper({path: image[0].path})
      setLoading(true);
      const imageArray = image.map(element => {
        return {name: element.mime, type: element.mime, uri: element.path};
      });
      if (data.length == 1) {
        if (imageArray.length >= 3 && imageArray.length < 11)
          uploadImage(imageArray);
        else {
          setLoading(false);
          ErrorToast(
            'User should upload atleast 3 photos and maximum 10 photos, for approval from admin.',
          );
        }
      } else uploadImage(imageArray);
    } catch (error) {
      setLoading(false);
      ErrorToast(error);
      checkPermission();
    }
  };

  const uploadImage = async (imageArray) => {
    setLoading(true);
    const url = API_URL + ENDPOINTS.mainStack.addImage;
    const _payload = new FormData();
    _payload.append('galleryType', onpressevent ? 'profile' : 'live');
    imageArray.map(element => {
      _payload.append('images', element);
    });
    console.log("Gallery _payload",_payload)
    try {
      const response = await _post(url, _payload, {
        'Content-Type': 'multipart/form-data',
      });
      console.log("gallery log==",response)
      if (response && response.code === 200) {
        console.log("here")
        await fetchGalleryData();
        Toast.show({type: 'success', text1: 'Images added.'});
      } else {
        ErrorToast('Failed to upload images');
      }
    } catch (error) {
      console.error('Error uploading images:', error);
      ErrorToast(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchGalleryData = async () => {
    setLoading(true);
    try {
      const query = '?galleryType=' + (onpressevent ? 'profile' : 'live') + '&consultantId=' + id;
      const url = API_URL + ENDPOINTS.mainStack.gallery + query;
      const response = await _get(url);
      console.log("Gallery",response)
      if (response && response.result && response.result.list) {
        const imageArray = response.result.list.map((element) => element.imageUrl);
        setData(['', ...imageArray]);
      } else {
        setData(['']);
        console.log('No gallery data found');
      }
    } catch (error) {
      console.error('Error fetching gallery:', error);
      ErrorToast(error);
      setData(['']);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Header heading="Gallery" elevation backType="home">
      {/* <View style={{flex: 1}}> */}
      <View style={{flexDirection: 'row', alignItems: 'center'}}>
        <TouchableOpacity
          onPress={() => {
            setOnpressevent(true);
          }}
          style={{
            paddingVertical:
              Platform.OS == 'android'
                ? calculateHeight(1)
                : calculateHeight(1.5),
            paddingLeft: responsiveWidth(11),
            paddingRight: responsiveWidth(11),
            flex: 1,
            backgroundColor: onpressevent ? '#D9D9D9' : undefined,
          }}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              color: '#000',
              fontSize: responsiveFontSize(2),
            }}>
            Profile Gallery
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            setOnpressevent(false);
          }}
          style={{
            paddingVertical:
              Platform.OS == 'android'
                ? calculateHeight(1)
                : calculateHeight(1.5),
            paddingLeft: responsiveWidth(12),
            paddingRight: responsiveWidth(9),
            flex: 1,
            backgroundColor: !onpressevent ? '#D9D9D9' : undefined,
          }}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              color: '#000',
              fontSize: responsiveFontSize(2),
            }}>
            Live Event
          </Text>
        </TouchableOpacity>
      </View>
      {/* </View> */}

      {loading ? (
        <ActivityIndicator color="#CD2F38" style={{flex: 1}} />
      ) : (
        <FlatList
          data={data}
          style={styles.listContainer}
          numColumns={2}
          showsVerticalScrollIndicator={false}
          columnWrapperStyle={{marginHorizontal: calculateWidth(3)}}
          ListHeaderComponent={
            <View
              style={{
                marginTop: responsiveHeight(1.5),
                marginLeft: responsiveWidth(7),
                marginRight: responsiveWidth(8),
                alignItems: 'center',
              }}>
              <Text
                style={{
                  color: '#4A4A4A80',
                  fontSize: responsiveFontSize(1.8),
                  fontFamily: FONTS.FONT_REGULAR,
                  textAlign: 'center',
                }}>
                Admin takes upto 7 days to approve the image{'\n'}Your image
                shall be visible to customers when you enable at least 3 images
              </Text>
            </View>
          }
          renderItem={element => {
            const item = element.item;
            const index = element.index;
            if (index == 0)
              return (
                <Pressable
                  style={styles.addImageContainer}
                  onPress={handleImageSelection}>
                  <MaterialCommunityIcons name="camera" style={styles.icon} />
                  <Text style={styles.addImageText}>Add Images</Text>
                </Pressable>
              );
            else
              return (
                <Pressable onPress={() => setImageView([{uri: item}])}>
                  <FastImage
                    key={index}
                    source={{uri: item}}
                    resizeMode={FastImage.resizeMode.cover}
                    style={styles.imageContainer}
                  />
                </Pressable>
              );
          }}
        />
      )}

      <View style={{flexDirection: 'row', marginTop: calculateHeight(1)}}>
        <Button
          value="Cancel"
          textColor="#4A4A4A"
          containerStyle={{
            backgroundColor: '#E2E2E2',
            marginLeft: 25,
            marginRight: 7,
            flex: 1,
          }}
          onPress={navigation.goBack}
        />
        <Button
          value="Save"
          textColor="#FFF"
          containerStyle={{marginLeft: 7, marginRight: 25, flex: 1}}
          onPress={navigation.goBack}
        />
      </View>
      <ImageView
        visible={imageView.length > 0}
        images={imageView}
        imageIndex={0}
        onRequestClose={() => setImageView([])}
      />
    </Header>
  );
};

const styles = StyleSheet.create({
  listContainer: {
    width: calculateWidth(100),
    height: calculateHeight(62),
    // paddingTop: calculateHeight(10),
  },
  addImageContainer: {
    width: calculateWidth(43),
    height: calculateHeight(17),
    borderRadius: 10,
    marginVertical: calculateHeight(1.5),
    backgroundColor: '#808080',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: calculateWidth(2),
  },
  icon: {
    color: '#fff',
    fontSize: 40,
  },
  addImageText: {
    color: '#fff',
    fontSize: 18,
  },
  imageContainer: {
    width: calculateWidth(43),
    height: calculateHeight(17),
    borderRadius: 10,
    marginVertical: calculateHeight(1.5),
    marginHorizontal: calculateWidth(2),
  },
});

export default GalleryPage;
