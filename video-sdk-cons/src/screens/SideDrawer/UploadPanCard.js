import {
  View,
  Text,
  Image,
  StyleSheet,
  Platform,
  Pressable,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import React, {Fragment, useEffect, useState} from 'react';
import Header from '../../components/Header';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import FONTS from '../../constants/Fonts';
  import IMAGES from '../../constants/Images';
import {ENDPOINTS, _get, _post} from '../../constants/Networking';
import ErrorToast from '../../components/ErrorToast';
import Button from '../../components/Button';
import ImageCropPicker from 'react-native-image-crop-picker';
import {calculateHeight, calculateWidth} from '../../constants/Dimensions';
import {useIsFocused, useNavigation} from '@react-navigation/native';
import {AddSkillModal} from '../../components/AddSkillModal';
import { useAnalytics } from '../../hooks/useAnalytics';
import { API_URL } from '../../utils/constants';
import { showToast } from '../../utils/functions/commons';

const UploadPanCard = () => {
  const {logEvent} = useAnalytics('UploadPanCard');

  const navigation = useNavigation();
  const [panVerified, setPanVerified] = useState({
    state: false,
    pendingStatus: false,
  });
  const isFocused = useIsFocused()
  const [panDetails, setPanDetails] = useState({number: '', image: null});
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if(isFocused){
    fetchPanDetails();
    }
  }, [isFocused]);
  const fetchPanDetails = async () => {
    setLoading(true);
    const url = API_URL + ENDPOINTS.mainStack.fetchPanDetails;
    try {
      const response = await _get(url);
      console.log("responsesssss",response.result.details)
      if (response.code == 200) {
        if (response.result.details) {
          const details = response.result.details;
          
          // Check if PAN card is approved (approveStatus: 1 means approved)
          if (details.approveStatus === 2) {
            // Parse the newData JSON string to get PAN details
            let panData = null;
            try {
              panData = JSON.parse(details.newData);
            } catch (parseError) {
              console.error("Error parsing newData:", parseError);
            }
            console.log("panData",panData)
            if (panData && panData.panNumber && panData.panImage) {
              setPanDetails({
                number: panData.panNumber,
                image: panData.panImage,
              });
              setPanVerified({...panVerified, state: true});
            } else {
              setPanVerified({
                state: false,
                pendingStatus: false,
              });
            }
          } else {
            // PAN card is not approved yet
            setPanVerified({
              state: false,
              pendingStatus: true,
            });
          }
        } else {
          setPanVerified({
            state: false,
            pendingStatus: false,
          });
        }
      }
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };

  const handleValidation = () => {
    const panNumberError = 'Pan Number is invalid.';
    const requiredFieldError = 'Fields cannot be empty.';
    var errorMessage = null;
    if (!panDetails.number || !panDetails.image)
      errorMessage = requiredFieldError;
    else if (
      panDetails.number &&
      panDetails.image &&
      !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panDetails.number)
    )
      errorMessage = panNumberError;
    console.log("error ", errorMessage)
    errorMessage == null
      ? addPanDetails()
      : showToast({type: 'error', text1: errorMessage});
  };

  const addPanDetails = async () => {
    console.log("add pan detail")
    setLoading(true);
    const url = API_URL + ENDPOINTS.mainStack.requestManagement;
    const _payload = new FormData();
    _payload.append('requestType', 'PANCARD');
    _payload.append('panNumber', panDetails.number);
    _payload.append('pancardImage', {
      name: panDetails.image?.mime,
      type: panDetails.image?.mime,
      uri: panDetails.image?.path,
    });
    console.log(" PAN payload==",_payload)
    try {
      const response = await _post(url, _payload, {
        'Content-Type': 'multipart/form-data',
      });
      console.log(" PAN response==",response)
      if (response.code == 200) {
        showToast('Request has been sent to the admin.');
        navigation.goBack();
      }
    } catch (error) {
      showToast(error?.toString() || 'An error occurred');
    }
    setLoading(false);
  };

  const pickImage = async () => {
    if (!panVerified.state) {
      try {
        const image = await ImageCropPicker.openPicker({
          cropping: false,
          mediaType: 'photo',
          multiple: false,
        });
        setPanDetails({...panDetails, image: image});
      } catch (error) {}
    }
  };
  return (
    <Header heading="Pan Card" elevation backType="home">
      {loading ? (
        <ActivityIndicator
          animating
          color="#CD2F38"
          style={{marginTop: calculateHeight(40)}}
        />
      ) : (
        <Fragment>
          <View style={styles.inputContainer}>
            <Text style={styles.inputHeading}>Pan</Text>
            <View style={styles.textInputContainer}>
              <TextInput
                style={styles.textInput}
                value={panDetails.number}
                editable={!panVerified.state}
                placeholder="AOEON562"
                placeholderTextColor="rgba(74, 74, 74, 0.50)"
                onChangeText={value =>
                  setPanDetails({...panDetails, number: value})
                }
              />
              {panVerified.state && (
                <Text style={styles.verifiedText}>Verified</Text>
              )}
            </View>
          </View>

          <View style={{flex: 1}}>
            <View
              style={[
                {
                  marginTop: 25,
                  width: calculateWidth(87),
                  height: responsiveHeight(22),
                  backgroundColor: '#F4F4F4',
                  alignSelf: 'center',
                  borderRadius: 12,
                  borderWidth: 0.5,
                  borderColor: '#4A4A4A',
                  alignItems: 'center',
                  justifyContent: 'center',
                },
                styles.box,
              ]}>
              <Pressable onPress={pickImage}>
                {panDetails.image || panVerified.state ? (
                  <Image
                    source={{
                      uri: panVerified.state
                        ? (typeof panDetails.image === 'string' ? panDetails.image : panDetails.image?.path || '')
                        : panDetails.image?.path || '',
                    }}
                    style={styles.image}
                  />
                ) : (
                  <Fragment>
                    <Image
                      source={IMAGES.UPLOAD_ARROW}
                      style={{
                        marginLeft: responsiveWidth(9),
                        height: 36,
                        width: 36,
                      }}
                    />
                    <Text
                      style={{
                        color: '#4A4A4A',
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 16,
                        marginTop: 20,
                      }}>
                      Upload Pan Card
                    </Text>
                  </Fragment>
                )}
              </Pressable>
            </View>
          </View>
          {!panVerified.state && (
            <Button
              value="Verify"
              textColor="#fff"
              onPress={handleValidation}
            />
          )}
        </Fragment>
      )}
      {panVerified.pendingStatus && (
        <AddSkillModal
          heading="Status"
          information="Your request for pan card approval is pending from admin."
          handleModal={() => {
            setPanVerified({...panVerified, pendingStatus: false});
            navigation.goBack();
          }}
          okayButton
        />
      )}
    </Header>
  );
};

export default UploadPanCard;

const styles = StyleSheet.create({
  inputContainer: {
    marginHorizontal: calculateWidth(6),
    marginTop: calculateHeight(2),
  },
  inputHeading: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 15,
    marginBottom: Platform.OS == 'ios' ? calculateHeight(1) : undefined,
  },
  textInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#4A4A4A',
    borderRadius: 10,
  },
  textInput: {
    flex: 1,
    paddingVertical:
      Platform.OS == 'android' ? calculateHeight(1) : calculateHeight(1.5),
    paddingLeft: calculateWidth(3),
    color: '#4A4A4A',
  },
  verifiedText: {
    color: '#C92F38',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
    marginRight: calculateWidth(4),
  },
  box: {
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.10)',
        shadowOffset: {width: 1, height: 1},
        shadowOpacity: 0.5,
        shadowRadius: 10,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  image: {
    width: calculateWidth(86.6),
    height: '100%',
    objectFit: 'cover',
    borderRadius: 11,
  },
});
