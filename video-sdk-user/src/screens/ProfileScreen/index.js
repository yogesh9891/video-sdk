import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  TextInput,
  Platform,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import CustomHeader from '../../components/customHeader';
import { BlurView } from '@react-native-community/blur';
import IMAGES from '../../constants/Images';
import { responsiveHeight, } from 'react-native-responsive-dimensions';
import DropdownComponent from '../../components/DropdownComponent/index';
import DatePicker from 'react-native-date-picker';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import COLORS from '../../constants/Colors';
import { useSelector, useDispatch } from 'react-redux';
import { updateUserDetails } from '../DetailScreen/DetailScreenApi';
import { setValueInAsyncStorage, showToast, showLog } from '../../utils/functions/commons';
import ActivityLoader from '../../components/ActivityLoader';
import Clipboard from '@react-native-clipboard/clipboard';
import FastImage from 'react-native-fast-image';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import FONTS from '../../constants/Fonts';
import { useAnalytics } from '../../hooks/useAnalytics';
import CameraHeader from '../../components/customHeader/CameraHeader';
import { validateEmail } from '../../utils/Regex';
import { AutoCompleteText } from '../../components/styled';
import { updateUserData } from '../../redux/features/userDetailsSlice';
import useAppSetters from '../../hooks/useAppSetters';

const ProfileScreen = ({ navigation, route }) => {
  const { logEvent } = useAnalytics('Profile');
  const userData = useSelector(item => item?.user?.user);
  const dispatch = useDispatch();
  const { fetchLatestUser } = useAppSetters();
  const [date, setDate] = useState(new Date());
  const [open, setOpen] = useState(false);
  const [checkDate, setcheckDate] = useState(false);
  const [time, setTime] = useState(new Date());
  const [openTime, setOpenTime] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState(userData?.details?.dob);
  const [timeOfBirth, setTimeOfBirth] = useState(userData?.details?.timeOfBirth);
  const [placeOfBirth, setPlaceOfBirth] = useState(userData?.details?.placeOfBirth);
  const [condition, setCondition] = useState(false);
  const [gender, setGender] = useState(userData?.details?.gender);
  const [name, setName] = useState(userData?.name);
  const [email, setEmail] = useState(userData?.details?.email);
  //  const [addressComponents,setAddressComponents]=useState();
  const [autoSelectedCity, setAutoSelectedCity] = useState(userData?.details?.city);
  const [autoSelectedState, setAutoSelectedState] = useState(userData?.details.state);
  const [autoSelectedCountry, setAutoSelectedCountry] = useState(
    userData?.details?.country,
  );
  const [birthSelectedCity, setBirthSelectedCity] = useState('');
  const [birthSelectedState, setBirthSelectedState] = useState('');
  const [birthSelectedCountry, setBirthSelectedCountry] = useState('');
  const [autoSelectedPostalCode, setAutoSelectedPostalCode] = useState(
    userData?.details?.zip,
  );
  const [autoSelectedLocality, setAutoSelectedLocality] = useState(
    userData?.details?.address,
  );
  const [cameraOpen, setCameraOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState([]);
  const [loading, setLoading] = useState(false);

  const getCompleteAddress = addressComponents => {
    if (route?.params?.PlaceOBirth) {
      setBirthSelectedCity('');
      setBirthSelectedState('');
      setBirthSelectedCountry('');
      addressComponents?.forEach(component => {
        if (component.types.includes('locality')) {
          setBirthSelectedCity(component.long_name);
          // city = ;
        } else if (component.types.includes('administrative_area_level_1')) {
          setBirthSelectedState(component.long_name);
          // state = ;
        } else if (component.types.includes('country')) {
          // country = component.long_name;
          setBirthSelectedCountry(component.long_name);
        }
      });
    } else {
      setAutoSelectedLocality('');
      setAutoSelectedState('');
      setAutoSelectedCity('');
      setAutoSelectedPostalCode('');
      setAutoSelectedCountry('');
      addressComponents?.forEach(component => {
        if (component.types.includes('locality')) {
          setAutoSelectedCity(component.long_name);
          // city = ;
        } else if (component.types.includes('administrative_area_level_1')) {
          setAutoSelectedState(component.long_name);
          // state = ;
        } else if (component.types.includes('country')) {
          // country = component.long_name;
          setAutoSelectedCountry(component.long_name);
        } else if (component.types.includes('postal_code')) {
          // postalCode = component.long_name;
          setAutoSelectedPostalCode(component.long_name);
        } else {
          // locality = component.long_name;
          setAutoSelectedLocality(route?.params?.data?.description);
        }
      });
    }
  };
  const handleUpdateUserProfile = () => {
    if (!validateEmail(email)) {
      console.log('email not valid');
      showToast('Email not valid.');
      return;
    }
    setLoading(true);
    const body = new FormData();
    showLog('selectedImage', selectedImage);
    // return

    if (selectedImage.length > 0) {
      body.append('profileImage', {
        uri: selectedImage[0].uri,
        type: selectedImage[0].type,
        name: selectedImage[0].fileName,
      });
    }

    body.append('name', name);
    body.append('gender', gender);
    body.append('email', email);
    if (dateOfBirth) body.append('dateOfBirth', `${dateOfBirth}`);
    body.append('timeOfBirth', timeOfBirth);
    if (placeOfBirth) body.append('placeOfBirth', placeOfBirth);
    body.append('address', autoSelectedLocality);
    body.append('city', autoSelectedCity);
    body.append('state', autoSelectedState);
    body.append('country', autoSelectedCountry);
    body.append('pincode', autoSelectedPostalCode);
    console.log("body", body)
    updateUserDetails(body)
      .then(async data => {
        showToast(data?.message);
        console.log("data", data)
        setLoading(false);
        if (data.success) {
          fetchLatestUser();
          // console.log("success")
          // let data = { result: body };
          // await setValueInAsyncStorage('UserData', JSON.stringify(data));
          // console.log("redux")
          // setCondition(!condition);
          // dispatch(updateUserData(data));
          // console.log("redux", data)
        }
      })
      .catch(error => {
        setLoading(false);
        showLog('Error', error);
      });
  };
  const copyToClipboard = textToCopy => {
    Clipboard.setString(textToCopy);
    // You can add a message or perform other actions after copying.
    showToast('Text copied to clipboard!');
  };
  useEffect(() => {
    if (route?.params?.details?.address_components)
      getCompleteAddress(route?.params?.details?.address_components);
  }, [route?.params?.details?.address_components]);

  return (
    <CustomHeader
      navigation={navigation}
      commonHeading={'Profile'}
      mainContainer={styles.mainContainer}
      rightButton={!condition ? 'Edit' : 'Save'}
      onPressRightButton={() => {
        if (!condition) {
          setCondition(!condition);
        } else {
          handleUpdateUserProfile();
        }
      }}
      style={{ backgroundColor: COLORS.WHITE }}>
      <CameraHeader
        menu={cameraOpen}
        selectedImage={selectedImage}
        setSelectedImage={setSelectedImage}
        setMenu={setCameraOpen}
      />
      <View style={styles.mainContainer}>
        <KeyboardAwareScrollView showsVerticalScrollIndicator={false}>
          <View
            style={{
              flexDirection: 'column',
              alignItems: 'center',
              marginTop: responsiveHeight(4),
            }}>
            <TouchableOpacity
              disabled={!condition}
              onPress={() => setCameraOpen(true)}>
              <FastImage
                source={
                  selectedImage[0] ||
                  (userData?.profileImage==null && { uri: userData?.profileImage }) ||
                  IMAGES.PROFILE_IMAGE
                }
                style={{ height: 100, width: 100, borderRadius: 50 }}
              />
              {condition && (
                <Image
                  source={IMAGES.PENCIL_ICON}
                  style={{
                    height: 30,
                    width: 30,
                    position: 'absolute',
                    bottom: 5,
                    right: 5,
                  }}
                  resizeMode="contain"
                />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => copyToClipboard(userData.userId)}
              style={{
                borderWidth: 0.5,
                borderColor: '#4A4A4A',
                marginTop: 19,
                borderRadius: 8,
                backgroundColor: '#F4F4F4',
              }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingLeft: 11,
                  paddingRight: 10,
                  paddingVertical: 6,
                }}>
                <Text
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    marginLeft: 10,
                    color: '#4A4A4A',
                    marginRight: 8,
                    fontSize: 14,
                  }}>
                  ID no : {userData?.userId}
                </Text>
                <Image
                  source={IMAGES.COPY_ICON}
                  style={{ height: 14, width: 12 }}
                  resizeMode="contain"
                />
              </View>
            </TouchableOpacity>
          </View>

          <View style={{ marginHorizontal: 24, marginTop: 25, marginBottom: 25 }}>
            <View>
              <Text style={styles.textStyle}>Name*</Text>
              <View style={styles.inputBox}>
                <TextInput
                  value={name}
                  placeholderTextColor={COLORS.GRAY_29}
                  editable={condition}
                  placeholder="Enter Your Name"
                  style={styles.textInputStyle}
                  onChangeText={setName}
                />
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={styles.textStyle}>Email*</Text>
              <View style={styles.inputBox}>
                <TextInput
                  placeholderTextColor={COLORS.GRAY_29}
                  editable={condition}
                  placeholder="Enter Your Email"
                  style={styles.textInputStyle}
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={styles.textStyle}>Gender*</Text>
              <View style={styles.inputBox}>
                <DropdownComponent
                  disable={!condition}
                  profileStyle={false}
                  dataNew={[
                    { label: 'Female', value: 'female' },
                    { label: 'Male', value: 'male' },
                    { label: 'Non-Binary', value: 'non-binary' },
                  ]}
                  valueNew={gender}
                  setValueNew={setGender}
                  placeholder="Select Gender"
                  dropdownStyle={{
                    backgroundColor: 'transparent',
                    borderWidth: 0,
                    paddingLeft: 0,
                    paddingRight: 0,
                    paddingTop: 0,
                    paddingBottom: 0,
                  }}
                  containerStyle={{
                    marginTop: 0,
                    borderRadius: 0,
                    borderColor: 'transparent',
                    backgroundColor: 'transparent',
                    alignSelf: 'stretch',
                    marginRight: 0,
                    width: '100%',
                    justifyContent: 'center',
                  }}
                />
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <DatePicker
                modal
                open={open}
                date={date}
                // maximumDate={new Date()}
                onConfirm={date => {
                  setOpen(false);
                  setDate(date);
                  showLog('vgdhjfdsjfsd', date);
                  const datecurr = new Date();
                  if (date <= datecurr) {
                    setDateOfBirth(date);
                  } else {
                    showToast('Future Date should not be selected');
                  }
                }}
                onCancel={() => {
                  setOpen(false);
                }}
                mode="date"
              />
              <Text style={styles.textStyle}>Date of Birth*</Text>
              <TouchableOpacity
                disabled={!condition}
                style={styles.inputBox}
                onPress={() => {
                  setOpen(true);
                }}>
                <Text
                  style={{
                    color: checkDate ? '#4A4A4A' : COLORS.GRAY_29,
                    fontSize: 14,
                    paddingVertical: 12,
                  }}>
                  {dateOfBirth
                    ? dayjs(dateOfBirth).format('DD-MM-YYYY')
                    : 'Enter DOB'}
                </Text>
                <Image
                  source={IMAGES.CALENDAR_ICON}
                  style={{
                    height: 14,
                    width: 14,
                    tintColor: '#4A4A4A',
                  }}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: 16 }}>
              <DatePicker
                modal
                open={openTime}
                date={time}
                onConfirm={time => {
                  setOpenTime(false);
                  setTimeOfBirth(dayjs(time).format('hh:mm A'));
                  setTime(time);
                }}
                onCancel={() => {
                  setOpenTime(false);
                }}
                mode="time"
              />
              <Text style={styles.textStyle}>Time of Birth*</Text>
              <TouchableOpacity
                disabled={!condition}
                style={styles.inputBox}
                onPress={() => {
                  setOpenTime(true);
                }}>
                <Text
                  style={{
                    color: timeOfBirth ? '#4A4A4A' : COLORS.GRAY_29,
                    fontSize: 14,
                    paddingVertical: 12,
                  }}>
                  {timeOfBirth ? timeOfBirth : 'Enter Time of Birth'}
                </Text>
                <Image
                  source={IMAGES.TIME_ICON}
                  style={{
                    height: 13,
                    width: 13,
                    tintColor: '#000',
                  }}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={styles.textStyle}>Place of Birth*</Text>
              <View style={styles.inputBox}>
                <AutoCompleteText
                  value={placeOfBirth}
                  onChange={(value) => setPlaceOfBirth(value)}
                  error={null}
                  touched={false}
                  onPlaceSelection={_loc => { }}
                  _styles={{
                    autocompleteContainer: {
                      marginBottom: 0,
                    },
                    input: {
                      borderTopWidth: 0,
                      borderLeftWidth: 0,
                      borderRightWidth: 0,
                      borderBottomWidth: 0,
                      paddingLeft: 0,
                      paddingBottom: 0,
                      paddingTop: 0,
                      color: '#4A4A4A',
                      backgroundColor: 'transparent',
                    }
                  }}
                />
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={styles.textStyle}>Current Address*</Text>
              <View style={styles.inputBox}>
                <TextInput
                  multiline={true}
                  editable={condition}
                  value={autoSelectedLocality}
                  placeholderTextColor={COLORS.GRAY_29}
                  placeholder="Enter Current Address"
                  style={[
                    styles.textInputStyle,
                    { borderBottomWidth: 0, flex: 1 },
                  ]}
                  onChangeText={setAutoSelectedLocality}
                />
                <TouchableOpacity
                  disabled={!condition}
                  onPress={() =>
                    navigation.navigate(NAVIGATION_KEYS.MAP_SCREEN)
                  }>
                  <Image
                    source={IMAGES.ADDRESS_ICON}
                    style={{
                      height: 13,
                      width: 13,
                      tintColor: '#000',
                      marginLeft: 5,
                    }}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={styles.textStyle}>City*</Text>
              <View style={styles.inputBox}>
                <TextInput
                  editable={condition}
                  value={autoSelectedCity}
                  placeholderTextColor={COLORS.GRAY_29}
                  placeholder="Enter City"
                  style={styles.textInputStyle}
                  onChangeText={setAutoSelectedCity}
                />
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={styles.textStyle}>State*</Text>
              <View style={styles.inputBox}>
                <TextInput
                  editable={condition}
                  value={autoSelectedState}
                  placeholderTextColor={COLORS.GRAY_29}
                  placeholder="Enter State"
                  style={styles.textInputStyle}
                  onChangeText={setAutoSelectedState}
                />
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={styles.textStyle}>Country*</Text>
              <View style={styles.inputBox}>
                <TextInput
                  editable={condition}
                  value={autoSelectedCountry}
                  placeholderTextColor={COLORS.GRAY_29}
                  placeholder="Enter Country"
                  style={styles.textInputStyle}
                  onChangeText={setAutoSelectedCountry}
                />
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={styles.textStyle}>Pincode*</Text>
              <View style={styles.inputBox}>
                <TextInput
                  editable={condition}
                  value={autoSelectedPostalCode}
                  placeholderTextColor={COLORS.GRAY_29}
                  placeholder="Enter Pincode"
                  style={styles.textInputStyle}
                  onChangeText={setAutoSelectedPostalCode}
                />
              </View>
            </View>
          </View>
        </KeyboardAwareScrollView>
      </View>
      <BlurView
        style={{ position: 'absolute', height: 50, left: 0, bottom: 0, right: 0 }}
        blurType="light"
        blurAmount={15}
        reducedTransparencyFallbackColor="rgba(255, 255, 255, 0.50)"
      />
      {loading && <ActivityLoader />}
    </CustomHeader>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#FFF',
    paddingBottom: 30,
  },
  textStyle: {
    color: 'rgba(74, 74, 74, 0.50)',
    fontFamily: 'SF-Pro-Display-Regular',
    fontSize: 16,
    marginBottom: 8,
  },
  inputBox: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    paddingHorizontal: 16,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  textInputStyle: {
    borderBottomWidth: 0,
    paddingLeft: 0,
    paddingBottom: 0,
    paddingTop: 0,
    color: '#4A4A4A',
    flex: 1,
    fontSize: 14,
  },
  footerStyle: {
    height: 48,
    backgroundColor: '#FFF',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  boxShadow: {
    backgroundColor: '#FFFFFFE5',
    height: 50,
    // ...Platform.select({
    //   ios: {
    //     shadowColor: '#0A0A0A',
    //     shadowOffset: { width: 1, height: 1 },
    //     shadowOpacity: 0.10,
    //     shadowRadius: 10,
    //   },
    //   android: {
    //     elevation: 10,
    //   },
    // }),
  },
});
