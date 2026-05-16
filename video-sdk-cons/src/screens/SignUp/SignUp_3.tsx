import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
} from 'react-native';
import React, {useState} from 'react';
import Header from '../../components/Header';
import InputBox from '../../components/InputBox';
import {
  responsiveFontSize,
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import ContinueButton from '../../components/ContinueButton';
import FONTS from '../../constants/Fonts';
import {RouteProp} from '@react-navigation/native';
import {requiredMatch} from '../../constants/Validations';
import {BASE_URL, ENDPOINTS, _publicPut} from '../../constants/Networking';

const SignUp_3 = ({
  navigation,
  route,
}: {
  navigation: any;
  route: RouteProp<{params: {inputData: {}}}, 'params'> | {};
}) => {
  const inputData = route?.params?.inputData;
  const [onBoardDetails, setOnBoardDetails] = useState('');
  const [incomeSource, setIncomeSource] = useState('');
  const [highestQualification, setHighestQualification] = useState('');
  const [learnAstrology, setLearnAastrology] = useState('');
  const [instagramLink, setInstagramLink] = useState('');
  const [facebookLink, setFacebookLink] = useState('');
  const [linkedinLink, setLinkedinLink] = useState('');
  const [youtubeLink, setYoutubeLink] = useState('');
  const [referalCode, setReferalCode] = useState('');
  const [earningExpectation, setEarningExpectation] = useState('');
  const [bio, setBio] = useState('');
  const [yes, setYes] = useState(false);
  const [no, setNo] = useState(false);
  const [error, setError] = useState({
    onBoardDetail: false,
    incomeSource: false,
    highestQualification: false,
    learnAstrology: false,
    // instagramLink: false,
    // facebookLink: false,
    // linkedinLink: false,
    // youtubeLink: false,
    earningExpectation: false,
    bio: false,
    refer: false,
  });

  const handleValidation = () => {
    // const onBoardDetailMatch = requiredMatch(onBoardDetails);
    // const incomeSourceMatch = requiredMatch(incomeSource);
    // const highestQualificationMatch = requiredMatch(highestQualification);
    // const learnAstrologyMatch = requiredMatch(learnAstrology);


    // const instagramLinkMatch = requiredMatch(instagramLink);
    // const facebookLinkMatch = requiredMatch(facebookLink);
    // const linkedinLinkMatch = requiredMatch(linkedinLink);
    // const youtubeLinkMatch = requiredMatch(youtubeLink);


    // const earningExpectationMatch = requiredMatch(earningExpectation);
    // const bioMatch = requiredMatch(bio);
    // setError({
    //   bio: bioMatch,
    //   earningExpectation: earningExpectationMatch,
    //   // facebookLink: facebookLinkMatch,
    //   highestQualification: highestQualificationMatch,
    //   incomeSource: incomeSourceMatch,
    //   // instagramLink: instagramLinkMatch,
    //   learnAstrology: learnAstrologyMatch,
    //   // linkedinLink: linkedinLinkMatch,
    //   onBoardDetail: onBoardDetailMatch,
    //   // youtubeLink: youtubeLinkMatch,
    //   refer: error.refer,
    // });
    // !onBoardDetailMatch &&
    //   !incomeSourceMatch &&
    //   !highestQualificationMatch &&
    //   !learnAstrologyMatch &&
    //   // !instagramLinkMatch &&
    //   // !facebookLinkMatch &&
    //   // !linkedinLinkMatch &&
    //   // !youtubeLinkMatch &&
    //   !earningExpectationMatch &&
    //   !bioMatch &&
      checkUniqueFields();
  };

  const checkUniqueFields = async () => {
    if (yes) {
      if (referalCode != '') {
        const url = BASE_URL + ENDPOINTS.authStack.checkUniqueFields;
        const _payload = {
          refer: referalCode,
        };
        try {
          const response = await _publicPut(url, _payload);
          response.code == 200 && handleSubmit();
        } catch (error) {
          error?.response?.data?.code == 400 &&
            setError(error => ({...error, refer: true}));
        }
      } else setError(error => ({...error, refer: true}));
    } else handleSubmit();
  };

  const handleSubmit = () => {
    navigation.navigate('SignUp_4', {
      inputData: {
        ...inputData,
        onBoardDetails: onBoardDetails,
        incomeSource: incomeSource,
        highestQualification: highestQualification,
        learnAstrology: learnAstrology,
        instagramLink: instagramLink,
        facebookLink: facebookLink,
        linkedinLink: linkedinLink,
        youtubeLink: youtubeLink,
        earningExpectation: earningExpectation,
        bio: bio,
        refered: yes,
        referCode: referalCode,
      },
    });
  };
  
  return (
    <Header heading="Other Details" pageNumber={3}>
      <KeyboardAvoidingView behavior="padding" style={{flex: 1}}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{backgroundColor: '#FFF'}}>
          <View style={{marginBottom: 30}}>
            <InputBox
              heading={'Why do you believe we should onboard you?'}
              value={onBoardDetails}
              setValue={setOnBoardDetails}
              inputBox={true}
              error={error.onBoardDetail}
            />

            <InputBox
              heading={'What is your main source of income?'}
              value={incomeSource}
              setValue={setIncomeSource}
              inputBox={true}
              error={error.incomeSource}
            />

            <InputBox
              heading={'Select your highest qualification'}
              value={highestQualification}
              setValue={setHighestQualification}
              inputBox={true}
              error={error.highestQualification}
            />

            <InputBox
              heading={'Where did you learn astrology from?'}
              value={learnAstrology}
              setValue={setLearnAastrology}
              inputBox={true}
              error={error.learnAstrology}
            />

            <InputBox
              heading={'Instagram Profile Link'}
              value={instagramLink}
              setValue={setInstagramLink}
              inputBox={true}
              error={error.instagramLink}
            />

            <InputBox
              heading={'Facebook Profile Link'}
              value={facebookLink}
              setValue={setFacebookLink}
              inputBox={true}
              error={error.facebookLink}
            />

            <InputBox
              heading={'LinkedIn Profile Link'}
              value={linkedinLink}
              setValue={setLinkedinLink}
              inputBox={true}
              error={error.linkedinLink}
            />

            <InputBox
              heading={'Youtube Profile Link'}
              value={youtubeLink}
              setValue={setYoutubeLink}
              inputBox={true}
              error={error.youtubeLink}
            />

            <InputBox
              heading={'Has anyone referred you to Vedic Meet?'}
              value={youtubeLink}
              setValue={setYoutubeLink}
            />

            <View
              style={{
                width: '100%',
                height: '4%',
                alignItems: 'center',
                flexDirection: 'row',
              }}>
              <TouchableOpacity
                style={{
                  borderRadius: 100,
                  height: 22,
                  width: 22,
                  borderWidth: 2,
                  borderColor: '#4A4A4A',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginLeft: 24,
                }}
                onPress={() => {
                  setYes(true), setNo(false);
                }}>
                {yes && (
                  <View
                    style={{
                      borderRadius: 100,
                      height: 15,
                      width: 15,
                      backgroundColor: '#CD2F38',
                    }}
                  />
                )}
              </TouchableOpacity>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: '#4A4A4A',
                  marginLeft: 8,
                }}>
                Yes
              </Text>

              <TouchableOpacity
                style={{
                  borderRadius: 100,
                  height: 22,
                  width: 22,
                  borderWidth: 2,
                  marginLeft: 80,
                  borderColor: '#4A4A4A',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onPress={() => {
                  setReferalCode('');
                  setNo(true), setYes(false);
                }}>
                {no && (
                  <View
                    style={{
                      borderRadius: 100,
                      height: 15,
                      width: 15,
                      backgroundColor: '#CD2F38',
                    }}
                  />
                )}
              </TouchableOpacity>
              <Text
                style={{
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  color: '#4A4A4A',
                  marginLeft: 8,
                }}>
                No
              </Text>
            </View>

            <InputBox
              heading={'Any referral Code?'}
              value={referalCode}
              setValue={setReferalCode}
              inputBox={true}
              editable={yes}
              error={error.refer}
            />

            <InputBox
              heading={'Minimum earning expectation from Vedic Meet?'}
              value={earningExpectation}
              setValue={setEarningExpectation}
              inputBox={true}
              error={error.earningExpectation}
            />

            <InputBox
              heading={'Bio'}
              value={bio}
              setValue={setBio}
              inputBox={true}
              error={error.bio}
            />
          </View>
        </ScrollView>
        <ContinueButton onPress={handleValidation} />
      </KeyboardAvoidingView>
    </Header>
  );
};

export default SignUp_3;
