import {View, Text, Platform,Image} from 'react-native';
import React, {useState} from 'react';
import {Dropdown} from 'react-native-element-dropdown';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';
import {StyleSheet} from 'react-native';
import {responsiveFontSize, responsiveWidth} from 'react-native-responsive-dimensions';
import {showLog} from '../../util/Utility';
import IMAGES from '../../constants/Images';

const DropdownConsult = ({disable: any,
    dataNew,
    position,
    valueNew,
    setValueNew,
    placeholder,
    profileStyle,
    containerStyle,
    dropdownStyle,
    modalType,
    title}:{
  disable: any,
  dataNew: any,
  position: any,
  valueNew: any,
  setValueNew: any,
  placeholder: any,
  profileStyle: any,
  containerStyle: any,
  dropdownStyle: any,
  modalType: any,
  title: any,
  setVisibleButton: any,
  
}
) => {
  const [value, setValue] = useState(valueNew);
  const [isFocus, setIsFocus] = useState(false);
  // const [visible, setVisible] = useState(false);
  const data = [
    {label: 'Male', value: 'Male'},
    {label: 'Female', value: 'Female'},
    {label: 'Non Binary', value: 'Non Binary'},
  ];
  // showLog(placeholder);

  return (
    <View>
      <Dropdown
        // disable={true}
        onFocus={true}
        renderRightIcon={()=>(isFocus)?<Image style={{height:6,width:11,marginRight:12,marginTop:3}} tintColor={'#4A4A4A'} source={IMAGES.UP_ARROW_ICON}/>:<Image style={{height:6,width:11,marginRight:12,marginTop:4}} tintColor={'#4A4A4A'} source={IMAGES.DOWN_ICON}/>}

        style={styles.dropdown}
        
        placeholderStyle={styles.placeholderStyle}
        selectedTextStyle={styles.selectedTextStyle}
        inputSearchStyle={styles.inputSearchStyle}
        iconStyle={styles.iconStyle}
        data={dataNew?dataNew:data}
        dropdownPosition={position ? position : 'auto'}
        itemContainerStyle={{
          // borderWidth: 0.8,
          
          // borderColor: COLORS.WHITE,
          // marginTop:-20
          //   borderRadius:20
          // padding:0
        }}
        containerStyle={{
          marginTop: 5,
          borderRadius: 12,
          
        }}
        itemTextStyle={{
          fontFamily: FONTS.FONT_REGULAR,
          color: COLORS.GRAY_29,
          fontSize: responsiveFontSize(1.6),
          
          // padding:0
        }}
        maxHeight={300}
        labelField="label"
        valueField="value"
        placeholder={placeholder}
        searchPlaceholder="Search..."
        value={value}
        onFocus={() => setIsFocus(true)}
        onBlur={() => setIsFocus(false)}
        onChange={item => {
          //   setIsFocus(false);
          setValueNew(item?.value)
          setValue(item.value);
        }}
        
      />
    </View>
  );
};

export default DropdownConsult;

const styles = StyleSheet.create({
  container: {
    
  },
  dropdown: {
    borderWidth: 0.8,
    borderColor: '#CECECE',
    borderRadius: 10,
    width: Platform.OS == 'android' ? responsiveWidth(28) : responsiveWidth(28),
    backgroundColor: '#FFF',
    marginLeft: 10,
    // paddingVertical:0,
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.10)',
        shadowOffset: {
          width: -1,
          height: 1,
        },
        shadowOpacity: 1,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  icon: {
    marginRight: 5,
  },
  label: {
    zIndex: 999,
    fontSize: responsiveFontSize(1.6),
    fontFamily: FONTS.FONT_REGULAR,
    color: '#4A4A4A',
    
  },
  placeholderStyle: {
    fontSize: responsiveFontSize(1.6),
    fontFamily: FONTS.FONT_REGULAR,
    color: '#4A4A4A',
    paddingLeft: 12,

  },
  selectedTextStyle: {
    fontSize: responsiveFontSize(1.6),
    fontFamily: FONTS.FONT_REGULAR,
    color: '#4A4A4A',
    marginLeft: 10,
  },
  iconStyle: {
    width: 20,
    height: 10,
    marginRight: 2,
  },
  inputSearchStyle: {
    height: 40,
    fontSize: 16,
  },
  disabledIconStyle: {
    width: 0,
    height: 0,
    tintColor: '#1F2428',
  },
  titleStyle: {
    fontSize: 13,
    fontFamily: FONTS.FONT_REGULAR,
    color: COLORS.GRAY_29,
  },
});
