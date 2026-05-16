import React, { useState } from "react";
import {
  Image,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Fonts from "../../constants/Fonts";
import COLORS from "../../constants/Colors";
import IMAGES from "../../constants/Images";

const UploadMedia = (props) => {
//   const [modalVisible, setModalVisible] = useState(false);

  return (
    <View style={{ }}>
      <Modal
        animationType="slide"
        transparent={true}
        // style={{backgroundColor:'#0A0A0A'}}
        visible={props?.modalVisible}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "#00000070",
          }}
        >
          <View
            style={{
              paddingTop: 20,
              borderRadius: 10,
              marginHorizontal: 16,
              // alignItems: 'center',
              marginBottom: 20,
            }}
          >
            <View
              style={{
                paddingHorizontal: 20,
                backgroundColor: "#FFFFFF",
                borderRadius: 16,
              }}
            >
            {!props?.cameraOptions &&
            <>
              <TouchableOpacity
                onPress={()=>{
                  // props?.setModalVisible(false)
                  props.onPressCamera();
                  }}
                style={{flexDirection:'row', paddingVertical:19,alignItems:'center'}}
                // onPress={() => {
                //   props?.setModalVisible(false);
                // }}
              >
                <Image resizeMode="contain" style={{width:17,height:15,marginRight:10,tintColor:COLORS.PRIMARY_COLOR}}  source={IMAGES.CAMERA_UPLOAD_ICON}/>
                <Text
                  style={{
                    fontFamily: Fonts.FONT_REGULAR,
                    fontSize: 16,
                    color: "#1F2428",
                    // marginVertical: 19,
                  }}
                >
                  Click Picture
                </Text>
              </TouchableOpacity>
              <Image
                style={{ height: 1, width: "100%" }}
                source={require("../../assets/icons/DividerLine.png")}
              />
              </>}
              <TouchableOpacity  style={{flexDirection:'row', paddingVertical:19,alignItems:'center'}}
                onPress={() => {
                  // props?.setModalVisible(false);
                  props?.onPress?.()
                }}
              >
              <Image resizeMode="contain" style={{width:19,height:19,marginRight:8,tintColor:COLORS.PRIMARY_COLOR}} source={require('../../assets/icons/uploadImageIcon.png')}/>
                <Text
                  style={{
                    fontFamily: Fonts.FONT_REGULAR,
                    fontSize: 16,
                    color: "#1F2428",
                    // marginVertical: 19,
                  }}
                >
                  Upload Picture
                </Text>
              </TouchableOpacity>
              <Image
                style={{ height: 1, width: "100%" }}
                source={require("../../assets/icons/DividerLine.png")}
              />
              {props?.onPressDocument&&
              <TouchableOpacity  style={{flexDirection:'row', paddingVertical:19,alignItems:'center'}}
                onPress={() => {
                  // props?.setModalVisible(false);
                  props?.onPressDocument?.()
                }}
              >
              <Image resizeMode="contain" style={{width:17,height:15,marginRight:10,tintColor:COLORS.PRIMARY_COLOR}} source={require('../../assets/icons/documentUploadIcon.png')}/>
                <Text
                  style={{
                    fontFamily: Fonts.FONT_REGULAR,
                    fontSize: 16,
                    color: "#1F2428",
                    // marginVertical: 19,
                  }}
                >
                  Upload Document
                </Text>
              </TouchableOpacity>}
            </View>

            <View
              style={{
                
              }}
            >
              <TouchableOpacity
                style={{ paddingHorizontal: 20,
                backgroundColor: "#FFFFFF",
                borderRadius: 16,
                paddingVertical: 13,
                marginTop: 10,alignItems: "center" }}
                onPress={() => {
                  props?.setModalVisible(false);
                }}
              >
                <Text
                  style={{
                    fontFamily: Fonts.FONT_BOLD,
                    fontSize: 16,
                    color: COLORS.PRIMARY_COLOR,
                  }}
                >
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default UploadMedia;
