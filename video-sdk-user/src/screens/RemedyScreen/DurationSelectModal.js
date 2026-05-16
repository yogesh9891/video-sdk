import React, {useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Image,
} from 'react-native';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';
import Slider from '@react-native-community/slider';

export default function DurationSelectModal({
  isModalVisible,
  setIsModalVisible,
  setValue
}) {
  const [day,setDay]=useState(0);
//   
const handleSave=()=>{
    setValue(day);
    setIsModalVisible(false);
    setDay(0);
}

  return (
    <View style={styles.container}>
      <Modal animationType="slide" transparent={true} visible={isModalVisible}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={{fontSize:16,fontFamily:FONTS.FONT_REGULAR,color:COLORS.GRAY_29,marginLeft:21}}>Duration</Text>
            <View
                style={{borderBottomWidth:1,marginBottom:27,marginTop:12}}
            />
            <Text style={{fontSize:16,fontFamily:FONTS.FONT_REGULAR,color:COLORS.GRAY_29,textAlign:'center'}}>{day} days</Text>
            <Slider
                style={{width: '100%',  alignSelf: 'center',marginTop:26}}
                value={day}
                minimumValue={0}
                maximumValue={10}
                minimumTrackTintColor={'#46A7EE'}
                maximumTrackTintColor={'#4A4A4A'}
                thumbTintColor='#46A7EE'
                onSlidingComplete={(value)=>setDay(parseInt(value))}
            />
            <View style={{marginTop:46,flexDirection:'row',marginBottom:25,justifyContent:'flex-end'}}>
                <TouchableOpacity onPress={()=>setIsModalVisible(false)}>
                    <Text style={{color:'#46A7EE',fontSize:16,fontFamily:FONTS.FONT_REGULAR}}>Cancle</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleSave}>
                    <Text style={{color:'#46A7EE',fontSize:16,fontFamily:FONTS.FONT_REGULAR,marginLeft:30,marginRight:25}}>Save</Text>
                </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'black',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#00000070',
  },
  modalContent: {
    backgroundColor: '#F2F2F2',
    paddingTop: 10,
    borderRadius: 10,
    marginHorizontal: 30,
    // alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    // fontWeight: 'bold',
    fontFamily: FONTS.FONT_BOLD,
  },
  modalMessage: {
    marginVertical: 15,
    fontSize: 17,
    marginHorizontal: 10,
    fontFamily: FONTS.FONT_BOLD,
  },
  modalButton: {
    fontSize: 18,
    fontFamily: FONTS.FONT_REGULAR,
    color: '#ffffff',
    fontWeight: 'bold',
  },
});

// export default App;
