import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import ImagePicker, {Options} from 'react-native-image-crop-picker';
import ErrorToast from './ErrorToast';

type props = {
  modalSwitch: () => void;
  mutateImage: (image: string) => void;
};

const imagePickerConfig: Options = {
  cropping: false,
  multiple: false,
  mediaType: 'photo',
};

const ImageSourceModal = ({modalSwitch, mutateImage}: props) => {
  const handleImagePicker = async (source: 'camera' | 'gallery') => {
    modalSwitch();
    try {
      var image;
      if (source == 'camera')
        image = (await ImagePicker.openCamera(imagePickerConfig)).path;
      else image = (await ImagePicker.openPicker(imagePickerConfig)).path;
      mutateImage(image);
    } catch (error) {}
  };

  const data = [
    {
      icon: 'camera-outline',
      value: 'Camera',
      clickHandler: () => handleImagePicker('camera'),
    },
    {
      icon: 'file-image-outline',
      value: 'Gallery',
      clickHandler: () => handleImagePicker('gallery'),
    },
  ];

  return (
    <Pressable style={styles.container} onPress={modalSwitch}>
      <View style={styles.modalContainer}>
        <Text style={styles.modalHeading}>Choose from:</Text>
        {data.map((element, index) => {
          const icon = element.icon;
          const value = element.value;
          const clickHandler = element.clickHandler;
          return (
            <View key={index} style={styles.itemContainer}>
              <MaterialCommunityIcons name={icon} style={styles.modalIcon} />
              <Pressable onPress={clickHandler} style={{flex: 1}}>
                <Text style={styles.modalText}>{value}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    width: calculateWidth(100),
    height: calculateHeight(100),
    backgroundColor: '#000',
    opacity: 0.8,
    position: 'absolute',
    paddingTop: calculateHeight(35),
    paddingHorizontal: '8%',
  },
  modalContainer: {
    backgroundColor: '#fff',
    paddingVertical: calculateHeight(2),
    paddingHorizontal: '3%',
    borderRadius: 5,
  },
  modalHeading: {
    color: '#000',
    fontSize: 15,
    marginBottom: calculateHeight(1),
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalIcon: {
    color: '#000',
    fontSize: 20,
  },
  modalText: {
    color: '#000',
    fontWeight: '500',
    fontSize: 16,
    marginLeft: calculateWidth(2),
    marginVertical: calculateHeight(0.8),
  },
});

export default ImageSourceModal;
