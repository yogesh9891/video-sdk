import React, { Fragment, useEffect, useState } from 'react';
import Header from '../../../components/Header';
import { Platform, Pressable, StyleSheet, Text, View, ScrollView, Alert } from 'react-native';
import FONTS from '../../../constants/Fonts';
import { calculateHeight, calculateWidth } from '../../../constants/Dimensions';
import MaterialCommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import DatePicker from 'react-native-date-picker';
import Button from '../../../components/Button';
import dayjs from 'dayjs';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ENDPOINTS, _get, _post, _put } from '../../../constants/Networking';
import ErrorToast from '../../../components/ErrorToast';
import Toast from 'react-native-toast-message';
import AvailabilityHeader from '../../../assets/icons/AvailabilityHeader.svg';
import { useSelector } from 'react-redux';
import { useAnalytics } from '../../../hooks/useAnalytics';
import SimpleWrapper from '../../../components/simple-wrapper';
import { API_URL } from '../../../utils/constants';
import { _appScreens } from '../../_names';
import { navigate } from '../../_index';

const data = [
  // { field: 'Select Date', mode: 'date', state: 'date' },
  { field: 'Select Start Time', state: 'startTime', mode: 'time' },
  { field: 'Select End Time', state: 'endTime', mode: 'time' },
];

const typeOptions = [
  { label: 'Chat', value: 'CHAT' },
  { label: 'Call', value: 'CALL' },
  { label: 'Video', value: 'VIDEO' },
];

const CategoryContainer = () => {
  const { logEvent } = useAnalytics('CategoryContainer');

  const navigation = useNavigation();
  const route = useRoute();
  const { channelName } = useSelector((state) => state.user);
  const [selectedType, setSelectedType] = useState('CHAT');
  const [datePicker, setDatePicker] = useState({
    state: false,
    mode: 'date',
    date: "",
    key: 'date',
  });
  const [date, setDate] = useState("");
  const [time, setTime] = useState([{ startTime: '', endTime: '' }]);

  const handleClick = (mode, key) => {
    // Only allow end time selection if start time is set
    if (key === 'endTime' && !time[time.length - 1].startTime) {
      Toast.show({ type: 'error', text1: 'Please select start time first.' });
      return;
    }
    setDatePicker({
      state: true,
      mode: mode,
      key: key
    });
    
  };
  useEffect(() => {
    if (date)
      fetchData();
  }, [date]);

  const fetchData = async () => {
    const url = `${API_URL}${ENDPOINTS.mainStack.fetchAvailability}${channelName}&date=${dayjs(date, 'DD MMM YYYY').format("YYYY-MM-DD")}`;
    try {
      const response = await _get(url);
      if (response.code == 200) {
        if (route.params?.path === 'chat') {
          setTime(response.result?.chat.length > 0 ? [...response.result?.chat[0]?.entries[0]?.time, { startTime: '', endTime: '' }] : [{ startTime: '', endTime: '' }]);
        } else if (route.params?.path === 'call') {
          setTime(response.result?.call.length > 0 ? [...response.result?.call[0]?.entries[0]?.time, { startTime: '', endTime: '' }] : [{ startTime: '', endTime: '' }]);
        } else {
          setTime(response.result?.video.length > 0 ? [...response.result?.video[0]?.entries[0]?.time, { startTime: '', endTime: '' }] : [{ startTime: '', endTime: '' }]);
        }
      }
    } catch (error) {
      ErrorToast(error);
    }
  };

  const handleDateChange = () => {
    setDate(dayjs(value).format('DD MMM YYYY'));
    setDatePicker(prev => ({ ...prev, state: false }))
  };

  const handleTimeChange = (value) => {
    const list = time.filter((e, i) => {
      return i < time.length - 1 && e;
    });

    if (datePicker.key === 'startTime') {
      setTime([
        ...list,
        { startTime: dayjs(value).format('h:mm A'), endTime: '' }
      ]);
    } else if (datePicker.key === 'endTime') {
      const updatedTime = [
        ...list,
        {
          startTime: time[time.length - 1].startTime,
          endTime: dayjs(value).format('h:mm A')
        },
        { startTime: '', endTime: '' }
      ];
      setTime(updatedTime);
    }

    setDatePicker(prev => ({ ...prev, state: false }))
  };

  const handleSubmit = async () => {
    const _payloadTime = time.filter(element => {
      if (element.startTime && element.endTime) return element;
    });
    const _payload = {
      dates: date,
      type: selectedType,
      time: _payloadTime,
    };
    const overlap = hasOverlap();
    if (date.length == 0 || !time[time.length - 2].startTime || !time[time.length - 2].endTime) {
      Toast.show({ type: 'error', text1: 'Fields cannot be empty.' });
    } else if (overlap) {
      Toast.show({ type: 'error', text1: 'There are overlapping time ranges.' });
    } else {
      try {
        const url = API_URL + ENDPOINTS.mainStack.setAvailability;
        const response = await _post(url, _payload);
        if (response.code  == 200) {
          Alert.alert(
            "Success",
            "Availability is set successfully",
            [
              { 
                text: "OK", 
                onPress: () => {
                }
              }
            ],
            { cancelable: false }
          );
        }
      } catch (error) {
        ErrorToast(error);
      }
    }
  };

  const timeToMinutes = timeStr => {
    const [time, period] = timeStr.split(' ');
    let [hours, minutes] = time.split(':').map(Number);

    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;

    return hours * 60 + minutes;
  };
  const hasOverlap = () => {
    const mapping =
      time[time.length - 1].endTime == ''
        ? time.filter((e, i) => {
          if (i != time.length - 1) return e;
        })
        : time;
    const timeStrings = mapping.map(e => {
      return `${e.startTime}-${e.endTime}`;
    });
    const ranges = timeStrings.map(timeStr => {
      const [startTime, endTime] = timeStr.split('-');
      return [timeToMinutes(startTime), timeToMinutes(endTime)];
    });

    for (let i = 0; i < ranges.length; i++) {
      for (let j = i + 1; j < ranges.length; j++) {
        const [start1, end1] = ranges[i];
        const [start2, end2] = ranges[j];
        if (start1 < end2 && start2 < end1) {
          return true;
        }
      }
    }
    return false;
  };

  const handleCancel = () => {
    navigation.goBack();
  };



  return (
    <SimpleWrapper
      title='Availability'
      hideElevation={false}
      rightHeader={<AvailabilityHeader
        color='#fff'
        style={{ marginRight: calculateWidth(5) }}
        onPress={() => navigate(_appScreens.CategoryListContainer)}
      />}
      icon={{ c: '#000', bg: '#fff' }}
      extraHeaderStyle={{ backgroundColor: '#C92F38' }}
      extraTitleStyle={{ color: '#fff' }}
    >
      <DateSelectionJSX setDate={setDate} />
      <View style={{ flex: 1 }}>
        <Text style={styles.description}>
          Please fill your next online time for chat/call before you go online.
        </Text>

        <View style={styles.typeContainer}>
          <Text style={styles.field}>Select Type</Text>
          <View style={styles.typeOptionsContainer}>
            {typeOptions.map((option) => (
              <Pressable
                key={option.value}
                style={[
                  styles.typeOption,
                  selectedType === option.value && styles.selectedTypeOption
                ]}
                onPress={() => setSelectedType(option.value)}
              >
                <Text style={[
                  styles.typeOptionText,
                  selectedType === option.value && styles.selectedTypeOptionText
                ]}>
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

      <ScrollView>
      {data.map((element, index) => (
          <Pressable
            key={index}
            onPress={() => handleClick(element.mode, element.state)}
          >
            <Text style={styles.field}>{element.field}</Text>
            <View style={styles.container}>
              <Text style={styles.placeholder}>
                {element.field === 'Select Date' ? date || element.field : element.field}
              </Text>
              <MaterialCommunityIcon
                name="chevron-right"
                style={styles.icon}
              />
            </View>
          </Pressable>
        ))}

        <View style={{ marginLeft: calculateWidth(6) }}>
          {time.map((element, index) => (
            <Fragment key={index}>
              {element.startTime && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginVertical: calculateHeight(1.5),
                    marginRight: 24,
                    borderWidth: 1,
                    justifyContent: 'space-between',
                    paddingHorizontal: 10,
                    paddingVertical: 10,
                    borderRadius: 16,
                    elevation: 2,
                    backgroundColor: '#fff',
                  }}
                >
                  <Text style={{ color: '#000', fontFamily: FONTS.FONT_REGULAR, fontSize: 16 }}>
                    {element.startTime} - {element.endTime}
                  </Text>
                  <MaterialCommunityIcon
                    name="close"
                    style={{
                      color: '#000',
                      fontSize: 20,
                      marginLeft: calculateWidth(3),
                    }}
                    onPress={() => {
                      const newTime = time.filter((_, i) => i !== index);
                      setTime(newTime.length ? newTime : [{ startTime: '', endTime: '' }]);
                    }}
                  />
                </View>
              )}
            </Fragment>
          ))}
        </View>
      </ScrollView>

        <DatePicker
          date={new Date()}
          modal
          mode={datePicker.mode}
          open={datePicker.state}
          onCancel={() => {
            setDatePicker(prev => ({ ...prev, state: false }))
          }}
          minimumDate={datePicker.mode === 'date' ? new Date() : undefined}
          onConfirm={value =>
            datePicker.mode === 'date'
              ? handleDateChange(value)
              : handleTimeChange(value)
          }
        />
      </View>

      <View style={styles.buttonContainer}>
        <Button
          value="Cancel"
          containerStyle={styles.cancelButton}
          onPress={() => navigation.goBack()}
        />
        <Button
          value="Save"
          textColor="#fff"
          containerStyle={styles.saveButton}
          onPress={handleSubmit}
        />
      </View>
    </SimpleWrapper>
  );
};

const styles = StyleSheet.create({
  description: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 12,
    textAlign: 'center',
    marginTop: calculateHeight(2),
  },
  field: {
    color: '#7D7D7D',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 17,
    marginLeft: calculateWidth(5),
    marginBottom: calculateHeight(0.5),
    marginVertical: calculateHeight(2),
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAFAFA',
    borderColor: 'rgba(74, 74, 74, 0.39)',
    borderWidth: 0.3,
    marginHorizontal: calculateWidth(5),
    borderRadius: 5,
  },
  placeholder: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 17,
    paddingVertical: calculateHeight(1.5),
    paddingLeft: calculateWidth(5),
  },
  icon: {
    color: '#7D7D7D',
    fontSize: 25,
    marginRight: calculateWidth(3),
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginHorizontal: calculateWidth(2),
  },
  cancelButton: {
    width: calculateWidth(45),
    marginHorizontal: 0,
    backgroundColor: '#E2E2E2',
  },
  saveButton: {
    width: calculateWidth(45),
    marginHorizontal: 0,
  },
  typeContainer: {
    marginBottom: calculateHeight(2),
    marginHorizontal: calculateWidth(5),
  },
  typeOptionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: calculateHeight(1),
  },
  typeOption: {
    flex: 1,
    marginHorizontal: calculateWidth(1),
    paddingVertical: calculateHeight(1.5),
    borderRadius: 5,
    backgroundColor: '#FAFAFA',
    borderWidth: 0.3,
    borderColor: 'rgba(74, 74, 74, 0.39)',
    alignItems: 'center',
  },
  selectedTypeOption: {
    backgroundColor: '#C92F38',
    borderColor: '#C92F38',
  },
  typeOptionText: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 14,
  },
  selectedTypeOptionText: {
    color: '#fff',
  },
});

const DateSelectionJSX = ({ setDate }) => {
  const [expanded, setExpanded] = useState(false);
  const [selectedDate, setSelectedDate] = useState(dayjs());


  const getWeekDaysAroundDate = (date) => {
    const weekDays = [];

    // Get 2 days before and 2 days after the selected date
    for (let i = -2; i <= 2; i++) {
      const currentDate = dayjs(date).add(i, 'days');
      weekDays.push({
        day: currentDate.format('ddd').toUpperCase(),
        date: currentDate.format('DD'),
        fullDate: currentDate
      });
    }
    return weekDays;
  };

  const renderWeekDays = () => {
    const weekDays = getWeekDaysAroundDate(selectedDate);
    const today = dayjs();

    return weekDays.map((item) => {
      const isSelected = dayjs(item.fullDate).isSame(dayjs(selectedDate), 'day');
      const isToday = dayjs(item.fullDate).isSame(today, 'day');

      return (
        <Pressable
          key={`${item.day}-${item.date}`}
          onPress={() => setSelectedDate(item.fullDate)}
          style={[
            styles2.dayContainer,
            isSelected && styles2.selectedDayContainer,
            isToday && !isSelected && styles2.todayContainer
          ]}>
          <Text style={[styles2.dayText, isSelected && styles2.selectedDayText]}>
            {item.day}
          </Text>
          <Text style={[styles2.dateText, isSelected && styles2.selectedDayText]}>
            {item.date}
          </Text>
        </Pressable>
      );
    });
  };

  const getDaysInMonth = () => {
    const daysInMonth = dayjs().daysInMonth();
    const currentMonth = dayjs();
    const days = [];

    for (let i = 1; i <= daysInMonth; i++) {
      days.push(dayjs(currentMonth).date(i));
    }
    return days;
  };

  const renderMonthDays = () => {
    const days = getDaysInMonth();
    return (
      <ScrollView
        style={styles2.monthContainer}
        contentContainerStyle={styles2.monthContentContainer}>
        {days.map((day) => {
          const isSelected = selectedDate.format('D') === day.format('D');
          return (
            <Pressable
              key={day.format('D')}
              onPress={() => setSelectedDate(day)}
              style={[styles2.monthDayContainer, isSelected && styles2.selectedDayContainer]}>
              <Text style={[styles2.dayText, isSelected && styles2.selectedDayText]}>
                {day.format('ddd').toUpperCase()}
              </Text>
              <Text style={[styles2.dateText, isSelected && styles2.selectedDayText]}>
                {day.format('DD')}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  };

  useEffect(() => {
    setDate(selectedDate.format('DD MMM YYYY'));
  }, [selectedDate]);

  return (
    <View style={styles2.container}>
      <View style={styles2.headerContainer}>
        <View style={styles2.headerSection}>
          <Text style={styles2.monthText}>{selectedDate.format('MMMM')}</Text>
        </View>
        <View style={styles2.headerSection}>
          <Text style={styles2.yearText}>{selectedDate.format('YYYY')}</Text>
        </View>
      </View>
      <View style={styles2.weekContainer}>
        {renderWeekDays()}
      </View>
      {expanded && renderMonthDays()}
      <Pressable
        style={styles2.expandButton}
        onPress={() => setExpanded(!expanded)}>
        <View style={styles2.expandIndicator} />
      </Pressable>
    </View>
  );
};

const styles2 = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  headerContainer: {
    flexDirection: 'row',
    padding: calculateWidth(4),
    backgroundColor: '#C92F38',
    justifyContent: 'space-between',
    gap: calculateWidth(2),
  },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  monthText: {
    color: '#fff',
    fontSize: 18,
    fontFamily: FONTS.FONT_MEDIUM,
  },
  yearText: {
    color: '#fff',
    fontSize: 18,
    fontFamily: FONTS.FONT_MEDIUM,
  },
  headerArrow: {
    color: '#fff',
    fontSize: 18,
    marginLeft: calculateWidth(1),
    fontFamily: FONTS.FONT_MEDIUM,
  },
  weekContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: calculateWidth(3),
    paddingVertical: calculateHeight(2),
    backgroundColor: '#fff',
  },
  dayContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: calculateWidth(16),
    borderRadius: 8,
    paddingVertical: 12,
    gap: 10,
    backgroundColor: '#F4F4F4',
  },
  selectedDayContainer: {
    backgroundColor: '#C92F38',
  },
  dayText: {
    color: '#4A4A4A',
    fontSize: 12,
    fontFamily: FONTS.FONT_MEDIUM,
    marginBottom: 2,
  },
  dateText: {
    color: '#4A4A4A',
    fontSize: 16,
    fontFamily: FONTS.FONT_MEDIUM,
  },
  selectedDayText: {
    color: '#fff',
  },
  monthContainer: {
    maxHeight: 200,
  },
  monthContentContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: calculateWidth(2),
  },
  monthDayContainer: {
    alignItems: 'center',
    width: '20%',
    padding: calculateWidth(2),
    marginVertical: calculateHeight(0.5),
    borderRadius: 8,
  },
  expandButton: {
    alignItems: 'center',
    paddingVertical: calculateHeight(1),
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  expandIndicator: {
    width: calculateWidth(10),
    height: 4,
    backgroundColor: '#ddd',
    borderRadius: 2,
  },
  todayContainer: {
    borderWidth: 1,
    borderColor: '#C92F38',
  },
});

export default CategoryContainer;