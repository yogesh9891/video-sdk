import React, { useState } from 'react';
import { View, Text, Button, Modal, TouchableOpacity, StyleSheet,Image } from 'react-native';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts'
import IMAGES from '../../constants/Images';
const DropdownMenu = ({list,value,setValue,modalVisible,setModalVisible}) => {
//   const [modalVisible, setModalVisible] = useState(false);
    const [selected,setSelected]=useState(value);
  const handleDropdownPress = () => {
    setModalVisible(true);
  };

  const handleOptionPress = (option) => {
    // Perform action based on selected option
    console.log('Selected option:', option);
    // return
    setSelected(option)
    setValue(option)
    // Close the dropdown
    setModalVisible(false);
  };

  return (
    <View style={styles.container}>
      {/* <Button title="Open Dropdown" onPress={handleDropdownPress} /> */}

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <View style={styles.modalContent}>
          {
            list?.map((item,index)=>{
                return(
                    <TouchableOpacity style={{ borderBottomWidth:0.8,
          borderColor:COLORS.GRAY_29,
          borderRadius:8,paddingVertical:10,alignItems:'center',flexDirection:'row'}} onPress={() => handleOptionPress(index)}>
          {
            selected===index?<Image
            source={IMAGES.SELECT_ICON}
            style={{width:16,height:10,marginHorizontal:10}}
            resizeMode='contain'
          />:
          <View  style={{width:16,height:10,marginHorizontal:10}}/>
          }
          
              <Text style={styles.optionText}>{item?.label}</Text>
            </TouchableOpacity>
                )
            })
          }
        
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    borderRadius: 14,
    elevation: 5,
    borderWidth:0.7,
    borderColor:"#E9E9E9",
    backgroundColor:COLORS.WHITE,
    width:'65%'
  },
  optionText: {
    fontFamily:FONTS.FONT_REGULAR,
          color:COLORS.GRAY_29,
          fontSize:18
  },
});

export default DropdownMenu;
