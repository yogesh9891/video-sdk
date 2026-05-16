import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  Pressable,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import React, {SetStateAction, useEffect, useState} from 'react';
import Header from '../../components/Header';
import {responsiveHeight} from 'react-native-responsive-dimensions';
import InputBox from '../../components/InputBox';
import ContinueButton from '../../components/ContinueButton';
import {RouteProp} from '@react-navigation/native';
import {
  ENDPOINTS,
  _publicGet,
  _publicPut,
} from '../../constants/Networking';
import DropdownComponent from '../../components/DropDownComponent';
import {calculateHeight, calculateWidth} from '../../constants/Dimensions';
import ImageSourceModal from '../../components/ImageSourceModal';
import {arrayMatch, requiredMatch} from '../../constants/Validations';
import DatePicker from 'react-native-date-picker';
import { API_URL } from '../../utils/constants';

type ListProps = {
  _id: number;
  title: string;
};

type TemporaryDropdownArray = [{label: string; value: string}] | any[];

const dummyDropdown = [{label: 'None', value: 'none'}];

const genderDropdown = [
  {label: 'Male', value: 'male'},
  {label: 'Female', value: 'female'},
  {label: 'Non-Binary', value: 'non-binary'},
];
const maritalStatusDropdown = [
  {label: 'Married', value: 'married'},
  {label: 'Unmarried', value: 'unmarried'},
  {label: 'Divorced', value: 'divorced'},
];

const SignUp_2 = ({
  navigation,
  route,
}: {
  navigation: any;
  route: RouteProp<{params: {inputData: {}}}>;
}) => {
  const inputData = route?.params?.inputData;
  const dummyProfilePicture = Image.resolveAssetSource(
    require('../../assets/images/DummyProfilePicture.jpg'),
  ).uri;
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [maritalStatus, setMaritalStatus] = useState('');
  const [primarySkill, setPrimarySkill] = useState<string[]>([]);
  const [primarySkillList, setPrimarySkillList] = useState<string[]>([]);
  const [otherSkill, setOtherSkill] = useState<string[]>([]);
  const [expertise, setExpertise] = useState<string[]>([]);
  const [expertiseArray, setExpertiseArray] = useState<string[]>([]);
  const [expertiseList, setExpertiseList] = useState<{label: string; value: string}[]>([]);
  const [language, setLanguage] = useState<string[]>([]);
  const [languageList, setLanguageList] = useState<{label: string; value: string}[]>([]);
  const [experience, setExperience] = useState('');
  const [workHour, setWorkHour] = useState('');
  const [hearVedic, setHearVedic] = useState('');
  const [otherWorking, setOtherWorking] = useState('');
  const [skillList, setSkillList] = useState<{label: string; value: string}[]>([]);
  const [profilePicture, setProfilePicture] = useState<string | undefined>();
  const [error, setError] = useState({
    gender: false,
    dateOfBirth: false,
    address: false,
    city: false,
    state: false,
    pincode: false,
    maritalStatus: false,
    primarySkill: false,
    otherSkill: false,
    expertise: false,
    language: false,
    experience: false,
    workHour: false,
    hearVedic: false,
    otherWorking: false,
    profilePicture: false,
  });
  const [pickerVisible, setPickerVisible] = useState({
    date: false,
    image: false,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const url = API_URL +'/'+ ENDPOINTS.masterData;
    const arrayMap = [
      {key: 'skillList', state: setSkillList},
      {key: 'categoryList', state: setExpertiseList},
      {key: 'languageList', state: setLanguageList},
    ];
    try {
      const response = await _publicGet(url);
      if (response.data.code == 200) {
        arrayMap.map(mapElement => {
          const newList: {label: string; value: string}[] = [];
          response.data.result[mapElement.key].map((element: {title: string}) => {
            newList.push({label: element.title, value: element.title});
          });
          mapElement.state(newList);
        });
      }
    } catch (error) {
      arrayMap.map(element => {
        element.state(dummyDropdown);
      });
    }
  };

  const handleSkillDropdown = (value: string) => {
    const arr = [...primarySkillList];
    const label = skillList?.filter(element => {
      if (element.value == value) return element.label;
    })[0]?.label;
    if (label) {
      const duplicateElement = arr.find(element => element == label);
      if (duplicateElement == undefined) {
        setPrimarySkillList([...arr, label]);
        setPrimarySkill([...primarySkill, value]);
      }
    }
  };

  const handleExperienceDropdown = (value: string) => {
    const arr = [...expertiseArray];
    const label = expertiseList?.filter(element => {
      if (element.value == value) return element.label;
    })[0]?.label;
    if (label) {
      const duplicateElement = arr.find(element => element == label);
      if (duplicateElement == undefined) {
        setExpertiseArray([...arr, label]);
        setExpertise([...expertise, value]);
      }
    }
  };

  const handleOtherSkillDropdown = (value: string) => {
    const arr = [...otherSkill];
    const label = skillList?.filter(element => {
      if (element.value == value) return element.label;
    })[0]?.label;
    if (label) {
      const duplicateElement = arr.find(element => element == label);
      if (duplicateElement == undefined) {
        setOtherSkill([...arr, label]);
      }
    }
  };

  const handleLanguageDropdown = (value: string) => {
    const arr = [...language];
    const label = languageList?.filter(element => {
      if (element.value == value) return element.label;
    })[0]?.label;
    if (label) {
      const duplicateElement = arr.find(element => element == label);
      if (duplicateElement == undefined) {
        setLanguage([...arr, label]);
      }
    }
  };

  const removeSkillElement = (
    data: string[],
    value: string,
    mutateState: SetStateAction<string[]>,
  ) => {
    const skillId = skillList?.filter(element => {
      return element.label == value;
    })[0]?.value;
    const newArray = primarySkillList.filter(element => element != value);
    const newIDArray = primarySkill.filter(id => id != skillId);
    setPrimarySkillList(newArray);
    setPrimarySkill(newIDArray);
  };

  const removeOtherSkillElement = (
    data: string[],
    value: string,
    mutateState: SetStateAction<string[]>,
  ) => {
    const newArray = otherSkill.filter(element => element != value);
    setOtherSkill(newArray);
  };

  const removeExpertiseElement = (
    data: string[],
    value: string,
    mutateState: SetStateAction<string[]>,
  ) => {
    const expertiseId = expertiseList?.filter(element => {
      return element.label == value;
    })[0]?.value;
    const newArray = expertiseArray.filter(element => element != value);
    const newIDArray = expertise.filter(id => id != expertiseId);
    setExpertiseArray(newArray);
    setExpertise(newIDArray);
  };

  const removeElement = (
    data: string[],
    value: string,
    mutateState: SetStateAction<string[]>,
  ) => {
    const newArray = data.filter(element => {
      return element != value;
    });
    if (typeof mutateState === 'function') {
      mutateState(newArray);
    }
  };

  const handleDatePickerVisibility = () => {
    setPickerVisible({...pickerVisible, date: !pickerVisible.date});
  };

  const handleImagePickerVisibility = () => {
    setPickerVisible({...pickerVisible, image: !pickerVisible.image});
  };

  const mutateImage = (image: string) => {
    setProfilePicture(image);
  };

  const handleValidation = () => {
    // const genderMatch = requiredMatch(gender);
    // const dobMatch = requiredMatch(dateOfBirth);
    // const addressMatch = requiredMatch(address);
    // const cityMatch = requiredMatch(city);
    // const stateMatch = requiredMatch(state);
    // const pincodeMatch = requiredMatch(pincode);
    // const maritalStatusMatch = requiredMatch(maritalStatus);
    // const primarySkillMatch = arrayMatch(primarySkill);
    // const otherSkillMatch = arrayMatch(otherSkill);
    // const expertiseMatch = arrayMatch(expertise);
    // const languageMatch = arrayMatch(language);
    // const experienceMatch = requiredMatch(experience);
    // const workHourMatch = requiredMatch(workHour);
    // const hearVedicMatch = requiredMatch(hearVedic);
    // const otherWorkingMatch = requiredMatch(otherWorking);
    // const profilePictureMatch = requiredMatch(profilePicture);
    // setError({
    //   gender: genderMatch,
    //   dateOfBirth: dobMatch,
    //   address: addressMatch,
    //   city: cityMatch,
    //   state: stateMatch,
    //   pincode: pincodeMatch,
    //   maritalStatus: maritalStatusMatch,
    //   primarySkill: primarySkillMatch,
    //   expertise: expertiseMatch,
    //   language: languageMatch,
    //   experience: experienceMatch,
    //   workHour: workHourMatch,
    //   hearVedic: hearVedicMatch,
    //   otherWorking: otherWorkingMatch,
    //   profilePicture: profilePictureMatch,
    //   otherSkill: otherSkillMatch,
    // });
    // !genderMatch &&
    //   !dobMatch &&
    //   !addressMatch &&
    //   !cityMatch &&
    //   !stateMatch &&
    //   !pincodeMatch &&
    //   !maritalStatusMatch &&
    //   !primarySkillMatch &&
    //   !expertiseMatch &&
    //   !languageMatch &&
    //   !experienceMatch &&
    //   !workHourMatch &&
    //   !hearVedicMatch &&
    //   !otherWorkingMatch &&
    //   !profilePictureMatch &&
    //   !otherSkillMatch &&
      handleSubmit();
  };

  const handleSubmit = () => {
    navigation.navigate('SignUp_3', {
      inputData: {
        ...inputData,
        gender: gender,
        dateOfBirth: dateOfBirth,
        address: address,
        city: city,
        state: state,
        pincode: pincode,
        maritalStatus: maritalStatus,
        primarySkill: primarySkill,
        otherSkill: otherSkill,
        expertise: expertise,
        language: language,
        experience: experience,
        workHour: workHour,
        hearVedic: hearVedic,
        otherWorking: otherWorking,
        profilePicture: profilePicture,
      },
    });
  };

  return (
    <Header heading="Skills" pageNumber={2}>
      <KeyboardAvoidingView behavior="padding" style={{flex: 1}}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{backgroundColor: '#FFF'}}>
          <Pressable
            style={{alignSelf: 'center'}}
            onPress={handleImagePickerVisibility}>
            <Image
              source={{
                uri: profilePicture ? profilePicture : dummyProfilePicture,
              }}
              style={styles.profilePicture}
            />
            <Image
              source={require('../../assets/icons/Edit.png')}
              style={styles.editIcon}
            />
          </Pressable>

          <Text style={styles.profilePicturePlaceholder}>Profile Pic</Text>
          {error.profilePicture && <Text style={styles.error}>Required</Text>}
          <View style={{marginTop: responsiveHeight(1.5), marginBottom: 12}}>
            <DropdownComponent
              dataNew={genderDropdown}
              placeholder="Gender"
              setValueNew={value => setGender(value)}
              error={error.gender}
            />
            <Pressable onPress={handleDatePickerVisibility}>
              <InputBox
                heading={'Date of Birth'}
                value={dateOfBirth.substring(3, 15)}
                setValue={setDateOfBirth}
                inputBox={true}
                clickHandler={handleDatePickerVisibility}
                disabled
                error={error.dateOfBirth}
                inputProps={{}}
              />
            </Pressable>
            <InputBox
              heading={'Address'}
              value={address}
              setValue={setAddress}
              inputBox={true}
              error={error.address}
              inputProps={{}}
            />

            <InputBox
              heading={'City'}
              value={city}
              setValue={setCity}
              inputBox={true}
              error={error.city}
              inputProps={{}}
            />

            <InputBox
              heading={'State'}
              value={state}
              setValue={setState}
              inputBox={true}
              error={error.state}
              inputProps={{}}
            />

            <InputBox
              heading={'Pincode'}
              value={pincode}
              setValue={(value: string) => !isNaN(Number(value)) && setPincode(value)}
              inputBox={true}
              error={error.pincode}
              inputProps={{}}
            />

            <DropdownComponent
              dataNew={skillList}
              placeholder="Primary Skills"
              setValueNew={handleSkillDropdown as any}
              multipleArray={primarySkillList}
              mutateState={setPrimarySkill}
              removeElement={removeSkillElement}
              error={error.primarySkill}
            />

            <DropdownComponent
              dataNew={skillList}
              placeholder="Other Skills"
              setValueNew={handleOtherSkillDropdown as any}
              multipleArray={otherSkill}
              mutateState={setOtherSkill}
              removeElement={removeOtherSkillElement}
              error={error.otherSkill}
            />

            <DropdownComponent
              dataNew={maritalStatusDropdown}
              placeholder="Marital Status"
              setValueNew={value => setMaritalStatus(value)}
              error={error.maritalStatus}
            />

            <DropdownComponent
              dataNew={expertiseList}
              placeholder="Select Expertise"
              setValueNew={handleExperienceDropdown as any}
              multipleArray={expertiseArray}
              mutateState={setExpertise}
              removeElement={removeExpertiseElement}
              error={error.expertise}
            />

            <DropdownComponent
              dataNew={languageList}
              placeholder="Select Language"
              setValueNew={handleLanguageDropdown as any}
              multipleArray={language}
              mutateState={setLanguage}
              removeElement={removeElement}
              error={error.language}
            />

            <InputBox
              heading={'Experience in Years'}
              value={experience}
              setValue={setExperience}
              inputBox={true}
              error={error.experience}
              inputProps={{keyboardType: "numeric"}}
            />

            <InputBox
              heading={'How many hours can you work daily?'}
              value={workHour}
              setValue={(value: string) => {
                const numValue = Number(value);
                if (numValue >= 0 && numValue <= 24) {
                  setWorkHour(value);
                }
              }}
              inputBox={true}
              error={error.workHour}
              inputProps={{keyboardType: "numeric"}}
            />

            <InputBox
              heading={'Where did you hear about Vedic Meet?'}
              value={hearVedic}
              setValue={setHearVedic}
              inputBox={true}
              error={error.hearVedic}
              inputProps={{}}
            />

            <InputBox
              heading={
                'Are you working on any other online astrology platform?'
              }
              value={otherWorking}
              setValue={setOtherWorking}
              inputBox={true}
              error={error.otherWorking}
              inputProps={{}}
            />
          </View>
        </ScrollView>
        <ContinueButton onPress={handleValidation} />
        <DatePicker
          modal
          open={pickerVisible.date}
          date={new Date()}
          mode="date"
          maximumDate={new Date()}
          onConfirm={value => setDateOfBirth(value.toString())}
          onCancel={handleDatePickerVisibility}
        />
        {pickerVisible.image && (
          <ImageSourceModal
            modalSwitch={handleImagePickerVisibility}
            mutateImage={mutateImage}
          />
        )}
      </KeyboardAvoidingView>
    </Header>
  );
};

const styles = StyleSheet.create({
  profilePicture: {
    width: calculateWidth(30),
    height:
      Platform.OS == 'android' ? calculateHeight(15) : calculateHeight(14),
    objectFit: 'cover',
    borderRadius: 100,
    marginTop: calculateHeight(4),
  },
  editIcon: {
    width: calculateWidth(10),
    height: calculateHeight(5),
    objectFit: 'contain',
    alignSelf: 'flex-end',
    bottom: calculateHeight(5),
  },
  profilePicturePlaceholder: {
    color: '#4A4A4A',
    textAlign: 'center',
  },
  error: {
    color: 'red',
    textAlign: 'center',
    marginTop: calculateHeight(1),
  },
});

export default SignUp_2;
