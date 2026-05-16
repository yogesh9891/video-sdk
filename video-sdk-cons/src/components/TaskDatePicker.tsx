import React, {useState} from 'react';
import {Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import FONTS from '../constants/Fonts';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';
import DatePicker from 'react-native-date-picker';
import dayjs from 'dayjs';

type props = {
  dateRange: {start: {date: Date; time: Date}; end: {date: Date; time: Date}};
  handleDateRange: (date: Date, mode: string, range: string) => void;
};

const TaskDatePicker = ({dateRange, handleDateRange}: props) => {
  const [datePicker, setDatePicker] = useState<{
    state: boolean;
    value: Date;
    mode: 'date' | 'time';
    range: string;
  }>({state: false, value: new Date(), mode: 'date', range: ''});
  const data = [
    {
      placeholder: 'Starts',
      date: dateRange.start.date,
      time: dateRange.start.time,
    },
    {placeholder: 'Ends', date: dateRange.end.date, time: dateRange.end.time},
  ];
  const handleModal = (mode: 'date' | 'time', placeholder: string) => {
    setDatePicker({
      ...datePicker,
      state: !datePicker.state,
      mode: !datePicker.state ? mode : 'date',
      range: placeholder.toLowerCase().substring(0, placeholder.length - 1),
    });
  };

  const handleDatePicker = (date: Date) => {
    setDatePicker({state: false, value: date, mode: 'date', range: ''});
    handleDateRange(date, datePicker.mode, datePicker.range);
  };

  return (
    <View style={styles.container}>
      {data.map((element, index) => (
        <View key={index}>
          <View style={styles.innerContainer}>
            <Text style={styles.placeholder}>{element.placeholder}</Text>
            <Pressable onPress={() => handleModal('date', element.placeholder)}>
              <Text style={styles.date}>
                {dayjs(element.date).format('D-MMM-Y')}
              </Text>
            </Pressable>
            <Pressable onPress={() => handleModal('time', element.placeholder)}>
              <Text style={styles.time}>
                {dayjs(element.time).format('h:mm A') == 'Invalid Date' ? element.time : dayjs(element.time).format('h:mm A')}
              </Text>
            </Pressable>
          </View>
          {index == 0 && <View style={styles.divider}></View>}
        </View>
      ))}
      <DatePicker
        modal
        minimumDate={datePicker.mode == 'date' ? new Date() : undefined}
        mode={datePicker.mode}
        open={datePicker.state}
        date={
          // dateRange[datePicker.range]
          //   ? dateRange[datePicker.range][datePicker.mode]
          //   : 
            new Date()
        }
        onConfirm={handleDatePicker}
        onCancel={() => handleModal(datePicker.mode, '')}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(244, 244, 244, 0.50);',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(74, 74, 74, 0.30)',
    marginHorizontal: calculateWidth(5),
    marginVertical: calculateHeight(1.5),
  },
  innerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  placeholder: {
    flex: 1,
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    paddingVertical: calculateHeight(1),
    marginLeft: calculateWidth(5),
    fontSize: 15,
  },
  date: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    textAlignVertical: 'center',
    marginVertical: calculateHeight(1),
    marginLeft: calculateWidth(5),
    backgroundColor: '#E8E8E8',
    paddingHorizontal: calculateWidth(3),
    borderRadius: 6,
    paddingVertical: Platform.OS == 'ios' ? calculateHeight(0.5) : undefined,
    overflow: 'hidden',
    marginRight: calculateWidth(3),
  },
  time: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    textAlignVertical: 'center',
    marginVertical: calculateHeight(1),
    backgroundColor: '#E8E8E8',
    paddingHorizontal: calculateWidth(3),
    borderRadius: 6,
    overflow: 'hidden',
    paddingVertical: Platform.OS == 'ios' ? calculateHeight(0.5) : undefined,
    marginRight: calculateWidth(4),
  },
  divider: {
    borderBottomWidth: 0.5,
    borderColor: '#A2A2A2',
    marginLeft: calculateWidth(4.5),
  },
});

export default TaskDatePicker;
