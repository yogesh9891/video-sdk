import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Platform,
  ScrollView,
  Linking,
} from 'react-native';
import React, {useState, useEffect} from 'react';
import CustomHeader from '../../components/customHeader';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';
import IMAGES from '../../constants/Images';
import MainButton from '../../components/ButtonComponent/MainButton';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';
import {checkAndUncheck, getTaskDetails} from './RemedyScreenAPI';
import {showLog} from '../../util/Utility';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import Hyperlink from 'react-native-hyperlink';
import { useAnalytics } from '../../hooks/useAnalytics';
const RemedyDetailScreen = ({navigation, route}) => {
  const {logEvent} = useAnalytics("Remedies_Detail_Screen");

  const [index, setIndex] = useState(0);
  const handleIndex = () => {
    if (index == 2) {
      setIndex(0);
      return;
    }
    setIndex(index + 1);
  };
  const renderTask = (item) => {
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginHorizontal: 24,
          borderBottomWidth: 0.5,
          paddingBottom: 15,
          paddingRight: 10,
          borderColor: '#00000080',
          marginTop: 12,
        }}>
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <TouchableOpacity
            onPress={()=>{
              checkUncheck({timeId:item?.id,status:item?.status===0?2:item?.status===1?2:1})
            }}
            style={{
              height: 40,
              width: 40,
              borderWidth: 0.7,
              borderColor: COLORS.GRAY_29,
              borderRadius: 6,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            {item?.status == 2 && (
              <Image
                source={IMAGES.TICK_ICON}
                style={{height: 28, width: 28}}
                resizeMode="contain"
              />
            )}
            {item?.status == 1 && (
              <Image
                source={IMAGES.CLOSE_ICON}
                tintColor={COLORS.PRIMARY_COLOR}
                style={{height: 28, width: 28}}
                resizeMode="contain"
              />
            )}
          </TouchableOpacity>
          <View style={{marginLeft: 20}}>
            <Text style={styles.textStyle}>{title}</Text>
            <Text
              style={[styles.textStyle, {fontSize: 16, color: COLORS.BLACK}]}>
              {dayjs(item?.time,'HH:mm').format('hh:mm A')}
            </Text>
          </View>
        </View>
        <Text style={[styles.textStyle, {color: '#4A4A4A66'}]}>{item?.status===2?`Done`:item?.status===1?'Miss':'Pending'}</Text>
      </View>
    );
  };
  const daysList = [
    {label: 'Never', value: 'Never'},
    {label: 'Every Day', value: 'Every Day'},
    {label: 'Every Week', value: 'Every Week'},
    {label: 'Every 2 weeks', value: 'Every 2 weeks'},
    {label: 'Every Month', value: 'Every Month'},
    {label: 'Every Year', value: 'Every Year'},
  ];
  const earlyReminder = [
    {label: 'None', value: 'Never'},
    {label: 'At the time of event', value: 'Every Day'},
    {label: '5 minutes before', value: 'Every Week'},
    {label: '10 minutes before', value: 'Every 2 weeks'},
    {label: '15 minutes before', value: 'Every Month'},
    {label: '30 minutes before', value: 'Every Year'},
    {label: '1 hour before', value: 'Every Day'},
    {label: '2 hour before', value: 'Every Week'},
    {label: '1 day before', value: 'Every 2 weeks'},
    {label: '2 days before', value: 'Every Month'},
    {label: '1 week before', value: 'Every Year'},
  ];
  const isDelete = route?.params?.delete;
  const taskData = route?.params?.data;

  const [taskCompleteData, setTaskCompleteData] = useState(null);
  showLog("qwerty56789",taskData);
  useEffect(() => {
    if (taskData) {
      getTaskData()
    }
  }, []);
showLog(dayjs('14:20', 'HH:mm').format('hh:mm A'))
  const checkUncheck=({timeId,status})=>{
    console.log("timeId====>",timeId)
    console.log("taskId====>",taskData?.id)

    const body=new FormData();
    body.append("taskRemedyId",taskData?.id);
    body.append("timeId",timeId)
    body.append("status",status)
    checkAndUncheck(body).then(item=>{
      if(item?.success){
        getTaskData()
      }
    }).catch(err=>{
      showLog(err);
    })
  }

  const getTaskData=()=>{
    getTaskDetails(taskData?.id)
        .then(it => {
          showLog(JSON.stringify(it?.result));
          setTaskCompleteData(it?.result);
        })
        .catch(err => {
          showLog({err});
        });
  }
  // showLog(taskCompleteData)
  const [title, setTitle] = useState(taskData?.title || '');
  const [days, setDays] = useState('Everyday');
  const [duration, setDuration] = useState(taskData?.days || '');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [openTime, setOpenTime] = useState(false);
  const [time, setTime] = useState(new Date());
  const [timing, setTiming] = useState([]);
  const [openDate, setOpenDate] = useState(false);
  const [date, setDate] = useState(new Date());
  const [dates, setDates] = useState([]);
  const [repeat, setRepeat] = useState('Never');
  const [earlyRemind, setEarlyRemind] = useState('Never');
  const [todayDate, setTodayDate] = useState(false);
  useEffect(() => {
    if (taskCompleteData) {
      setDates([...taskCompleteData?.dates]);
      setTiming([...taskCompleteData?.timings]);
      setRepeat(taskCompleteData?.repeatDays);
      setEarlyRemind(taskCompleteData?.earlyReminder);
      const today = new Date().toISOString().split('T')[0]; // Get today's date in YYYY-MM-DD format

      const remainingDate = taskCompleteData?.remainingDates[0];

      const isToday = remainingDate
        ? remainingDate.split('T')[0] === today
        : false;
      showLog(today,remainingDate,isToday,taskCompleteData?.remainingDates);
      setTodayDate(isToday);
    }
  }, [taskCompleteData]);
  return (
    <CustomHeader
      ch1={true}
      navigation={navigation}
      commonHeading={title || 'Remedy_01'}
      rightButton={'Edit'}
      onPressRightButton={() =>
        navigation.navigate(NAVIGATION_KEYS.ADD_TASK_SCREEN, {
          delete: true,
          data: taskData,
        })
      } style={{backgroundColor:COLORS.WHITE}}>
      <View style={styles.mainContainer}>
        <View style={{flex: 1}}>
          <ScrollView showsVerticalScrollIndicator={false}>
          {taskData?.orderNotesRemedyId &&
          <View >
        <View style={styles.viewTopContainer}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Image
              style={{height: 38, width: 38, marginRight: 11}}
              source={IMAGES.OM_CHANTING_ICON}
            />
            <Text
              style={{
                color: COLORS.GRAY_29,
                fontSize: 16,
                fontFamily: FONTS.FONT_REGULAR,
              }}>
              {taskData?.orderNotesRemedyId?.title}
            </Text>
          </View>
        </View>
        <View style={styles.viewMiddleContainer}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 18,
              color: COLORS.GRAY_29,
            }}>
            {taskData?.orderNotesRemedyId?.areaOfConcern}
          </Text>
          {/* <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: COLORS.GRAY_29,
              marginTop: 10,
            }}>
            Health
          </Text> */}
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: '#4A4A4A80',
            }}>
            {taskData?.orderNotesRemedyId?.remedy}
          </Text>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: COLORS.GRAY_29,
              marginTop: 10,
            }}>
            Description
          </Text>
          <Hyperlink onPress={(url,text)=>{
        Linking.openURL(url);
      }} linkDefault={Platform.OS === 'android'?false:true} linkStyle={{color: 'blue'}}>
          <Text
            style={{
              fontFamily: FONTS.FONT_REGULAR,
              fontSize: 16,
              color: '#4A4A4A80',
            }}>
            {taskData?.orderNotesRemedyId?.description}
          </Text>
          </Hyperlink>
        </View>
      </View>}
          {todayDate &&
          <View>
            <View style={[styles.remindersHeaderContainer,{marginTop:5}]}>
              <Text style={[styles.greetingStyle, {color: COLORS.GRAY_29}]}>
                Today’s Task
              </Text>
            </View>

            {timing.map(item => {
              return renderTask(item);
            })}
            </View>}
            {/* {title:"Date",data:dates},
            {title:"Timing",data:timing}, */}
            <View style={styles.remindersHeaderContainer} />

            <View style={{marginHorizontal: 24, marginTop: 15}}>
              <Text
                style={{
                  fontSize: 16,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: '#4A4A4A80',
                }}>
                Title
              </Text>
              <Text
                style={{
                  fontSize: 20,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: COLORS.GRAY_29,
                }}>
                {title}
              </Text>
            </View>
            <View style={{marginHorizontal: 24, marginTop: 15}}>
              <Text
                style={{
                  fontSize: 16,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: '#4A4A4A80',
                }}>
                Date
              </Text>
              <Text
                style={{
                  fontSize: 20,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: COLORS.GRAY_29,
                }}>
                {dates?.map(
                  (it, index) =>
                    `${dayjs(it).format('D MMM YY')}${
                      index === dates.length - 1 ? '' : ','
                    } `,
                )}
              </Text>
            </View>
            <View style={{marginHorizontal: 24, marginTop: 15}}>
              <Text
                style={{
                  fontSize: 16,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: '#4A4A4A80',
                }}>
                Timings
              </Text>
              <Text
                style={{
                  fontSize: 20,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: COLORS.GRAY_29,
                }}>
                {timing?.map(
                  (it, index) =>
                    `${dayjs(it?.time,'HH:mm').format('hh:mm A')}${index === timing.length - 1 ? '' : ','} `,
                )}
              </Text>
            </View>
            {/* <View style={{marginHorizontal: 24, marginTop: 15}}>
              <Text
                style={{
                  fontSize: 16,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: '#4A4A4A80',
                }}>
                Repeat
              </Text>
              <Text
                style={{
                  fontSize: 20,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: COLORS.GRAY_29,
                }}>
                {daysList[repeat]?.label}
              </Text>
            </View> */}
            <View style={{marginHorizontal: 24, marginTop: 15,marginBottom:30}}>
              <Text
                style={{
                  fontSize: 16,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: '#4A4A4A80',
                }}>
                Early Reminder
              </Text>
              <Text
                style={{
                  fontSize: 20,
                  fontFamily: FONTS.FONT_REGULAR,
                  color: COLORS.GRAY_29,
                }}>
                {earlyReminder[earlyRemind]?.label}
              </Text>
            </View>
          </ScrollView>
        </View>
        {/* <View style={styles.buttonContainer}>
          <MainButton
            title={'Cancel'}
            onPress={() => navigation.goBack()}
            textStyle={{color: COLORS.GRAY_29}}
            containerStyle={{
              flex: 1,
              marginRight: 7,
              borderRadius: 30,
              backgroundColor: '#E2E2E2',
            }}
          />
          <MainButton
            title={'Save'}
            containerStyle={{flex: 1, marginLeft: 7, borderRadius: 30}}
          />
        </View> */}
      </View>
    </CustomHeader>
  );
};

export default RemedyDetailScreen;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
  },
  viewTopContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    // justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: '#4A4A4A80',
    marginTop: 19,
    marginHorizontal: 25,
    padding: 14,
    paddingTop: 11,
    paddingBottom: 7,
    borderTopStartRadius: 16,
    borderTopEndRadius: 16,
  },
  viewMiddleContainer: {
    borderRightWidth: 0.5,
    borderLeftWidth: 0.5,
    borderBottomWidth: 0.5,
    marginHorizontal: 25,
    borderColor: '#4A4A4A80',
    paddingHorizontal: 21,
    borderBottomStartRadius: 16,
    borderBottomEndRadius: 16,
    paddingBottom: 29,
    paddingTop: 11,
  },
  remindersHeaderContainer: {
    backgroundColor: COLORS.BACKGROUND_COLOR,
    // marginHorizontal: -25,
    paddingTop: 13,
    paddingBottom: 12,
    paddingHorizontal: 25,
    marginTop: 22,
  },
  greetingStyle: {
    fontSize: 16,
    fontFamily: FONTS.FONT_REGULAR,
    color: `${COLORS.GRAY_29}80`,
    marginTop: 4,
  },
  textStyle: {
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 18,
    color: '#00000080',
  },
  buttonContainer: {
    flexDirection: 'row',
    paddingBottom: 20,
    marginHorizontal: 24,
    marginTop: 10,
  },
  viewDownContainer: {
    flexDirection: 'row',
    borderRightWidth: 0.5,
    borderLeftWidth: 0.5,
    borderBottomWidth: 0.5,
    marginHorizontal: 25,
    borderColor: '#4A4A4A80',
    padding: 14,
    borderBottomStartRadius: 16,
    borderBottomEndRadius: 16,
    justifyContent: 'space-between',
  },
});

