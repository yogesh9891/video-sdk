import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Modal,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import Header from '../../components/Header';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import ContinueButton from '../../components/ContinueButton';
import InputBox from '../../components/InputBox';
import FONTS from '../../constants/Fonts';
import MobileInput from '../../components/MobileInput';

import { requiredMatch } from '../../constants/Validations';
import PagerView from 'react-native-pager-view';

const emailRegex =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

const SignUp_1 = ({
  navigation,
  route,
}: {
  navigation: any;
  route: { params: { name: string; email: string } };
}) => {

  const [overlaypermissionModal, setOverlaypermissionModal] = useState(false)

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [number, setNumber] = useState('');
  const [countryCode, setCountryCode] = useState('91');
  const [error, setError] = useState({
    name: false,
    email: false,
    mobile: false,
  });

  useEffect(() => {
    if (route.params) {
      setName(route.params?.name);
      setEmail(route.params?.email);
    }
  }, []);

  const handleValidation = () => {
    const nameMatch = requiredMatch(name);
    const emailMatch = email.match(emailRegex) == null;
    const mobileMatch = number.length < 10;

    console.log(nameMatch, emailMatch, mobileMatch)
    setError({ name: nameMatch, email: emailMatch, mobile: mobileMatch });
    !nameMatch && !mobileMatch && !emailMatch && checkUniqueFields();
  };

  const checkUniqueFields = async () => {
    handleSubmit()
    // setOverlaypermissionModal(true)
    // const url = BASE_URL + ENDPOINTS.authStack.checkUniqueFields;
    // const _payload = {
    //   email: email,
    //   mobile: number,
    // };
    // try {
    //   const response = await _publicPut(url, _payload);
    //   response.code == 200 && handleSubmit();
    // } catch (error) {
    //   switch (error?.response?.data?.code) {
    //     case 409:
    //       setError(error => ({ ...error, mobile: true }));
    //       break;
    //     case 404:
    //       setError(error => ({ ...error, email: true }));
    //       break;
    //   }
    // }
  };

  const handleSubmit = () => {
    navigation.navigate('SignUp_2', {
      inputData: {
        name: name,
        email: email,
        number: number,
        countryCode: `+${countryCode}`,
      },
    });
  };

  return (
    <Header heading="Registration form" navigation={navigation}>

      <Modal
        animationType="slide"
        transparent={false}
        visible={overlaypermissionModal}
        onRequestClose={() => setOverlaypermissionModal(false)}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', padding: 20 }}>
           <Text style={{ fontSize: 20, fontWeight: '600', color: '#4A4A4A', textAlign: 'center', marginBottom: 40 }}>Thank you for registering with Vedic Meet.</Text>
           <Text style={{ fontSize: 16, color: '#666666', textAlign: 'center', lineHeight: 24 }}>Our Support team will contact you within 3-4 working days for verification process.</Text>
          <View style={{ marginTop: responsiveHeight(12),width: responsiveWidth(80) }}>
          <ContinueButton onPress={()=>{
            navigation.goBack()
           }} />
          </View>
        </View>
      </Modal>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          key={0}
          style={{ backgroundColor: '#FFF', flex: 1 }}>
          <View style={{ marginTop: responsiveHeight(2), flex: 1 }}>
            <Text
              style={{
                color: '#4A4A4A',
                fontSize: 16,
                borderBottomWidth: 0.8,
                paddingBottom: responsiveHeight(1),
                borderColor: '#4A4A4A',
                fontFamily: FONTS.FONT_REGULAR,
                marginLeft: responsiveWidth(6),
              }}>
              Personal Details
            </Text>

            <InputBox
              heading={'Name*'}
              value={name}
              setValue={setName}
              inputBox={true}
              disabled={route.params != undefined}
              error={error.name}
            />

            <MobileInput
              value={number}
              onChangeText={setNumber}
              countryCode={countryCode}
              maxLength={10}
              selectedValue={setCountryCode}
              error={error.mobile}
            />
            {(route.params == undefined) &&
              <InputBox
                heading={'Email*'}
                value={email}
                setValue={setEmail}
                inputBox={true}
                disabled={route.params != undefined}
                error={error.email}
              />}
          </View>
        </ScrollView>

        <ContinueButton onPress={handleValidation} />
      </KeyboardAvoidingView>
    </Header>
  );
};

export default SignUp_1;

const styles = StyleSheet.create({});
