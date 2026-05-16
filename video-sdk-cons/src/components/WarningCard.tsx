import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';
import FONTS from '../constants/Fonts';
import {useNavigation} from '@react-navigation/native';
import { _appScreens } from '../screens/_names';

type props = {
  item: {
    subject: string;
    heading: string;
    message: string;
    status: string;
    date: string;
  };
  whiteBackground?: boolean;
  triggerAnimation: () => void;
};

type Element = {item: string; value: string | undefined}[];

const fields = [
  {item: 'Subject', key: 'subject'},
  {item: 'Heading', key: 'heading'},
  {item: 'Dear Astrologer,'},
  {
    item: 'message',
  },
  {item: 'Status', key: 'status'},
  {item: 'Date', key: 'date'},
];
const WarningCard = ({item, whiteBackground, triggerAnimation}: props) => {
  const navigation = useNavigation();
  const [data, setData] = useState<Element>([]);
  useEffect(() => {
    initializeData();
  }, []);
  const initializeData = () => {
    const arr: Element = [];
    fields.map(element => {
      const obj = {
        item: element.item == 'message' ? item.message : element.item,
        value: element.key,
      };
      arr.push(obj);
    });
    setData(arr);
  };

  const handleClick = () => {
    navigation.navigate(_appScreens.WarningDetailContainer, { item: item ,animation: triggerAnimation});
  };

  return (
    <Pressable
      style={[
        styles.container,
        {
          backgroundColor:
            item.status == 'Acknowledged' || whiteBackground
              ? undefined
              : '#F2F2F2',
        },
      ]}
      onPress={handleClick}>
      {data.map((element, index) => {
        const fontFamily = element.value
          ? FONTS.FONT_MEDIUM
          : FONTS.FONT_REGULAR;
        const color =
          item[element.value] == 'Pending' ||
          item[element.value] == 'Acknowledged'
            ? item[element.value] == 'Pending'
              ? '#C92F38'
              : '#00BB13'
            : undefined;
        return (
          <Text key={index} style={[styles.element, {fontFamily: fontFamily}]}>
            {element.item}
            {element.value && (
              <Text style={{fontFamily: FONTS.FONT_REGULAR, color: color}}>
                {' '}
                : {item[element.value]}
              </Text>
            )}
          </Text>
        );
      })}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: calculateWidth(6),
    paddingVertical: calculateHeight(1),
    marginVertical: calculateHeight(0.3),
  },
  element: {
    color: '#4A4A4A',
    fontSize: 16,
  },
});

export default WarningCard;
