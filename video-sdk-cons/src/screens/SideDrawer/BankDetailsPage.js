import {
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
  TextInput,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import Header from '../../components/Header';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import Button from '../../components/Button';
import FONTS from '../../constants/Fonts';
import IMAGES from '../../constants/Images';
import { ENDPOINTS, _get, _post } from '../../constants/Networking';
import ErrorToast from '../../components/ErrorToast';
import { calculateHeight, calculateWidth } from '../../constants/Dimensions';
import Toast from 'react-native-toast-message';
import MaterialCommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import ImageCropPicker from 'react-native-image-crop-picker';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import dayjs from 'dayjs';
import FastImage from 'react-native-fast-image';
import { AddSkillModal } from '../../components/AddSkillModal';
import { useAnalytics } from '../../hooks/useAnalytics';
import { API_URL } from '../../utils/constants';
import { _appScreens } from '../_names';

const infoText =
  'Admin will rake upto 7 days to complete this request. Kindly do not follow up with customer support before 7 days.';

const BankDetailsPage = () => {
  const { logEvent } = useAnalytics('BankDetailsPage');

  const navigation = useNavigation();
  const details = useRef({
    bankName: null,
    accountNumber: null,
    ifsc: null,
    bankHolderName: null,
    attachmentUrl: null,
    creationTime: null,
    status: null,
  }).current;
  console.log("details", details);
  const inputDetails = useRef({
    bankName: null,
    accountNumber: null,
    ifsc: null,
    bankHolderName: null,
    attachmentUrl: null,
  }).current;

  const [layout, setLayout] = useState('details');
  const [loading, setLoading] = useState(false);
  const [pendingState, setPendingState] = useState(false);
  const isFocused = useIsFocused()
  
  // Reset layout to details when component is focused
  useEffect(() => {
    if (isFocused) {
      setLayout('details');
      fetchDetails();
    }
    
    // Cleanup function to reset form data when component unmounts
    return () => {
      inputDetails.bankName = null;
      inputDetails.accountNumber = null;
      inputDetails.ifsc = null;
      inputDetails.bankHolderName = null;
      inputDetails.attachmentUrl = null;
    };
  }, [isFocused]);

  const bankDetails = [
    { field: 'Account Holder Name:', value: details.bankHolderName },
    { field: 'Bank Account No:', value: details.accountNumber },
    { field: 'Bank Name:', value: details.bankName },
    { field: 'IFSC Code:', value: details.ifsc },
    { field: 'Creation Time:', value: details.creationTime },
    {
      field: 'Status:',
      value: details.status,
      color: details.status === 'Pending' || details.status === 'Rejected' ? '#CD2F38' : '#009B3E',
    },
  ];

  const fetchDetails = async () => {
    setLoading(true);
    const url = API_URL + ENDPOINTS.mainStack.fetchBankDetails;
    try {
      const response = await _get(url);
      if (response?.code == 200) {
        if (response.result.details) {
          // Parse the newData JSON string to get bank details
          const newData = JSON.parse(response.result.details.newData);
          details.bankName = newData.bankName;
          details.accountNumber = newData.accountNumber;
          details.ifsc = newData.ifsc;
          details.bankHolderName = newData.bankHolderName;
          details.attachmentUrl = newData.attachment;
          details.creationTime = dayjs(
            response.result.details.createdAt,
          ).format('DD MMM YYYY, hh:mm A');
          details.status = response.result.details.approveStatus === 1 ? 'Pending' :response.result.details.approveStatus === 2 ? 'Approved' : 'Rejected';
        } else {
          setPendingState(response.result.requestIsInPending);
        }
      }
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };

  const handleValidation = () => {
    const validationError = Object.keys(inputDetails)
      .map(element => {
        const key = element
          .split('')
          .map((letter, letterIndex) => {
            if (letterIndex == 0) return letter.toUpperCase();
            else if (letterIndex != 0 && letter == letter.toUpperCase())
              return ` ${letter}`;
            else return letter;
          })
          .join('');
        return !inputDetails[element] ? key + ', ' : '';
      })
      .join('');
    if (inputDetails.accountNumber && isNaN(Number(inputDetails.accountNumber)))
      Toast.show({
        type: 'error',
        text1: 'Account Number should be only numbers.',
      });
    else {
      if (validationError.trim())
        Toast.show({
          type: 'error',
          text1: `${validationError}cannot be empty !`,
        });
      else updateBankDetails();
    }
  };

  const updateBankDetails = async () => {
    setLoading(true);
    const url = API_URL + ENDPOINTS.mainStack.requestManagement;
    const _payload = new FormData();
    _payload.append('requestType', 'BANK');
    _payload.append('bankName', inputDetails.bankName);
    _payload.append('accountNumber', inputDetails.accountNumber);
    _payload.append('ifsc', inputDetails.ifsc);
    _payload.append('bankHolderName', inputDetails.bankHolderName);
    _payload.append('attachmentUrl', {
      name: inputDetails.attachmentUrl?.mime,
      type: inputDetails.attachmentUrl?.mime,
      uri: inputDetails.attachmentUrl?.path,
    });
    try {
      const response = await _post(url, _payload, {
        'Content-Type': 'multipart/form-data',
      });
       console.log(" BANK response222==",response)
      if (response.code == 200) {
        Alert.alert(
          "Success",
          "Request has been sent to the admin.",
          [
            { 
              text: "OK", 
              onPress: () => {
                console.log("Alert OK pressed");
                // Reset form data and layout
                inputDetails.bankName = null;
                inputDetails.accountNumber = null;
                inputDetails.ifsc = null;
                inputDetails.bankHolderName = null;
                inputDetails.attachmentUrl = null;
                setLayout('details');
                navigation.goBack();
              }
            }
          ],
          { cancelable: false }
        );
      }
    } catch (error) {
      // Reset form data on error
      inputDetails.bankName = null;
      inputDetails.accountNumber = null;
      inputDetails.ifsc = null;
      inputDetails.bankHolderName = null;
      inputDetails.attachmentUrl = null;
      setLayout('details');
      // ErrorToast(error);
      console.log("Bank error", error);
    }
    setLoading(false);
  };

  const handleDetailsRef = (key, value) => {
    inputDetails[key] = value;
  };

  console.log("details", details)

  return (
    <Header heading="Bank Details" elevation backType="home">
      {loading ? (
        <ActivityIndicator
          animating
          color="#CD2F38"
          style={{ marginTop: calculateHeight(40) }}
        />
      ) : layout == 'details' ? (
        <View
          style={{
            flex: 1,
          }}>
          <Text style={styles.infoText}>{infoText}</Text>
          <View style={styles.detailContainer}>
            {bankDetails.map((element, index) => (
              console.log("element", element),
              <Text key={index} numberOfLines={1} style={styles.field}>
                {element.field}{' '}
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: FONTS.FONT_REGULAR,
                    color: element.color ? element.color : '#4A4A4A',
                  }}>
                  {element.value}
                </Text>
              </Text>
            ))}

            <View>
              <Text
                style={{
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 16,
                  color: '#4A4A4A',
                  marginBottom: 4,
                }}>
                Attachment:
              </Text>

              <View style={{ alignItems: 'baseline' }}>
                {/* <TouchableOpacity> */}
                {details.attachmentUrl ? (
                  <FastImage
                    source={{ uri: typeof details.attachmentUrl === 'string' ? details.attachmentUrl : details.attachmentUrl.path }}
                    style={formStyles.attachment}
                  />
                ) : (
                  <Image
                    source={IMAGES.ATTACHMENT_ICON}
                    style={{ height: 80, width: 123 }}
                  />
                )}
                {/* </TouchableOpacity> */}
              </View>

              {details.status !== 'Pending' && (
                <Pressable
                  style={styles.optionComponent}
                  // onPress={handleValidation}
                  onPress={() => setLayout('add')}>
                  <Text style={styles.optionText}>Change Bank Details</Text>
                </Pressable>
              )}
            </View>
          </View>
          {pendingState && (
            <AddSkillModal
              heading="Status"
              information="Your request for bank details approval is pending from admin."
              handleModal={() => {
                setPendingState(false);
                navigation.goBack();
              }}
              okayButton
            />
          )}
        </View>
      ) : (
        <AddForm
          handleDetailsRef={handleDetailsRef}
          handleValidation={handleValidation}
          keyboardProps={{}}
        />
      )}
    </Header>
  );
};

const AddForm = ({
  handleDetailsRef,
  handleValidation,
}) => {
  const [attachment, setAttachment] = useState(null);
  const formData = [
    { field: 'Account Holder Name*', refKey: 'bankHolderName' },
    {
      field: 'Bank Account Number*',
      refKey: 'accountNumber',
      props: { maxLength: 20, keyboardType: 'numeric' },
    },
    { field: 'Bank Name*', refKey: 'bankName' },
    { field: 'IFSC Code*', refKey: 'ifsc' },
  ];

  const handleImagePicker = async () => {
    try {
      const image = await ImageCropPicker.openPicker({
        cropping: false,
        mediaType: 'photo',
        multiple: false,
      });
      setAttachment(image);
      handleDetailsRef('attachmentUrl', image);
    } catch (error) { }
  };
  return (
    <View style={formStyles.container}>
      <View style={{ flex: 1 }}>
        {formData.map((element, index) => (
          <View key={index} style={{ marginVertical: calculateWidth(0.5) }}>
            <Text style={formStyles.fieldHeading}>{element.field}</Text>
            <TextInput
              style={formStyles.textInput}
              placeholderTextColor="#4A4A4A"
              onChangeText={value => handleDetailsRef(element.refKey, value)}
              {...element.props}
            />
          </View>
        ))}
        <View style={formStyles.attachmentContainer}>
          <Text style={formStyles.fieldHeading}>Attachment*</Text>
          {attachment != null ? (
            <Pressable onPress={handleImagePicker}>
              <Image
                source={{ uri: attachment.path }}
                style={formStyles.attachment}
              />
            </Pressable>
          ) : (
            <View
              style={{
                borderWidth: 0.5,
                borderRadius: 5,
                padding: '3%',
                marginTop: calculateHeight(1),
                marginBottom: calculateHeight(2),
              }}>
              <MaterialCommunityIcon
                name="plus"
                style={formStyles.plusIcon}
                onPress={handleImagePicker}
              />
            </View>
          )}
        </View>
      </View>
      <Button value="Save" textColor="#fff" onPress={handleValidation} />
    </View>
  );
};

const styles = StyleSheet.create({
  infoText: {
    fontSize: Platform.OS == 'android' ? 13 : 12,
    fontFamily: FONTS.FONT_REGULAR,
    color: 'rgba(74, 74, 74, 0.50)',
    marginHorizontal: responsiveWidth(5),
    marginVertical: responsiveHeight(1.4),
  },
  detailContainer: {
    flex: 1,
    minHeight: calculateHeight(75),
    marginHorizontal: calculateWidth(5),
  },
  field: {
    fontFamily: FONTS.FONT_MEDIUM,
    fontSize: 15,
    color: '#4A4A4A',
    marginBottom:
      Platform.OS == 'android' ? calculateHeight(0.5) : calculateHeight(1),
  },
  optionContainer: {
    flexDirection: 'row',
    marginTop: calculateHeight(2),
  },
  optionComponent: {
    marginTop: calculateHeight(2),
    paddingVertical: calculateHeight(1.5),
    paddingHorizontal: calculateWidth(4),
    backgroundColor: '#CD2F38',
    borderRadius: 8,
    marginRight: calculateWidth(2),
    maxWidth: calculateWidth(55),
  },
  optionText: {
    color: '#FFF',
    fontSize: 15,
    textAlign: 'center',
  },
});

const formStyles = StyleSheet.create({
  container: {
    flex: 1,
    marginVertical: calculateHeight(1),
    marginHorizontal: calculateWidth(5),
  },
  fieldHeading: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 15,
    marginVertical: Platform.OS == 'ios' ? calculateHeight(0.5) : undefined,
  },
  textInput: {
    borderWidth: 0.5,
    borderRadius: 10,
    paddingVertical:
      Platform.OS == 'android' ? calculateHeight(0.5) : calculateHeight(1),
    paddingLeft: Platform.OS == 'ios' ? calculateWidth(3) : undefined,
    color: '#4A4A4A',
  },
  attachment: {
    borderWidth: 0.5,
    width: calculateWidth(50),
    height: calculateHeight(15),
    borderRadius: 10,
    resizeMode: 'contain',
  },
  attachmentContainer: {
    alignSelf: 'center',
    alignItems: 'center',
    marginTop: calculateHeight(2),
  },
  plusIcon: {
    color: '#4A4A4A',
    fontSize: 40,
  },
});

export default BankDetailsPage;
