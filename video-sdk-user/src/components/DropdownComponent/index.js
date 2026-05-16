
import { View, Text, TouchableOpacity, FlatList, StyleSheet,Image } from "react-native";
import { Dropdown } from 'react-native-element-dropdown';
import React, { useState } from "react";
import Fonts from "../../constants/Fonts";
import COLORS from "../../constants/Colors";
import FONTS from "../../constants/Fonts";
import IMAGES from "../../constants/Images";
import DropdownMenu from "./DropdownMenu";
import { showLog } from "../../util/Utility";
// import LinearGradient from "react-native-linear-gradient";
const DropdownComponent = ({
    disable,
    dataNew,
    position,
    valueNew,
    setValueNew,
    placeholder,
    profileStyle,
    containerStyle,
    dropdownStyle,
    modalType,
    title
}) => {
  const [value, setValue] = useState(valueNew);
  const [isFocus, setIsFocus] = useState(false);
  const [visible,setVisible]=useState(false);
  const data = [
    { label: 'Astrology', value: 'Astrology' },
    { label: 'Vastu', value: 'Vastu' },
   
  ];
 
  return (
    <View style={[modalType?{}:(profileStyle ? styles.container1: styles.container,containerStyle)]}>

{!modalType? <Dropdown
        disable={disable}
        style={[styles.dropdown,profileStyle?{borderWidth:0,backgroundColor:COLORS.WHITE,paddingBottom:0,paddingTop:0,borderBottomWidth:1,borderRadius:0}:{borderWidth:1,backgroundColor:COLORS.BACKGROUND_COLOR,},dropdownStyle]}
        placeholderStyle={profileStyle ?styles.placeholderStyle1: styles.placeholderStyle}
        selectedTextStyle={profileStyle?styles.selectedTextStyle1:styles.selectedTextStyle}
        inputSearchStyle={styles.inputSearchStyle}
        iconStyle={profileStyle?styles.iconStyle1: styles.iconStyle}
        data={dataNew ? dataNew : data}
        dropdownPosition={position ? position : 'auto'}
        itemContainerStyle={{
          // marginTop:10
          borderBottomWidth:0.8,
          borderColor:COLORS.GRAY_29,
          borderRadius:8
        }}
        
        containerStyle={{
          marginTop:modalType?0:20,
          borderRadius:8,
          borderColor:'#00000054',
          backgroundColor:COLORS.WHITE,
          ...(modalType&&{width:'50%'}),
          alignSelf:'flex-end',
          marginRight:50
        }}
        itemTextStyle={{
          fontFamily:FONTS.FONT_REGULAR,
          color:COLORS.GRAY_29,
          fontSize:16
        }}
        maxHeight={300}
        labelField="label"
        valueField="value"
        placeholder={placeholder}
        searchPlaceholder="Search..."
        value={value||valueNew}
        onFocus={() => setIsFocus(true)}
        onBlur={() => setIsFocus(false)}
        onChange={item => {
          setIsFocus(false);
          setValueNew(item.value)
          if (setValue) {
            setValue(item.value);
          }
        }}

      />
      : 
      <View style={{marginTop: 25,marginBottom:12}}>
      
            <TouchableOpacity disabled={disable} onPress={()=>setVisible(true)} style={{flexDirection:'row',borderWidth:0.5,borderColor:'#4A4A4A63',flex:1,justifyContent:'space-between',paddingTop:13,paddingBottom:12,paddingLeft:19,paddingRight:20,borderRadius:10,backgroundColor:"#FFFFFF"}}>
              <Text style={styles.titleStyle}>{title}</Text>
              <View disabled={disable} onPress={()=>setVisible(true)} style={{flexDirection:'row',alignItems:'center'}}>
                <Text style={styles.valueStyle}>{valueNew}</Text>
                <View>
                <Image
                  source={IMAGES.ARROW_TOP_ICON}
                  style={{height:10,width:10,marginLeft:8}}
                  resizeMode='contain'
                />
                <Image
                  source={IMAGES.DOWN_ICON}
                  tintColor={'#7D7D7D'}
                  style={{height:10,width:10,marginLeft:8}}
                  resizeMode='contain'
                />
                </View>
              </View>

            </TouchableOpacity>
              {/* <Text style={styles.titleStyle}>Days</Text> */}
              {/* <DropdownComponent
                containerStyle={{backgroundColor: COLORS.WHITE}}
                modalType={true}
                dropdownStyle={{
                  backgroundColor: COLORS.WHITE,
                  borderColor:'#4A4A4A63',
                  borderWidth: 0.5,
                }}
                position={'top'}
                dataNew={daysList}
                valueNew={days}
                setValueNew={setDays}
                disable={isDelete}
              /> */}
              {/* <View style={[styles.textInputContainer,{marginTop:10}]}>
                  <Text style={[styles.titleStyle,{color:'#0000004A',fontSize:16,paddingVertical:11,}]}>Everyday</Text>
            </View> */}
            <DropdownMenu list={dataNew} value={valueNew} setValue={setValueNew} modalVisible={visible} setModalVisible={setVisible}/>
            </View>}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.BACKGROUND_COLOR,
    paddingTop: 8,
    //   borderWidth:1
  },
  dropdown: {
    // height: 60,
    borderColor: "#00000054",
    borderWidth:  1,
    borderRadius: 8,
    paddingRight: 16,
    backgroundColor: COLORS.BACKGROUND_COLOR,
    paddingTop:8,
    paddingBottom:7
    // alignItems:'center'
  },
  icon: {
    marginRight: 5,
  },
  label: {

    zIndex: 999,
    // paddingHorizontal: 8,
    fontSize: 16,
    fontFamily: Fonts.FONT_REGULAR,
    color: '#1F242890'
  },
  placeholderStyle: {
    fontSize: 16,
    fontFamily: Fonts.FONT_REGULAR,
    color: '#1F242890',
    paddingHorizontal:16
  },
  selectedTextStyle: {
    fontSize: 16,
    fontFamily: Fonts.FONT_REGULAR,
    color: '#1F2428',
    marginLeft: 24,
    // borderWidth:1,
    height: 22
  },
  iconStyle: {
    width: 25,
    height: 25,
    tintColor: '#1F2428',
    
  },
  inputSearchStyle: {
    height: 40,
    fontSize: 16,
  },
  disabledIconStyle: {
    width: 0,
    height: 0,
    tintColor: '#1F2428'
  },
  container1: {
    backgroundColor: COLORS.BACKGROUND_COLOR,
    borderBottomWidth:0.7,
    paddingBottom:0,
    borderBottomColor: "rgba(74, 74, 74, 0.50)",
    paddingLeft:1
},
label1: {
  zIndex: 999,
  fontSize: 16,
  fontFamily: 'SF-Pro-Display-Regular',
  color: '#4A4A4A',
  
},
placeholderStyle1: {
  fontSize: 16,
  fontFamily: 'SF-Pro-Display-Regular',
  color: 'rgba(74, 74, 74, 0.50)',
  paddingTop:0
  
},
selectedTextStyle1: {
  fontSize: 16,
  fontFamily: 'SF-Pro-Display-Regular',
  color: '#4A4A4A',
  paddingBottom:1,
  paddingTop:0
},
iconStyle1: {
  width: 30,
  height: 18,
  tintColor: '#4A4A4A',
  paddingTop:0,
  marginRight:-10,
},
titleStyle: {
  fontSize: 18,
  fontFamily: FONTS.FONT_REGULAR,
  color: COLORS.BLACK,
  fontWeight:'400'
},
valueStyle: {
  fontSize: 16,
  fontFamily: FONTS.FONT_REGULAR,
  color: "#7D7D7D",
},
});

export default DropdownComponent