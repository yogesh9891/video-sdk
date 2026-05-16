import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import FastImage from 'react-native-fast-image';
import IonIcons from 'react-native-vector-icons/Ionicons';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

type props = {
  title?: string;
  thumbnail: string;
  enableIFrame: () => void;
};

const IFrameThumbnail = ({title, thumbnail, enableIFrame}: props) => {
  return (
    <View style={styles.container}>
      <Pressable style={styles.preview} onPress={enableIFrame}>
        <FastImage source={{uri: thumbnail}} style={styles.thumbnail} />
        <View style={styles.thumbnailOverlay}>
          <IonIcons name="play" style={styles.thumbnailIcon} />
        </View>
      </Pressable>
      {title && (
        <View style={styles.titleContainer}>
          <MaterialCommunityIcons
            name="play-circle-outline"
            style={styles.titleIcon}
          />
          <Text style={styles.titleText} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: calculateWidth(47),
    marginVertical: calculateHeight(1.5),
    marginHorizontal: calculateWidth(1),
  },
  preview: {
    width: calculateWidth(45),
    height: calculateHeight(15),
    marginHorizontal: '1.5%',
  },
  thumbnail: {
    flex: 1,
    backgroundColor: '#000',
    opacity: 0.5,
    justifyContent: 'center',
    borderRadius: 10,
  },
  thumbnailOverlay: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
    opacity: 0.5,
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  thumbnailIcon: {
    color: '#fff',
    fontSize: 30,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: calculateWidth(1),
  },
  titleIcon: {
    fontSize: 20,
    color: '#4A4A4A',
    marginRight: calculateWidth(1),
    marginTop: calculateHeight(0.5),
  },
  titleText: {
    color: '#4A4A4A',
    marginTop: calculateHeight(0.5),
    width: calculateWidth(35),
  },
});

export default IFrameThumbnail;
