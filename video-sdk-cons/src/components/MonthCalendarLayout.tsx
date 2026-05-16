import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';

dayjs.extend(isBetween);
import React, {Fragment, useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';
import FONTS from '../constants/Fonts';
import Calendar from '../assets/icons/Calendar.svg';
import {BASE_URL, ENDPOINTS, _get} from '../constants/Networking';
import ErrorToast from './ErrorToast';
import {useFocusEffect} from '@react-navigation/native';
import Dash from 'react-native-dash-2';

type props = {
  date: {
    value: string;
  };
  changeLayout: (layout: string) => void;
};

const week = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const MonthCalendarLayout = ({date, changeLayout}: props) => {
  const monthRef = useRef({start: new Date(), end: new Date()});
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchTask();
    }, []),
  );
  const fetchTask = async () => {
    const url = BASE_URL + ENDPOINTS.mainStack.fetchTasks;
    try {
      const taskArray = [];
      var startDate = new Date();
      var endDate = new Date();
      const response = await _get(url);
      response.result.list.map(element => {
        if (dayjs(element.startDate).isBefore(dayjs(startDate)))
          startDate = element.startDate;
        if (dayjs(element.end).isAfter(dayjs(endDate))) endDate = element.endDate;
        const obj = {
          id: element._id,
          taskName: element.title,
          taskFrequency: element.isAllDay
            ? 'all day'
            : dayjs(element.createdAt).format('h:mm A'),
          taskCompleted: element.isCompleted,
          startDate: dayjs(element.startDate).format('dddd, DD MMM YYYY'),
          endDate: dayjs(element.endDate).format('dddd, DD MMM YYYY'),
          startTime: dayjs(element.startDate),
          endTime: dayjs(element.endDate),
          earlyReminder: element.earlyReminder,
          note: element.note,
        };
        taskArray.push(obj);
      });
      setData(taskArray);
      monthRef.current = {
        start: dayjs(startDate).startOf('month').add(1, 'day'),
        end: dayjs(endDate).startOf('month').add(1, 'day'),
      };
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };
  return (
    <Fragment>
      {loading ? (
        <ActivityIndicator animating color="#CD2F38" style={{flex: 1}} />
      ) : (
        <CalendarView
          monthRef={monthRef}
          taskData={data}
          changeLayout={changeLayout}
        />
      )}
    </Fragment>
  );
};
const CalendarView = ({monthRef, taskData, changeLayout}) => {
  const yearRef = useRef(dayjs().add(1, 'year').year());
  const startMonth = monthRef.current.start;
  const [data, setData] = useState([]);
  useEffect(() => {
    initializeCalendar();
  }, []);

  const initializeCalendar = () => {
    const calendarArray = [];
    for (var i = dayjs(startMonth).month() + 1; i <= 12; i++) {
      calendarArray.push(dayjs().month(i).subtract(1, 'month').format('MMM'));
    }
    setData([{separator: dayjs().year()}, ...calendarArray]);
  };

  const displayTask = (date, month) => {
    const taskDate = new Date(
      2024,
      dayjs().month(month).subtract(1, 'month').format('M'),
      date + 1,
    );
    const taskArray = taskData.filter(element => {
      if (
        (dayjs(taskDate).isBetween(dayjs(element.startTime), dayjs(element.endTime)) &&
          element.taskFrequency == 'all day') ||
        dayjs(taskDate).format('dddd, DD MMMM YYYY') == element.startDate ||
        dayjs(taskDate).format('dddd, DD MMMM YYYY') == element.endDate
      )
        return element;
    });
    return taskArray;
  };

  const renderItem = ({item, index}) => {
    const startDay = dayjs().month(item).startOf('month').format('ddd');
    const difference = dayjs().month(item).startOf('month').day() - 1;
    var data;
    var marginLeft = 6;
    switch (startDay) {
      case 'Sun':
        marginLeft = 6;
        data = [...Array(Number(dayjs().month(item).endOf('month').format('D')))];
        break;
      case 'Mon':
        marginLeft = 19;
        data = [
          'Separator',
          ...Array(Number(dayjs().month(item).endOf('month').format('D'))),
        ];
        break;
      case 'Tue':
        marginLeft = 33;
        data = [
          'Separator',
          'Separator',
          ...Array(Number(dayjs().month(item).endOf('month').format('D'))),
        ];
        break;
      case 'Wed':
        marginLeft = 46;
        data = [
          'Separator',
          'Separator',
          'Separator',
          ...Array(Number(dayjs().month(item).endOf('month').format('D'))),
        ];
        break;
      case 'Thu':
        marginLeft = 60;
        data = [
          'Separator',
          'Separator',
          'Separator',
          'Separator',
          ...Array(Number(dayjs().month(item).endOf('month').format('D'))),
        ];
        break;
      case 'Fri':
        marginLeft = 73;
        data = [
          'Separator',
          'Separator',
          'Separator',
          'Separator',
          'Separator',
          ...Array(Number(dayjs().month(item).endOf('month').format('D'))),
        ];
        break;
      case 'Sat':
        marginLeft = 86;
        data = [
          'Separator',
          'Separator',
          'Separator',
          'Separator',
          'Separator',
          'Separator',
          ...Array(Number(dayjs().month(item).endOf('month').format('D'))),
        ];
        break;
    }

    const handleClick = () => {
      changeLayout('normal');
    };

    return (
      <Fragment key={index}>
        {typeof item == 'object' && (
          <View style={[styles.timelineContainer, {borderBottomWidth: 0}]}>
            <View style={styles.innerTimelineContainer}>
              <Calendar style={{marginRight: calculateWidth(2)}} />
              <Text
                style={styles.timeline}
                onPress={() => changeLayout('year')}>
                {item.separator}
              </Text>
            </View>
            <Pressable
              onPress={() => changeLayout('normal')}
              style={styles.todayButton}>
              <Text style={[styles.timeline, {color: '#fff'}]}>Today</Text>
            </Pressable>
          </View>
        )}
        {index == 0 && (
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: '#F4F4F4',
              paddingHorizontal: calculateWidth(3),
              justifyContent: 'space-around',
              borderTopWidth: 0.5,
              borderColor: '#4A4A4A',
            }}>
            {week.map((element, index) => {
              return (
                <View
                  key={index}
                  style={{
                    justifyContent: 'center',
                    alignItems: 'center',
                    paddingVertical: calculateHeight(1.5),
                  }}>
                  <Text
                    style={{
                      color: '#4A4A4A',
                      fontFamily: FONTS.FONT_MEDIUM,
                    }}>
                    {element}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
        {typeof item != 'object' && (
          <>
            <Text
              style={{
                color: '#4A4A4A',
                fontSize: 18,
                fontFamily: FONTS.FONT_MEDIUM,
                marginLeft: calculateWidth(marginLeft),
                height: calculateHeight(6),
                textAlignVertical: 'center',
                borderBottomWidth: 0.5,
                borderColor: '#4A4A4A',
              }}>
              {item}
            </Text>
            {Platform.OS == 'ios' && (
              <View
                style={{
                  borderTopWidth: 0.5,
                  width: '100%',
                  height: 1,
                  borderColor: '#4A4A4A',
                  marginLeft: calculateWidth(marginLeft),
                }}></View>
            )}
            <FlatList
              data={data}
              numColumns={7}
              renderItem={childElement => {
                const bool = displayTask(
                  childElement.index - 1 - difference,
                  item,
                );
                return (
                  <View style={{alignItems: 'center'}}>
                    <Text
                      key={childElement.index}
                      onPress={handleClick}
                      style={{
                        color: '#4A4A4A',
                        width: calculateWidth(14.5),
                        fontFamily: FONTS.FONT_REGULAR,
                        height: calculateHeight(6),
                        textAlign: 'center',
                        textAlignVertical: 'center',
                        paddingTop: bool ? calculateHeight(0.5) : 0,
                        borderBottomWidth: 0.5,
                      }}>
                      {childElement.item == 'Separator'
                        ? ''
                        : childElement.index - difference}
                      {bool.length > 1 && '\n•'}
                    </Text>
                    {Platform.OS == 'ios' && (
                      <View
                        style={{
                          borderTopWidth: 0.5,
                          width: calculateWidth(14.5),
                          height: 1,
                          borderColor: '#4A4A4A',
                        }}></View>
                    )}
                  </View>
                );
              }}
            />
          </>
        )}
      </Fragment>
    );
  };

  const onEndReached = () => {
    const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const yearSeparator = [
      {separator: yearRef.current},
      ...monthsShort,
    ];
    yearRef.current = yearRef.current + 1;
    setData(data.concat(yearSeparator));
  };

  return (
    <FlatList
      data={data}
      renderItem={renderItem}
      onEndReachedThreshold={0.8}
      onEndReached={onEndReached}
      showsVerticalScrollIndicator={false}
    />
  );
};

const styles = StyleSheet.create({
  timelineContainer: {
    flexDirection: 'row',
    backgroundColor: '#F4F4F4',
    paddingVertical: calculateHeight(0.8),
    paddingHorizontal: calculateWidth(6),
    borderBottomWidth: 0.5,
    borderColor: '#4A4A4A',
    marginTop: calculateHeight(0.3),
  },
  innerTimelineContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeline: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    marginTop: calculateHeight(0.3),
    paddingVertical: Platform.OS == 'ios' ? calculateHeight(0.5) : undefined
  },
  todayButton: {
    backgroundColor: '#CD2F38',
    paddingHorizontal: calculateWidth(3),
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

const calendarStyles = StyleSheet.create({});

export default MonthCalendarLayout;
