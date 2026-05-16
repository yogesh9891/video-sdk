import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Switch,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import COLORS from '../../constants/Colors';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import DropdownComponent from '../../components/DropdownComponent';
import DurationSelectModal from './DurationSelectModal';
import DatePicker from 'react-native-date-picker';
import { showLog, showToast } from '../../utils/functions/commons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import {
  addTask,
  deleteTask,
  getTaskDetails,
  updateTask,
} from './RemedyScreenAPI';
import { FormSuccess, handlePress } from '../HomeScreen/home';
import { _appScreens } from '../_names';

import CommonHeader from '../../components/commonHeader';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
const AddTask = ({ navigation, route }) => {
  // const {logEvent} = useAnalytics("Remedy_Add_Task");

  const daysList = [
    { label: 'Never', value: 'Never' },
    { label: 'Every Day', value: 'Every Day' },
    { label: 'Every Week', value: 'Every Week' },
    { label: 'Every 2 weeks', value: 'Every 2 weeks' },
    { label: 'Every Month', value: 'Every Month' },
    { label: 'Every Year', value: 'Every Year' },
  ];
  const earlyReminder = [
    { label: 'None', value: 'Never' },
    { label: 'At the time of event', value: 'Every Day' },
    { label: '5 minutes before', value: 'Every Week' },
    { label: '10 minutes before', value: 'Every 2 weeks' },
    { label: '15 minutes before', value: 'Every Month' },
    { label: '30 minutes before', value: 'Every Year' },
    { label: '1 hour before', value: 'Every Day' },
    { label: '2 hour before', value: 'Every Week' },
    { label: '1 day before', value: 'Every 2 weeks' },
    { label: '2 days before', value: 'Every Month' },
    { label: '1 week before', value: 'Every Year' },
  ];
  const isDelete = route?.params?.delete;
  const taskData = route?.params?.data;
  const item = route?.params?.item;
  console.log(" Remedy item", item)
  const [taskCompleteData, setTaskCompleteData] = useState(null);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState(taskData?.title || '');
  const [days, setDays] = useState('Everyday');
  const [duration, setDuration] = useState(taskData?.days || '');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [openTime, setOpenTime] = useState(false);
  const [time, setTime] = useState(new Date());
  const [timing, setTiming] = useState([]);
  const [openDate, setOpenDate] = useState(false);
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(() => {
    const currentDate = new Date(); // Current date
    // currentDate.setUTCDate(currentDate.getUTCDate());
    // currentDate.setUTCHours(18, 30, 0, 0); // Set time to 18:30:00 UTC
    return currentDate;
  });
  const [dates, setDates] = useState([]);
  const [repeat, setRepeat] = useState('Never');
  const [earlyRemind, setEarlyRemind] = useState('Never');
  const [isDateEnabled, setIsDateEnabled] = useState(false);
  const [isTimeEnabled, setIsTimeEnabled] = useState(false);

  const handleDelete = () => {
    Alert.alert('Delete Task', 'Are you sure?', [
      {
        text: 'Ok',
        onPress: async () => {
          deleteTask(taskData?.id)
            .then(item => {
              if (item?.success) {
                showLog(item);
                showToast(item?.message);
                // navigation.goBack();
                navigation.navigate(NAVIGATION_KEYS.REMEDY_SCREEN);
              } else {
                showToast(item?.message);
              }
            })
            .catch(error => {
              showLog(error);
            });
        },
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ]);
  };
  const createNewTask = () => {
    setLoading(true);
    if (title.length == 0) {
      showToast('Title should not be empty.');
      return;
    }
    if (timing.length == 0) {
      showToast('Timing should not be empty.');
      return;
    }
    if (days.length == 0) {
      showToast('Days should not be empty.');
      return;
    }
    const body = new FormData();
    body.append('userType', 'user');
    body.append('title', title);
    body.append('earlyReminder', earlyRemind);
    if (item)
      body.append('typeOfReminder', 'remedy');
    else
      body.append('typeOfReminder', 'task');
    if (item) body.append("orderNotesRemedyId", item?._id);
    dates?.map(item => {
      if (typeof item === 'string') {
        body.append('dates', item);
      } else {
        body.append('dates', item.toISOString());
      }
      if (notes) {
        body.append('description', notes);
      }
    });

    timing?.map(item => body.append('timings', item?.time || item));
    if (isDelete) {
      //For update task.....
      body.append('taskRemedyId', taskData?.id);
      updateTask(body)
        .then(item => {
          // setTaskCompleteData(item?.result);
          setLoading(false);
          if (item?.success) {
            showToast(item?.message);
            navigation.navigate(NAVIGATION_KEYS.REMEDY_SCREEN);
          } else {
            showToast(item?.message);

            showLog(item);
          }
        })
        .then(error => {
          setLoading(false);

          showLog(error);
        });
    } else {
      addTask(body)
        .then(item => {
          setLoading(false);

          if (item?.success) {
            showToast(item?.message);
            navigation.navigate(_appScreens.remedyScreen);
          } else {
            showToast(item?.message);

            showLog(item);
          }
        })
        .then(error => {
          setLoading(false);
        });
    }
  };

  function convertTo24Hour(time12h) {
    const [time, modifier] = time12h.split(' ');

    let [hours, minutes] = time.split(':');

    if (hours === '12') {
      hours = '00';
    }

    if (modifier === 'PM') {
      hours = parseInt(hours, 10) + 12;
    }

    return `${hours}:${minutes}`;
  }

  // Reset all state when component mounts or route params change
  useEffect(() => {
    // Reset all state to initial values
    setTitle(taskData?.title || '');
    setDays('Everyday');
    setDuration(taskData?.days || '');
    setIsModalVisible(false);
    setOpenTime(false);
    setTime(new Date());
    setTiming([]);
    setOpenDate(false);
    setNotes('');
    setDate(new Date());
    setDates([]);
    setRepeat('Never');
    setEarlyRemind('Never');
    setIsDateEnabled(false);
    setIsTimeEnabled(false);
    setTaskCompleteData(null);
    setLoading(false);

    // If editing existing task, fetch details
    if (taskData) {
      setLoading(true);
      getTaskDetails(taskData?.id)
        .then(it => {
          if (it?.success) {
            setTaskCompleteData(it?.result);
          } else {
            showToast(it?.message);
          }
          setLoading(false);
        })
        .catch(err => {
          showLog({ err });
          setLoading(false);
        });
    }
  }, [route?.params]); // Add route?.params as dependency

  useEffect(() => {
    if (item) {
      setTitle(item?.title);
      setNotes(item?.description);
    }
    if (taskCompleteData) {
      showLog("====DEBUG=====>", taskCompleteData);
      setDates([...taskCompleteData?.dates]);
      setTiming([...taskCompleteData?.timings]);
      setRepeat(taskCompleteData?.repeatDays);
      setEarlyRemind(taskCompleteData?.earlyReminder);
    }
  }, [taskCompleteData, item]);

  // Cleanup effect when component unmounts
  useEffect(() => {
    return () => {
      // Reset all state when component unmounts
      setTitle('');
      setDays('Everyday');
      setDuration('');
      setIsModalVisible(false);
      setOpenTime(false);
      setTime(new Date());
      setTiming([]);
      setOpenDate(false);
      setNotes('');
      setDate(new Date());
      setDates([]);
      setRepeat('Never');
      setEarlyRemind('Never');
      setIsDateEnabled(false);
      setIsTimeEnabled(false);
      setTaskCompleteData(null);
      setLoading(false);
    };
  }, []);

  return (
    <>
      <CommonHeader title="Add Reminders" navigation={navigation} />

      <View style={styles.mainConatiner}>
        <KeyboardAwareScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}>
          <View style={{ flex: 1 }}>
            <View style={styles.titleContainer}>
              <View style={{ flex: 1 }}>
                <View style={styles.titleSubContainer}>

                  {/* <Text
                    style={[
                      styles.titleStyle,
                      {
                        fontSize: 12,
                        color: '#B4B4B4',
                        textAlignVertical: 'bottom',
                      },
                    ]}>
                    {title.length}/100
                  </Text> */}
                </View>
                <View style={styles.textInputContainer}>
                  <TextInput
                    style={[styles.textInput]}
                    placeholderTextColor={COLORS.BLACK}
                    value={title}
                    editable={!item}
                    onChangeText={setTitle}
                    maxLength={100}
                    placeholder="Title"
                  />
                </View>
              </View>

            </View>


            <View

              style={[
                styles.textInputContainer,
                { marginTop: 45 },
              ]}>

              <DatePicker
                modal
                open={openDate}
                date={date}
                minimumDate={new Date()}
                onConfirm={date => {
                  // date.setUTCDate(date.getUTCDate());
                  date.setUTCHours(0, 0, 0, 0);
                  // showLog(date.toISOString());
                  setOpenDate(false);
                  showLog(
                    dates,
                    date,
                    dates.some(it => it === date.toISOString()),
                  );
                  if (dates.some(it => it === date?.toISOString())) {
                    showToast('Same date selection are not allowed.');
                    return;
                  }
                  setDates(prev => [...prev, date.toISOString()]);
                  setDate(date);
                }}
                onCancel={() => {
                  setOpenDate(false);
                }}
                mode="date"
              />

              <DatePicker
                modal
                open={openTime}
                date={time}
                onConfirm={time => {
                  setOpenTime(false);
                  showLog("====..............", timing.includes(dayjs(time).format('HH:mm')));
                  if (timing.includes(dayjs(time).format('HH:mm'))) {
                    showToast('Same time selection are not allowed.');
                    return;
                  }
                  if (
                    timing?.some(
                      it => it?.time === dayjs(time).format('HH:mm'),
                    )
                  ) {
                    showToast('Same time selection are not allowed.');
                    return;
                  }
                  setTiming(prev => [...prev, dayjs(time).format('HH:mm')]);

                  setTime(time);

                }}
                onCancel={() => {
                  setOpenTime(false);
                }}
                mode="time"
              />
              <View style={{ marginVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'column', gap: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
                    <View style={{ flexDirection: 'row', gap: 10 }}>

                      <Image source={IMAGES.DATE_ICON} style={{ width: 20, height: 20 }} />
                      <Text style={styles.titleStyle}>Date</Text>
                    </View>
                    <Switch
                      trackColor={{ false: "#767577", true: "#09AE1A" }}
                      thumbColor={"#f4f3f4"}
                      ios_backgroundColor="#E9E9E9"
                      onValueChange={(value) => {
                        setIsDateEnabled(value);
                        if (value) {  // If toggle is switched ON
                          setOpenDate(true);  // Open the DatePicker
                        }
                      }}
                      value={isDateEnabled}
                    />
                  </View>

                  {dates.length > 0 && (
                    <View style={{ marginTop: 10 }}>
                      {dates.sort((a, b) => {
                        const timeA = new Date(a);
                        const timeB = new Date(b);
                        return timeA - timeB;
                      })?.map((item, index) => (
                        <View
                          key={index}
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginVertical: 5,
                            paddingHorizontal: 12
                          }}>
                          <Text
                            style={[
                              styles.titleStyle,
                              {
                                color: '#c92f38',
                                fontSize: 16,
                                paddingHorizontal: 12
                              },
                            ]}>
                            {dayjs(item).isValid()
                              ? dayjs(item).format('D/MM/yy')
                              : item}
                          </Text>
                          <TouchableOpacity
                            onPress={() => {
                              const newDates = dates.filter((_, idx) => idx !== index);
                              setDates(newDates);
                              // If this was the last time entry, turn off the switch
                              if (newDates.length === 0) {
                                setIsDateEnabled(false);
                              }
                            }}
                            style={{
                              padding: 5,
                              marginLeft: 10
                            }}>
                            <Text style={{ color: '#c92f38', fontSize: 16 }}>✕</Text>
                          </TouchableOpacity>
                        </View>
                      ))}
                      <TouchableOpacity
                        onPress={() => {
                          setOpenDate(true);
                        }}
                        style={{
                          justifyContent: 'center',
                          alignItems: 'center',
                          paddingVertical: 8,
                          paddingHorizontal: 20, // Add horizontal padding
                          marginTop: 5,
                          backgroundColor: "#E9E9E9",
                          borderRadius: 5,
                          alignSelf: 'center', // Center the button
                          width: 80, // Set a fixed width for the button
                        }}>
                        <Text style={{
                          color: COLORS.BLACK,
                          fontSize: 14,
                          fontFamily: FONTS.FONT_REGULAR
                        }}>
                          Add
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}






                  <View
                    style={{
                      height: 1,
                      backgroundColor: '#000000',
                      width: '100%',
                      marginVertical: 5,
                    }}
                  />

                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
                    <View style={{ flexDirection: 'row', gap: 10 }}>

                      <Image source={IMAGES.TIME} style={{ width: 20, height: 20 }} />
                      <Text style={styles.titleStyle}>Time</Text>
                    </View>
                    <Switch
                      trackColor={{ false: "#767577", true: "#09AE1A" }}
                      thumbColor={"#f4f3f4"}
                      ios_backgroundColor="#E9E9E9"
                      onValueChange={(value) => {
                        setIsTimeEnabled(value);
                        if (value) {  // If toggle is switched ON
                          setOpenTime(true);  // Open the DatePicker
                        }
                      }}
                      value={isTimeEnabled}
                    />
                  </View>
                  {timing.length > 0 && (
                    <View style={{ marginTop: 10 }}>
                      {timing
                        ?.sort((a, b) => {
                          const timeA = typeof a === 'string' ? convertTo24Hour(a) : convertTo24Hour(a?.time);
                          const timeB = typeof b === 'string' ? convertTo24Hour(b) : convertTo24Hour(b?.time);
                          const dateA = new Date(`2022-01-01T${timeA}`).getTime();
                          const dateB = new Date(`2022-01-01T${timeB}`).getTime();
                          return dateA - dateB;
                        })
                        ?.map((item, index) => (
                          <View
                            key={index}
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginVertical: 5,
                              paddingHorizontal: 12
                            }}>
                            <Text
                              style={[
                                styles.titleStyle,
                                {
                                  color: '#c92f38',
                                  fontSize: 16,
                                },
                              ]}>
                              {dayjs(item?.time || item, 'HH:mm').format('hh:mm A')}
                            </Text>

                            <TouchableOpacity
                              onPress={() => {
                                const newTiming = timing.filter((_, idx) => idx !== index);
                                setTiming(newTiming);
                                // If this was the last time entry, turn off the switch
                                if (newTiming.length === 0) {
                                  setIsTimeEnabled(false);
                                }
                              }}
                              style={{
                                padding: 5,
                                marginLeft: 10
                              }}>
                              <Text style={{ color: '#c92f38', fontSize: 16 }}>✕</Text>
                            </TouchableOpacity>
                          </View>
                        ))}

                      <TouchableOpacity
                        onPress={() => {
                          setOpenTime(true);
                        }}
                        style={{
                          justifyContent: 'center',
                          alignItems: 'center',
                          paddingVertical: 8,
                          paddingHorizontal: 20,
                          marginTop: 5,
                          backgroundColor: "#E9E9E9",
                          borderRadius: 5,
                          alignSelf: 'center',
                          width: 80,
                        }}>
                        <Text style={{
                          color: COLORS.BLACK,
                          fontSize: 14,
                          fontFamily: FONTS.FONT_REGULAR
                        }}>
                          Add
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

              </View>
            </View>

            <View style={{ marginTop: 20 }}>
              <DropdownComponent
                // disable={isDelete}
                title={'Repeat'}
                modalType={true}
                valueNew={daysList[repeat]?.value}
                dataNew={daysList}
                setValueNew={setRepeat}
              />
            </View>



            <View >
              <DropdownComponent
                title={'Remind me before'}
                // disable={isDelete}
                modalType={true}
                valueNew={earlyReminder[earlyRemind]?.label}
                dataNew={earlyReminder}
                setValueNew={setEarlyRemind}

              />
            </View>



            <View style={{ marginTop: 25 }}>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                editable={!item}
                placeholder="Notes"
                placeholderTextColor={COLORS.BLACK}
                multiline={true}
                textAlignVertical="top"
                style={{
                  borderWidth: 0.5,
                  borderColor: COLORS.GRAY_29,
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingTop: 12,
                  paddingBottom: 10,
                  fontSize: 16,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: COLORS.BLACK,
                  marginBottom: 10,
                  minHeight: 150
                }} />
            </View>

            {isDelete && (
              <TouchableOpacity
                style={{ marginBottom: 20 }}
                onPress={handleDelete}>
                <Text
                  style={[
                    styles.titleStyle,
                    { color: COLORS.PRIMARY_COLOR, marginTop: 20 },
                  ]}>
                  Delete Reminder
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={{
                marginVertical: 25,
                bottom: 10,
                alignItems: 'center',
                shadowColor: '#000',
                shadowOffset: {
                  width: 0,
                  height: 2,
                },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
              }}>
              <TouchableOpacity
                onPress={() => {
                  FormSuccess();
                  createNewTask()
                }}>
                <Image
                  source={IMAGES.SELECT_ADD_REMINDER_ICON}
                  style={{
                    height: 80,
                    width: 80,
                  }}
                />
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        </KeyboardAwareScrollView>


      </View>
      {isModalVisible && (
        <DurationSelectModal
          isModalVisible={isModalVisible}
          setIsModalVisible={setIsModalVisible}
          value={duration}
          setValue={setDuration}
        />
      )}
    </>
  );
};

export default AddTask;

const styles = StyleSheet.create({
  mainConatiner: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
    paddingHorizontal: 25,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
  },
  titleSubContainer: {
    flexDirection: 'row',
    paddingVertical: 3,
    justifyContent: 'space-between',
  },
  titleStyle: {
    fontSize: 18,
    fontFamily: FONTS.FONT_REGULAR,
    // color: COLORS.GRAY_29,
    color: COLORS.BLACK,
    marginLeft: 10,
    fontWeight: '500'
  },
  textInputContainer: {
    borderWidth: 0.5,
    borderRadius: 8,
    borderColor: COLORS.GRAY_29,
    marginTop: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    paddingLeft: 24,
  },
  textInput: {
    color: COLORS.BLACK,
    fontSize: 18,
    fontFamily: FONTS.FONT_REGULAR,
    paddingVertical: 13,
    fontWeight: '500',
  },
  mainButtonStyle: {
    paddingTop: 8,
    paddingBottom: 7,
    alignSelf: 'flex-start',
    paddingHorizontal: 64,
    marginTop: 10,
  },
  buttonContainer: {
    flexDirection: 'row',
    paddingVertical: 10,
  },
  boxShadow: {
    backgroundColor: '#FFFFFFE5',
    // height:50,
    marginHorizontal: -25,
    paddingHorizontal: 25,

    ...Platform.select({
      ios: {
        shadowColor: '#0A0A0A',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  boxShadow2: {
    backgroundColor: '#FFFFFFE5',
    height: 50,
    marginHorizontal: -25,
    // paddingHorizontal: 25,

    ...Platform.select({
      ios: {
        shadowColor: '#0A0A0A',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
      },
    }),
  },
});
