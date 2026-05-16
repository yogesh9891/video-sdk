import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Modal,
  TouchableWithoutFeedback,
  Platform,
  Alert,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import COLORS from '../../constants/Colors';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import { checkAndUncheck, getRemedyTask, getTask } from './RemedyScreenAPI';
import { showLog } from '../../utils/functions/commons';
import { useIsFocused } from '@react-navigation/native';
import { useSelector } from 'react-redux';
// import { useAnalytics } from '../../hooks/useAnalytics';
import { StatusBar } from 'react-native';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import { FormSuccess, handlePress } from '../HomeScreen/home';
import { _appScreens } from '../_names';
const limit = 10;
const RemedyScreen = ({ navigation }) => {
  // const { logEvent } = useAnalytics('Remedy_starting_page');
  const [noRemedies, setNoRemedies] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [checkedItems, setCheckedItems] = useState({});
  const [expandedItems, setExpandedItems] = useState({});

  const toggleDescription = (itemId, timingId) => {
    const key = `${itemId}_${timingId}`;
    setExpandedItems(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const appologiseView = () => {
    return (
      <>
        <View style={styles.appologiseMainContainer}>
          <View style={styles.appologiseContainer}>
            <Text
              style={[
                styles.greetingStyle,
                { color: COLORS.GRAY_29, marginRight: 10 },
              ]}>
              •
            </Text>
            <Text style={[styles.greetingStyle, { color: COLORS.GRAY_29 }]}>
              Apologies, but it seems we couldn't find any specific remedies for
              you.
            </Text>
          </View>
          <View style={styles.appologiseContainer}>
            <Text
              style={[
                styles.greetingStyle,
                { color: COLORS.GRAY_29, marginRight: 10 },
              ]}>
              •
            </Text>
            <Text style={[styles.greetingStyle, { color: COLORS.GRAY_29 }]}>
              To address the issues you're dealing with, we recommend consulting
              our astrologers.
            </Text>
          </View>

        </View>
        {showModal === false && <TouchableOpacity
          style={{
            position: 'absolute',
            bottom: 40,
            left: '50%',
            transform: [{ translateX: -32.5 }],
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
              handlePress();
              navigation.navigate(_appScreens.addTask)
            }}>
            <Image
              source={IMAGES.ADD_REMEDY_ICON}
              style={{
                height: 65,
                width: 65,
              }}
            />
          </TouchableOpacity>
        </TouchableOpacity>}
      </>
    );
  };
  const isFoccused = useIsFocused();
  const [taskList, setTaskList] = useState([]);
  const [taskListTotal, setTaskListTotal] = useState(0);
  const [greeting, setGreeting] = useState('Good Morning!');
  const [totalSuggested, setTotalSuggested] = useState(0);
  const userData = useSelector(item => item?.userData?.userData);
  let [page, setPage] = useState(1);
  let [page1, setPage1] = useState(1);

  const checkUncheck = async ({ taskRemedyId, status, timeId }) => {
    try {
      console.log("taskRemedyId=====>", taskRemedyId)
      console.log("status=====>", status)
      console.log("timeId=====>", timeId)
      const body = new FormData();
      body.append("taskRemedyId", taskRemedyId);
      body.append("timeId", timeId);
      body.append("status", status); // 2 for completed, 1 for uncompleted
      console.log("body=====>", body)
      await checkAndUncheck(body).then(response => {
        console.log("response=====>", response)
        if (response?.success) {
          setCheckedItems(prev => ({
            ...prev,
            [`${taskRemedyId}_${timeId}`]: status
          }));
          getList()
        }
      }).catch(err => {
        showLog(err);
      });
    } catch (err) {
      console.log("err=====>", err)
      showLog(err);
    }
  }



  const getList = () => {
    getTask({ limit: limit, page: page1 })
      .then(item => {
        if (item?.success) {
          if (taskList?.length > 0 && page1 > 1) {
            setTaskListTotal(item?.data?.total);
            setTaskList(it => [...it, ...item?.data?.list]);
          } else {
            setTaskListTotal(item?.data?.total);
            setTaskList(item?.data?.list);
          }
        } else if (item?.code == 404 && !isSigningOut) {
          signOut({ navigation });
          setIsSigningOut(true);
          return;
        }
      })
      .catch(error => {
        showLog(error);
      });
  };

  const getSuggestedRemedy = () => {
    getRemedyTask({ page, limit })
      .then(it => {
        console.log("it=33333====>", it)
        if (it?.success) {
          setTotalSuggested(it?.data?.total);
          if (it?.data?.total > 0) setNoRemedies(false);
        }
      })
      .catch(err => {
        console.log("err=====>", err)
        showLog(it);
      });
  };
  useEffect(() => {
    getList();
    getSuggestedRemedy();
    let greet = getTimeOfDay();
    setGreeting(greet);
  }, [isFoccused]);


  const handleCheckedItems = async (item, timing) => {
    await checkUncheck({
      taskRemedyId: item?.id,
      status: timing.status === 0 ? 2 : timing.status === 1 ? 2 : 1,
      timeId: timing.id
    });
  }

  const reminderView = () => {
    return (
      <View style={styles.mainContentContainer}>
        {/* Scrollable Content Container */}
        <View style={styles.scrollableContainer}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1 }}
          >
            <View style={styles.remindersHeaderContainer}>
              <Text style={[styles.greetingStyle, { fontSize: 18 }]}>
                Reminders
              </Text>
            </View>

            <View style={{}}>
              <FlatList
                scrollEnabled={false}
                data={taskList}
                renderItem={({ item }) => {
                  const todayDate = dayjs().format('YYYY-MM-DD');

                  // Check if any date in the dates array is today or earlier
                  const matchingDate = item?.dates?.find(date =>
                    dayjs(date).format('YYYY-MM-DD') <= todayDate
                  );

                  const hasValidDate = matchingDate !== undefined;

                  // Filter timings with status 0 or 1
                  const pendingTimings = item?.timings?.filter(timing =>
                    timing.status === 0 || timing.status === 1
                  );

                  if (hasValidDate && pendingTimings && pendingTimings.length > 0) {
                    return (
                      pendingTimings.map((timing, index) => (
                        <View key={timing.id || index}>
                          <TouchableOpacity
                            style={styles.taskContainer}>
                            <View
                              style={{
                                flex: 1,
                                flexDirection: 'row',
                                alignItems: 'center',
                              }}>
                              <TouchableOpacity
                                onPress={() => {
                                  handleCheckedItems(item, timing)
                                }}
                                style={{
                                  height: 20,
                                  width: 20,
                                  borderRadius: 20,
                                  borderWidth: 2,
                                  borderColor: checkedItems[`${item.id}_${timing.id}`] ? '#c92f38' : COLORS.BLACK,
                                  backgroundColor: checkedItems[`${item.id}_${timing.id}`] ? '#c92f38' : 'transparent',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                }}>
                                {checkedItems[`${item.id}_${timing.id}`] && (
                                  <Text style={{
                                    color: '#FFFFFF',
                                    fontSize: 16,
                                    fontWeight: 'bold'
                                  }}>
                                    ✓
                                  </Text>
                                )}
                              </TouchableOpacity>
                              <View style={{ marginLeft: 11, flex: 1 }}>
                                <Text
                                  style={[
                                    styles.greetingStyle,
                                    { color: COLORS.BLACK, marginTop: 0, marginLeft: 10 },
                                  ]}>
                                  {item?.title}
                                </Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 5 }}>
                                  <Text
                                    style={{
                                      color: '#c92f38',
                                      fontSize: 12,
                                      fontFamily: FONTS.FONT_REGULAR,
                                      marginLeft: 10,
                                      marginTop: 2,
                                      fontWeight: '600'
                                    }}>
                                    {/* Display the actual matching date */}
                                    {dayjs(matchingDate).format('DD-MM-YYYY')}
                                  </Text>
                                  <Text
                                    style={{
                                      color: '#c92f38',
                                      fontSize: 12,
                                      fontFamily: FONTS.FONT_REGULAR,
                                      marginLeft: 10,
                                      marginTop: 2,
                                      fontWeight: '600'
                                    }}>
                                    {timing?.time}
                                  </Text>
                                </View>
                              </View>
                              {item?.description && (
                                <TouchableOpacity
                                  onPress={() => toggleDescription(item.id, timing.id)}
                                  style={{
                                    padding: 8,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                  }}>
                                  <Text style={{
                                    fontSize: 18,
                                    color: '#c92f38',
                                    transform: [{ rotate: expandedItems[`${item.id}_${timing.id}`] ? '180deg' : '0deg' }]
                                  }}>
                                    ▼
                                  </Text>
                                </TouchableOpacity>
                              )}
                            </View>
                          </TouchableOpacity>
                          {item?.description && expandedItems[`${item.id}_${timing.id}`] && (
                            <View style={styles.descriptionContainer}>
                              <Text style={styles.descriptionText}>
                                {item.description}
                              </Text>
                            </View>
                          )}
                        </View>
                      ))
                    );
                  }
                  return null;
                }}
                contentContainerStyle={{ paddingBottom: 20 }}
              />
            </View>

            <View style={styles.remindersHeaderContainer}>
              <Text style={[styles.greetingStyle, { fontSize: 18 }]}>Completed</Text>
            </View>

            <View style={{}}>
              <FlatList
                scrollEnabled={false}
                data={taskList}
                renderItem={({ item }) => {

                  const todayDate = dayjs().format('YYYY-MM-DD');

                  // Check if any date in the dates array matches today's date
                  const hasMatchingDate = item?.dates?.some(date =>
                    dayjs(date).format('YYYY-MM-DD') === todayDate
                  );

                  // Filter timings that are completed (status 2) and task has today's date
                  const completedTodayTimings = hasMatchingDate ?
                    item?.timings?.filter(timing => timing.status === 2) : [];

                  if (completedTodayTimings && completedTodayTimings.length > 0) {
                    return (
                      completedTodayTimings.map((timing, index) => (
                        <View key={timing.id || index}>
                          <TouchableOpacity
                            style={styles.taskContainer}>
                            <View
                              style={{
                                flex: 1,
                                flexDirection: 'row',
                                alignItems: 'center',
                              }}>
                              <TouchableOpacity
                                style={{
                                  height: 25,
                                  width: 25,
                                  borderRadius: 20,
                                  borderWidth: 2,
                                  borderColor: '#c92f38',
                                  backgroundColor: '#c92f38',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                }}>
                                <Text style={{
                                  color: '#FFFFFF',
                                  fontSize: 16,
                                  fontWeight: 'bold'
                                }}>
                                  ✓
                                </Text>
                              </TouchableOpacity>
                              <View style={{ marginLeft: 11, flex: 1 }}>
                                <Text
                                  style={[
                                    styles.greetingStyle,
                                    { color: COLORS.BLACK, marginTop: 0, marginLeft: 10 },
                                  ]}>
                                  {item?.title}
                                </Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 5 }}>
                                  <Text
                                    style={{
                                      color: '#c92f38',
                                      fontSize: 12,
                                      fontFamily: FONTS.FONT_REGULAR,
                                      marginLeft: 10,
                                      marginTop: 5,
                                      fontWeight: '600'
                                    }}>
                                    {/* Display today's date since we're showing today's tasks */}
                                    {dayjs(todayDate).format('DD-MM-YYYY')}
                                  </Text>
                                  <Text
                                    style={{
                                      color: '#c92f38',
                                      fontSize: 12,
                                      fontFamily: FONTS.FONT_REGULAR,
                                      marginLeft: 10,
                                      marginTop: 5,
                                      fontWeight: '600'
                                    }}>
                                    {timing?.time}
                                  </Text>
                                </View>
                              </View>
                              {item?.description && (
                                <TouchableOpacity
                                  onPress={() => toggleDescription(item.id, timing.id)}
                                  style={{
                                    padding: 8,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                  }}>
                                  <Text style={{
                                    fontSize: 18,
                                    color: '#c92f38',
                                    transform: [{ rotate: expandedItems[`${item.id}_${timing.id}`] ? '180deg' : '0deg' }]
                                  }}>
                                    ^
                                  </Text>
                                </TouchableOpacity>
                              )}
                            </View>
                          </TouchableOpacity>
                          {item?.description && expandedItems[`${item.id}_${timing.id}`] && (
                            <View style={styles.descriptionContainer}>
                              <Text style={styles.descriptionText}>
                                {item.description}
                              </Text>
                            </View>
                          )}
                        </View>
                      ))
                    );
                  }
                  return null;
                }}
                contentContainerStyle={{ paddingBottom: 20 }}
              />
            </View>
          </ScrollView>
        </View>

        {/* Fixed Button Container */}
        <View style={styles.addButtonContainer}>
          <TouchableOpacity
            onPress={() => {
              handlePress();
              navigation.navigate(_appScreens.addTask)
            }}
            style={styles.addButton}>
            <Image
              source={IMAGES.ADD_REMEDY_ICON}
              style={{
                height: 50,
                width: 50,
              }}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  };
  const getTimeOfDay = () => {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) {
      return 'Good Morning!';
    } else if (hour >= 12 && hour < 18) {
      return 'Good Afternoon!';
    } else {
      return 'Good Evening!';
    }
  };

  return (
    <>
      <View style={styles.mainContainer}>
        <View style={{ position: 'relative', backgroundColor: '#c92f38', height: 350, width: '100%' }}>
        </View>

        <View style={{
          position: 'absolute',
          top: Platform.OS === 'ios' ? (StatusBar.currentHeight || 0) + 50 : (10),
          left: 20,
          zIndex: 2,
          width: '90%'
        }}>

          <TouchableOpacity
            onPress={() => {
              handlePress();
              navigation.goBack()
            }}
            style={{
              padding: 10,
            }}>
            <Image
              style={{
                height: 45,
                width: 45,
              }}
              source={IMAGES.NEW_BACK_ICON}
              resizeMode="contain"
            />
          </TouchableOpacity>
          <Text style={{
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 16,
            marginTop: 12,
            color: COLORS.WHITE,
            opacity: 0.5,
          }}>

            TODAY'S REMINDERS
          </Text>

          <Text style={
            { color: COLORS.WHITE, fontSize: 24, fontFamily: FONTS.FONT_REGULAR, fontWeight: '500', marginTop: 10 }
          }>No reminders</Text>

          <TouchableOpacity onPress={() => {
            handlePress();
            if (noRemedies) {
              setShowModal(true);
            } else {
              navigation.navigate(_appScreens.Remedies);
            }
          }} style={styles.suggestedRemedyContainer}>
            <Image
              style={{ height: 25, width: 25, marginRight: 15 }}
              source={IMAGES.SUGGESTED_REMEDY}
            />
            <View style={{ flex: 1, marginRight: 20 }}>
              <Text style={[styles.greetingStyle, { color: COLORS.GRAY_29 }]}>
                Suggested Remedy
              </Text>
            </View>
            <View

            >
              <Image
                style={{ height: 30, width: 30 }}
                source={
                  IMAGES.REMEDY_NEXT_ICON
                }
              />
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {
            handlePress();
            navigation.navigate("app", { screen: _appScreens.generalRemedies });

          }} style={styles.suggestedRemedyContainer}>
            <Image
              style={{ height: 25, width: 28, marginRight: 15 }}
              source={IMAGES.MY_REMEDIES}
            />
            <View style={{ flex: 1, marginRight: 20 }}>
              <Text style={[styles.greetingStyle, { color: COLORS.GRAY_29 }]}>
                My Remedies
              </Text>
            </View>
            <View

            >
              <Image
                style={{ height: 30, width: 30 }}
                source={
                  IMAGES.REMEDY_NEXT_ICON
                }
              />
            </View>
          </TouchableOpacity>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginTop: 30,
            }}>
          </View>
        </View>

        <View style={{ flex: 1 }}>
          {/* <View style={styles.detailsContainer}>
            <Image
              style={{height: 80, width: 80, borderRadius: 40}}
              source={
                (userData?.profileImage && {uri: userData?.profileImage}) ||
                IMAGES.PROFILE_IMAGE
              }
            />
            <Text style={styles.nameStyle}>{userData?.name || `Dear`}</Text>
            <Text style={styles.greetingStyle}>{greeting}</Text>
          </View> */}

          {taskList && taskList.length === 0 ? appologiseView() : reminderView()}
        </View>
        {/*  */}
        {/* <View style={styles.boxShadow}> */}


        {/* 
        <MainButton
          onPress={() => {
            navigation.navigate(NAVIGATION_KEYS.POPULAR_CONSULTANT_SCREEN, {
              screen1: 'popular',
            });
          }}
          containerStyle={{
            marginVertical: 10,
            borderRadius: 37,
            borderWidth: 0.5,
            // justifyContent:'flex-start',
            borderColor: COLORS.PRIMARY_COLOR,
          }}
          title={'Consult Now'}
        /> */}
      </View>
      {showModal &&
        <Modal animationType="slide" transparent={true} visible={showModal} onDismiss={() => setShowModal(false)}>
          <TouchableWithoutFeedback onPress={() => setShowModal(false)}>
            <View style={{ flex: 1, backgroundColor: '#4A4A4A50' }}>
              <View style={styles.modalContainer}>
                {appologiseView()}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </Modal>}
    </>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
    paddingBottom: 16

  },
  detailsContainer: {
    alignItems: 'center',
    marginTop: 30,
  },
  nameStyle: {
    fontSize: 20,
    fontFamily: FONTS.FONT_REGULAR,
    color: COLORS.GRAY_29,
    marginTop: 15,
  },
  greetingStyle: {
    fontSize: 16,
    fontFamily: FONTS.FONT_REGULAR,
    color: COLORS.BLACK,
    fontWeight: '500',
  },
  suggestedRemedyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0.5,
    borderRadius: 16,
    backgroundColor: COLORS.WHITE,
    borderColor: COLORS.GRAY_29,
    paddingVertical: 10,
    paddingRight: 10,
    paddingLeft: 20,
    marginTop: 25,
  },
  taskContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0.5,
    borderRadius: 16,
    backgroundColor: COLORS.WHITE,
    borderColor: COLORS.GRAY_29,
    paddingVertical: 8,
    paddingRight: 10,
    paddingLeft: 20,
    marginTop: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  appologiseMainContainer: {
    marginTop: 18,
    marginHorizontal: 24,
  },
  appologiseContainer: {
    flexDirection: 'row',
    marginTop: 10,
  },
  remindersHeaderContainer: {
    marginHorizontal: -25,
    paddingTop: 13,
    paddingBottom: 12,
    paddingHorizontal: 25,
  },
  reminderListView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
  },
  noactiveButtonView: {
    paddingTop: 8,
    paddingBottom: 7,
    paddingLeft: 19,
    paddingRight: 18,
    backgroundColor: '#E1E1E1',
    borderRadius: 6,
  },
  activeButtonView: {
    paddingTop: 8,
    paddingBottom: 7,
    paddingLeft: 19,
    paddingRight: 18,
    backgroundColor: COLORS.PRIMARY_COLOR,
    borderRadius: 6,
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
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
    position: 'absolute',
    marginHorizontal: 24,
    elevation: 2,
    paddingHorizontal: 15,
    paddingBottom: 40,
    top: '40%',
    borderRadius: 16
  },
  fixedAddButton: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    backgroundColor: 'transparent',
    zIndex: 1000,
  },
  mainContentContainer: {
    flex: 1,
    marginHorizontal: 24,
    display: 'flex',
    flexDirection: 'column',
  },
  scrollableContainer: {
    flex: 1,
    marginBottom: 85, // Height of button container
  },
  addButtonContainer: {
    height: 60,
    width: '100%',
    position: 'absolute',
    bottom: 0,
    backgroundColor: COLORS.WHITE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  descriptionContainer: {
    backgroundColor: '#f8f8f8',
    marginHorizontal: 6,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: COLORS.GRAY_29,
  },
  descriptionText: {
    fontSize: 14,
    fontFamily: FONTS.FONT_REGULAR,
    color: COLORS.GRAY_29,
    lineHeight: 20,
  },
});

export default RemedyScreen;
