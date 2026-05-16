import {View, ScrollView, KeyboardAvoidingView} from 'react-native';
import React, {useState} from 'react';
import Header from '../../components/Header';
import InputBox from '../../components/InputBox';
import {responsiveHeight} from 'react-native-responsive-dimensions';
import ContinueButton from '../../components/ContinueButton';
import {RouteProp} from '@react-navigation/native';
import {ENDPOINTS, _publicPost} from '../../constants/Networking';
import {requiredMatch} from '../../constants/Validations';
import ErrorToast from '../../components/ErrorToast';
import Toast from 'react-native-toast-message';
import {AddSkillModal} from '../../components/AddSkillModal';
import { API_URL } from '../../utils/constants';

type inputDataProps = {
  name: string;
  profilePicture: string;
  email: string;
  countryCode: string;
  number: string;
  gender: string;
  dateOfBirth: string;
  language: string;
  primarySkill: string;
  expertise: string;
  address: string;
  city: string;
  pincode: string;
  onBoardDetails: string;
  incomeSource: string;
  highestQualification: string;
  learnAstrology: string;
  instagramLink: string;
  facebookLink: string;
  linkedinLink: string;
  youtubeLink: string;
};

const SignUp_4 = ({
  navigation,
  route,
}: {
  navigation: any;
  route: RouteProp<{params: {inputData: inputDataProps}}, 'params'> | {};
}) => {
  const inputData = route?.params?.inputData;

  const dateArray = new Date(inputData.dateOfBirth)
    .toLocaleDateString()
    .replaceAll('/', '-')
    .split('-');
  const formattedDate =inputData.dateOfBirth ? `${dateArray[2]}${dateArray[0]}${dateArray[1]}` : ``;

  const [foreignCountry, setForeignCountry] = useState('');
  const [working, setWorking] = useState('');
  const [greatestChallenge, setGreatestChallenge] = useState('');
  const [error, setError] = useState({
    foreignCountry: false,
    working: false,
    greatestChallenge: false,
  });
  const [waitingModal, setWaitingModal] = useState(false);

  const handleValidation = () => {
    // const foreignCountryMatch = requiredMatch(foreignCountry);
    // const workingMatch = requiredMatch(working);
    // const greatestChallengeMatch = requiredMatch(greatestChallenge);
    // setError({
    //   foreignCountry: foreignCountryMatch,
    //   greatestChallenge: greatestChallengeMatch,
    //   working: workingMatch,
    // });
    // !foreignCountryMatch &&
    //   !workingMatch &&
    //   !greatestChallengeMatch &&
      handleSignup();
  };

  const type = inputData?.profilePicture?.substring(
    inputData?.profilePicture?.lastIndexOf('.') + 1,
  );

  const profilePictureObject = {
    name: `image/${type}`,
    type: `image/${type}`,
    uri: inputData.profilePicture,
  };

  const _payloadInfo = [
    {key: 'name', value: inputData.name},
    {key: 'profileImage', value:type? profilePictureObject : ''},
    {key: 'email', value: inputData.email},
    {key: 'countryCode', value: inputData.countryCode},
    {key: 'mobile', value: inputData.number},
    {key: 'gender', value: inputData.gender},
    {key: 'dateOfBirth', value: formattedDate},
    {key: 'consType', value: '0'},
    {key: 'avgLiveBrier', value: 1},
    {key: 'address', value: inputData.address},
    {key: 'bio', value: inputData.bio},
    {key: 'city', value: inputData.city},
    {key: 'pincode', value: inputData.pincode},
    {key: 'reasonOfOnboard', value: inputData.onBoardDetails},
    {key: 'mainSourceIncome', value: inputData.incomeSource},
    {key: 'highestQualification', value: inputData.highestQualification},
    {key: 'learnAstrologyFrom', value: inputData.learnAstrology},
    {key: 'instaLink', value: inputData.instagramLink},
    {key: 'faceBookLink', value: inputData.facebookLink},
    {key: 'linkedinLink', value: inputData.linkedinLink},
    {key: 'youTubeLink', value: inputData.youtubeLink},
    {key: 'foreignCountryNo', value: foreignCountry},
    {key: 'workingFullTimeJob', value: working},
    {key: 'greaterChallengeAndConquer', value: greatestChallenge},
  ];

  const _payloadArrayInfo = [
    {key: 'language', value: inputData.language},
    {key: 'primarySkills', value: inputData.primarySkill},
    {key: 'otherSkills', value: inputData.otherSkill},
    {key: 'expertise', value: inputData.expertise},
  ];

  const handleSignup = async () => {
    const url = API_URL +'/'+ ENDPOINTS.authStack.signUp;
    const _payload = new FormData();
    _payloadInfo.map(element => {
      _payload.append(
        element.key,
        typeof element.value == 'string' ? element.value.trim() : element.value,
      );
    });
    _payloadArrayInfo.map(parentElement => {
      parentElement.value.map((childElement: string) => {
        _payload.append(
          parentElement.key,
          typeof childElement == 'string' ? childElement.trim() : childElement,
        );
      });
    });
    inputData.referCode != '' &&
      _payload.append('referCode', inputData.referCode);
      console.log(JSON.stringify(_payload));
      // return
    try {
      const response = await _publicPost(url, _payload, {
        'Content-Type': 'multipart/form-data',
      });
      console.log(response, 'response');
      if (response.code == 200) {
        Toast.show({
          type: 'success',
          text1: 'Consultant registered successfully.',
        });
        setWaitingModal(true);
      }
    } catch (error) {
      ErrorToast(error);
    }
  };

  const handleModal = () => {
    setWaitingModal(false);
    navigation.navigate('splash');
  };

  return (
    <Header heading="Assignment" pageNumber={4}>
      <KeyboardAvoidingView behavior="padding" style={{flex: 1}}>
        <ScrollView style={{backgroundColor: '#FFF', flex: 1}}>
          <InputBox
            heading={'Number of foreign countries you have lived/travelled to?'}
            value={foreignCountry}
            setValue={value => !isNaN(value) && setForeignCountry(value)}
            inputBox={true}
            keyboardType="number-pad"
            error={error.foreignCountry}
          />

          <InputBox
            heading={'Are you currently working a full-time job?'}
            value={working}
            setValue={setWorking}
            inputBox={true}
            error={error.working}
          />

          <InputBox
            heading={
              'What has been your greatest challenge, and how did you conquer it?'
            }
            value={greatestChallenge}
            setValue={setGreatestChallenge}
            inputBox={true}
            boxStyle={{height: responsiveHeight(16), textAlignVertical: 'top'}}
            multiline={true}
            error={error.greatestChallenge}
          />
        </ScrollView>

        <ContinueButton onPress={handleValidation} />
      </KeyboardAvoidingView>
      {waitingModal && (
        <AddSkillModal
          heading="Vedic Meet"
          information="Thanks for registering with Vedic Meet. Our recruitment team will get in
        touch with you soon if your application is accepted."
          handleModal={handleModal}
          okayButton
        />
      )}
    </Header>
  );
};

export default SignUp_4;
