import {
    View,
    Text,
    StyleSheet,
    ImageBackground,
    Platform,
    TouchableOpacity,
    KeyboardAvoidingView,
  } from "react-native";
  import React, { Children, useEffect,useState } from "react";
  import {
    check,
    request,
    PERMISSIONS,
    RESULTS,
    openSettings,
  } from "react-native-permissions";
  import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import FONTS from "../../constants/Fonts";
import COLORS from "../../constants/Colors";
import UploadMedia from "../MenuModal/UploadMedia";
import MenuModal from "../MenuModal/MenuModal";
 import { showLog } from "../../utils/functions/commons";
 import DocumentPicker from 'react-native-document-picker';
  
  const CameraHeader = (props) => {
    const [cameraPermission, setCameraPermission] = React.useState(
      RESULTS.DENIED
    );
    const [libraryPermission,setLibraryPermission]=useState(RESULTS.DENIED);
    const [isModalVisible, setIsModalVisible] = React.useState(false);
    const [isModalVisible2, setIsModalVisible2] = React.useState(false);
    useEffect(() => {
      checkCameraPermission();
      checkLibraryPermission();
    }, []);
    const checkCameraPermission = async () => {
      if (Platform.OS === 'ios') {
        check(PERMISSIONS.IOS.CAMERA)
          .then((result) => {
            switch (result) {
              case RESULTS.UNAVAILABLE:
                showLog(
                  "This feature is not available (on this device / in this context)"
                );
                setCameraPermission(result);
                break;
              case RESULTS.DENIED:
                showLog(
                  "The permission has not been requested / is denied but requestable"
                );
                setCameraPermission(result);
                break;
              case RESULTS.GRANTED:
                showLog("The permission is granted");
                setCameraPermission(result);
                break;
              case RESULTS.BLOCKED:
                showLog("The permission is denied and not requestable anymore");
                setCameraPermission(result);
                break;
            }
          })
          .catch((error) => {
            showLog(error);
          });
      } else {
        check(PERMISSIONS.ANDROID.CAMERA)
          .then((result) => {
            switch (result) {
              case RESULTS.UNAVAILABLE:
                showLog(
                  "This feature is not available (on this device / in this context)"
                );
                setCameraPermission(result);
                break;
              case RESULTS.DENIED:
                showLog(
                  "The permission has not been requested / is denied but requestable"
                );
                setCameraPermission(result);
                break;
              case RESULTS.GRANTED:
                showLog("The permission is granted");
                setCameraPermission(result);
                break;
              case RESULTS.BLOCKED:
                showLog("The permission is denied and not requestable anymore");
                setCameraPermission(result);
                break;
            }
          })
          .catch((error) => {
            showLog(error);
          });
      }
    };
    const checkLibraryPermission = async () => {
      if (Platform.OS === "ios") {
        check(PERMISSIONS.IOS.PHOTO_LIBRARY)
          .then((result) => {
            switch (result) {
              case RESULTS.UNAVAILABLE:
                // //showLog(
                //   "This feature is not available (on this device / in this context)"
                // );
                setLibraryPermission(result);
                break;
              case RESULTS.DENIED:
                // //showLog(
                //   "The permission has not been requested / is denied but requestable"
                // );
                setLibraryPermission(result);
                break;
              case RESULTS.GRANTED:
                //showLog("The permission is granted");
                setLibraryPermission(result);
                break;
              case RESULTS.BLOCKED:
                // //showLog(
                //   "The permission is denied and not requestable anymore"
                // );
                setLibraryPermission(result);
                break;
            }
          })
          .catch((error) => {
            //showLog(error);
          });
      } else {
        check(
          Platform.Version < 33
            ? PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE
            : PERMISSIONS.ANDROID.READ_MEDIA_IMAGES
        )
          .then((result) => {
            switch (result) {
              case RESULTS.UNAVAILABLE:
                // //showLog(
                //   "This feature is not available (on this device / in this context)"
                // );
                setLibraryPermission(result);
                break;
              case RESULTS.DENIED:
                // //showLog(
                //   "The permission has not been requested / is denied but requestable"
                // );
                setLibraryPermission(result);
                break;
              case RESULTS.GRANTED:
                //showLog("The permission is granted");
                setLibraryPermission(result);
                break;
              case RESULTS.BLOCKED:
                // //showLog(
                //   "The permission is denied and not requestable anymore"
                // );
                setLibraryPermission(result);
                break;
            }
          })
          .catch((error) => {
            //showLog(error);
          });
      }
    };
    const requestCameraPermission = async () => {
      if (Platform.OS === 'ios') {
        if (cameraPermission === RESULTS.DENIED) {
          request(PERMISSIONS.IOS.CAMERA)
            .then((result) => {
              if (result === RESULTS.GRANTED) {
                setCameraPermission(RESULTS.GRANTED);
                chooseImageUploader('camera');
              } else if (result === RESULTS.BLOCKED) {
                setIsModalVisible(true);
              } else {
                setCameraPermission(result);
              }
            })
            .catch((error) => {
              showLog(error);
            });
        } else if (cameraPermission === RESULTS.BLOCKED) {
          setTimeout(() => {
            setIsModalVisible(true);
          }, 100);
        } else if (cameraPermission === RESULTS.GRANTED) {
          chooseImageUploader('camera');
        }
      } else {
        if (cameraPermission === RESULTS.DENIED) {
          request(PERMISSIONS.ANDROID.CAMERA)
            .then((result) => {
              if (result === RESULTS.GRANTED) {
                setCameraPermission(RESULTS.GRANTED);
                chooseImageUploader('camera');
              } else if (result === RESULTS.BLOCKED) {
                setIsModalVisible(true);
              } else {
                setCameraPermission(result);
              }
            })
            .catch((error) => {
              showLog(error);
            });
        } else if (cameraPermission === RESULTS.BLOCKED) {
          setTimeout(() => {
            setIsModalVisible(true);
          }, 100);
        } else if (cameraPermission === RESULTS.GRANTED) {
          chooseImageUploader('camera');
        }
      }
    };
    const requestLibraryPermission = async () => {
      if (Platform.OS === "ios") {
        if (libraryPermission === RESULTS.DENIED) {
          request(PERMISSIONS.IOS.PHOTO_LIBRARY)
            .then((result) => {
              if (result === RESULTS.GRANTED) {
                setLibraryPermission(RESULTS.GRANTED);
                // pickImage();
                chooseImageUploader();
              } else if (result === RESULTS.BLOCKED) {
                setIsModalVisible2(true);
              } else {
                setLibraryPermission(result);
              }
            })
            .catch((error) => {
              //showLog(error);
            });
        } else if (libraryPermission === RESULTS.BLOCKED) {
          setTimeout(() => {
            setIsModalVisible2(true);
          }, 100);
        } else if (libraryPermission === RESULTS.GRANTED) {
          // setLibraryPermission("camera");
          // pickImage();
          chooseImageUploader();
        }
      } else {
        //showLog("kkkkkkkkk",libraryPermission)
        if (libraryPermission === RESULTS.DENIED) {
          request(
            Platform.Version < 33
              ? PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE
              : PERMISSIONS.ANDROID.READ_MEDIA_IMAGES
          )
            .then((result) => {
              if (result === RESULTS.GRANTED) {
                setLibraryPermission(RESULTS.GRANTED);
                // pickImage();
                chooseImageUploader();
              } else if (result === RESULTS.BLOCKED) {
                setIsModalVisible2(true);
              } else {
                setLibraryPermission(result);
              }
            })
            .catch((error) => {
              //showLog(error);
            });
        } else if (libraryPermission === RESULTS.BLOCKED) {
          setTimeout(() => {
            setIsModalVisible2(true);
            //   setIsModalVisible(true);
          }, 100);
        } else if (libraryPermission === RESULTS.GRANTED) {
          // pickImage();
          chooseImageUploader();
        }
      }
    };
    const selectCameraImage = async (type) => {
      let options = {
        mediaType: "photo",
        quality: 1,
      };
      launchCamera(options, (response) => {
        showLog("cnbcjsbncjdsncj",{response})
        if (response.didCancel) {
          return;
        } else {
          showLog({response})
          if (response?.assets) {
            let image = [response?.assets[0]];
            props?.setSelectedImage([...image]);
          }
  
  
        }
        props?.setMenu(false)

      });
    };
    const selectLibraryImage = async (type) => {
      let options = {
        mediaType: "photo",
        quality: 1,
      };
      launchImageLibrary(options, (response) => {
        if (response.didCancel) {
          return;
        } else {
          if (response?.assets) {
            let image = [response?.assets[0]];
            props?.setSelectedImage([...image]);
          }
  
  
        }
        props?.setMenu(false)
      });
    };
  
  
    const chooseImageUploader = (type) => {
      // imageSheetRef.current.close();
      if (type === "camera") {
        selectCameraImage();
      }else{
        selectLibraryImage()
      }
    };

    const pickDocument = async () => {
      try {
        const res = await DocumentPicker.pick({
          type: [DocumentPicker.types.pdf,DocumentPicker.types.images],
        });
        showLog("hxbchdbc",res)
        props?.setSelectedImage(res)
        props?.setMenu(false)

      } catch (err) {
        if (DocumentPicker.isCancel(err)) {
          // User cancelled the picker
          console.log('User cancelled the picker');
        } else {
          // Error occurred
          console.log('Error occurred: ', err);
        }
      }
    };
  
    return (
      <View style={[ ]}>
  
        
          <UploadMedia
            onPressCamera={requestCameraPermission}
            modalVisible={props?.menu}
            setModalVisible={props?.setMenu}
            onPress={requestLibraryPermission}
            onPressDocument={props?.document?pickDocument:undefined}
            cameraOptions={props?.cameraOption}
          />
        
        <MenuModal
          isModalVisible={isModalVisible}
          modalTitle={"Camera Permission"}
          modalMessage={
            "To Capture documents allow Vedic Meet access to your camera. Tap Ok > Permissions, and turn Camera on."
          }
          modalButtonName={"Ok"}
          onCancel={() => setIsModalVisible(false)}
          onPress={() => {
            setIsModalVisible(false);
            openSettings();
            // onClear();
          }}
        />
         <MenuModal
          isModalVisible={isModalVisible2}
          modalTitle={"Library Permission"}
          modalMessage={
            "To Upload photos allow Vedic Meet access to your library. Tap Ok > Permissions, and turn Photos on."
          }
          modalButtonName={"Ok"}
          onCancel={() => setIsModalVisible2(false)}
          onPress={() => {
            setIsModalVisible2(false);
            openSettings();
            // onClear();
          }}
        />
      </View>
    );
  };
  const styles = StyleSheet.create({
    container: {
      flex: 1,
    },
    mainContainer: {
      flex: 1,
    },
    backButtonImage: {
      height: 18,
      width: 16,
    },
    heading: {
      flexDirection: "row",
      alignItems: "center",
      //
    },
    headingText: {
      fontFamily: FONTS.FONT_MEDIUM,
      color: COLORS.PRIMARY_COLOR,
      fontSize: 24,
      marginLeft: 20,
    },
    mainHeading: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginRight: 15,
    },
    icons: {
      flexDirection: "row",
    },
    backIcon: {
      paddingLeft: 20,
      paddingVertical: 5,
      paddingHorizontal: 5,
    },
  });
  export default CameraHeader;
  