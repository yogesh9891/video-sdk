import React, { useState } from "react";
import {
  View,
  Modal,
  StyleSheet,
  TouchableWithoutFeedback,
} from "react-native";
import FastImage from "react-native-fast-image";
const ImagePreview = ({ imageUrl,onClose,localImage,openModal }) => {
  const [modalVisible, setModalVisible] = useState(true);
  const closeModal = () => {
    setModalVisible(false);
    onClose();
  };
// console.log("Video Urlll",videoUrl);
  return (
    <Modal
      animationType="slide"
      transparent={false}
      visible={openModal}
      onRequestClose={closeModal}
    >
    <TouchableWithoutFeedback onPress={onClose}>
      <View style={styles.container}>
        {/* Image preview */}
        {/* <TouchableWithoutFeedback onPress={()=>setPause(!pause)}>
        <Video
          source={{
            uri: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
          }}
          style={{ borderWidth: 1, height: 300, width: 300 }}
          paused={pause}
          fullscreen={true}
        />
        </TouchableWithoutFeedback> */}
        <View style={{width:'100%',height:600}}>
        <FastImage
            source={localImage||{uri:imageUrl}}
            style={{width:'100%',height:600}}
            resizeMode="contain"
        />
            </View>
        {/* Close button */}
     
      </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  closeButton: {
    position: "absolute",
    top: 40,
    right: 20,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    padding: 10,
    borderRadius: 5,
  },
  closeButtonText: {
    color: "white",
    fontSize: 16,
  },
  backgroundVideo: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
  },
});

export default ImagePreview;
