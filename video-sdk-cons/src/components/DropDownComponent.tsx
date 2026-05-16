import React, {SetStateAction, useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import {Dropdown} from 'react-native-element-dropdown';
import Fonts from '../constants/Fonts';
import {responsiveWidth} from 'react-native-responsive-dimensions';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';
// import COLORS from "../../constants/Colors";

interface DropdownComponentProps {
  disable?: boolean;
  dataNew?: {label: string; value: string}[];
  position?: string;
  valueNew?: string;
  setValueNew?: React.Dispatch<React.SetStateAction<string>>;
  placeholder?: string;
  containerStyle?: string;
  multipleArray?: string[];
  removeElement?: (
    data: any[],
    value: string,
    mutateState: SetStateAction<any>,
  ) => void;
  mutateState?: SetStateAction<any>;
  error?: boolean;
}

const DropdownComponent: React.FC<DropdownComponentProps> = ({
  disable,
  dataNew,
  position,
  valueNew,
  setValueNew,
  placeholder,
  containerStyle,
  multipleArray,
  mutateState,
  removeElement,
  error,
}) => {
  const [value, setValue] = useState<string | undefined>(valueNew);
  const [isFocus, setIsFocus] = useState(false);
  const data = [
    {label: 'Female', value: 'Female'},
    {label: 'Male', value: 'Male'},
    {label: 'Non-Binary', value: 'Non-Binary'},
  ];

  return (
    <View style={[styles.container, {...containerStyle}]}>
      <Text style={styles.placeholder}>{placeholder}</Text>
      <Dropdown
        disable={disable}
        style={[styles.dropdown]}
        placeholderStyle={styles.placeholderStyle}
        selectedTextStyle={styles.selectedTextStyle}
        inputSearchStyle={styles.inputSearchStyle}
        iconStyle={styles.iconStyle}
        data={dataNew ? dataNew : data}
        dropdownPosition={position ? position : 'auto'}
        itemTextStyle={{color: '#000'}}
        maxHeight={300}
        labelField="label"
        valueField="value"
        placeholder={'Select'}
        searchPlaceholder="Search..."
        value={value}
        onFocus={() => setIsFocus(true)}
        onBlur={() => setIsFocus(false)}
        onChange={item => {
          setIsFocus(false);
          if (setValueNew) {
            setValueNew(item.value);
          }
        }}
      />
      {error && (
        <Text style={styles.error}>
          Enter Valid {placeholder.substring(0, placeholder.length - 1)}
        </Text>
      )}
      <View style={styles.multipleEntryContainer}>
        {multipleArray?.map((element, index) => (
          <Pressable
            key={index}
            onPress={() =>
              removeElement &&
              removeElement(multipleArray, element, mutateState)
            }>
            <Text style={styles.tag}>{element.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF',
    paddingTop: 8,
    marginHorizontal: responsiveWidth(6),
    marginTop: calculateHeight(1),
    marginBottom: calculateHeight(0.5),
  },
  placeholder: {
    color: '#000',
    fontSize: 16,
    marginBottom: calculateHeight(1),
    marginLeft: '0.5%',
  },
  dropdown: {
    borderColor: '#00000054',
    borderWidth: 0.8,
    borderRadius: 8,
    paddingRight: 16,
    backgroundColor: '#FFF',
    paddingVertical: calculateHeight(0.3),
    // paddingTop: 8,
    // paddingBottom: 7,
  },
  label: {
    zIndex: 999,
    fontSize: 16,
    fontFamily: Fonts.FONT_REGULAR,
    color: '#1F242890',
  },
  placeholderStyle: {
    fontSize: 16,
    fontFamily: Fonts.FONT_REGULAR,
    color: '#000',
    paddingHorizontal: 16,
  },
  selectedTextStyle: {
    fontSize: 16,
    fontFamily: Fonts.FONT_REGULAR,
    color: '#000',
    marginLeft: '4%',
    // height: 22,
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
    tintColor: '#1F2428',
  },
  multipleEntryContainer: {
    flexDirection: 'row',
    marginHorizontal: '2%',
    marginTop: calculateHeight(0.5),
    flexWrap: 'wrap',
  },
  error: {
    color: 'red',
    marginTop: calculateHeight(1),
    marginLeft: '2%',
  },
  tag: {
    color: '#fff',
    backgroundColor: '#CD2F38',
    paddingVertical: calculateHeight(0.8),
    paddingHorizontal: calculateWidth(1.8),
    borderRadius: 5,
    marginRight: calculateWidth(2),
    marginTop: calculateHeight(0.3),
  },
});

export default DropdownComponent;
