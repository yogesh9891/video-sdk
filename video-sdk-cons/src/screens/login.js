import { View, Text, Image, TouchableOpacity, TextInput, StyleSheet, ImageBackground, Pressable, ScrollView, ToastAndroid, StatusBar, Platform } from 'react-native'
import PagerView from 'react-native-pager-view'
import React, { useRef, useState, useEffect } from 'react'
import { useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DatePicker from 'react-native-date-picker';

import controller from '../utils/controller/_index';
import { setUser } from '../store/slices/user';
import { AppleIcon, IndiaFlagIcon } from '../utils/icons';
import { _appScreens } from './_names';
import { COLORS, STORAGE_KEYS } from '../utils/constants';
import { responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions';
import IMAGES from '../constants/Images';
import FONTS from '../constants/Fonts';
import MobileInputContinue from '../components/MobileInputContinue';
import ContinueButton from '../components/ContinueButton';
import { calculateHeight } from '../constants/Dimensions';
import RBSheet from 'react-native-raw-bottom-sheet';
import OtpInputs from 'react-native-otp-inputs';
import { MainButton } from '../components/Button';
import { showToast } from '../utils/functions/commons';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { ENDPOINTS } from '../constants/Networking';

export default function Screen({ navigation }) {

    const dispatch = useDispatch();
    const [activePage, setActivePage] = React.useState(0);
    const [isOtpVerifying, setIsOtpVerifying] = React.useState(false);
    const [code, setCode] = React.useState('');
    const [counter, setCounter] = useState(0);
    const [registerData, setRegisterData] = React.useState({
        name: '',
        phone: '',
        phonePrefix: '91',
        email: '',
        password: '',
        gender: '',
        dob: new Date(),
        problems: [],
        userType: 'cons'
    });
    const ref = useRef();
    const otpVerifyRef = useRef();
    const pagerRef = React.useRef(null);

    const handlePageChange = (index) => {
        setActivePage(index);
        pagerRef.current.setPage(index);
    };
    useEffect(() => {

        GoogleSignin.configure({
          webClientId:
            '568366652867-rkk7pdld3v27ssesinpes1cee2ajnfur.apps.googleusercontent.com',
          iosClientId:
            '568366652867-0279d4k285c9dan1vjq697thdt6rtaqd.apps.googleusercontent.com',
        });
    }, []);

   

 

    const sendOtp = async () => {
        const { data, success, message } = await controller.auth.login(registerData);
        if (!success) {
            showToast(message);
            return;
        }
        setCounter(30);
        setCode('');
        setIsOtpVerifying(true);
        otpVerifyRef.current?.open();
    }
    const handleResendOTP = async () => {
        const { data, success, message } = await controller.auth.resendOtp(registerData);
        if (!success) {
            showToast(message);
            return;
        }
        setCounter(30);
        setCode('');
        ref.current?.reset();
    }

    const verifyOtp = async () => {
        try {
            const { data, success, message } = await controller.auth.verifyOtp({
                ...registerData,
                otp: code
            });
            if (!success) {
                showToast(message);
                return;
            }
            if (data?.token && data?.consultant) {
                // Close the sheet first
                otpVerifyRef.current?.close();
                setIsOtpVerifying(false);

                // Store token in AsyncStorage
                await AsyncStorage.setItem(STORAGE_KEYS.userToken, data.token);

                // Update Redux store with token
                dispatch(setUser(data.consultant));

                // Wait for the sheet to close (e.g., 300ms), then navigate
                setTimeout(() => {
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'app', params: { screen: _appScreens.home } }],
                    });
                }, 300);
                return;
            }

            // Handle unsuccessful verification
            otpVerifyRef.current?.close();
            setIsOtpVerifying(false);
            handlePageChange(1);
        } catch (error) {
            console.error("Error in verifyOtp:", error);
            showToast('Something went wrong');
            // Ensure components are closed even on error
            otpVerifyRef.current?.close();
            setIsOtpVerifying(false);
        }
    }

    // Add useEffect for counter
    useEffect(() => {
        let timer;
        if (counter > 0) {
            timer = setInterval(() => {
                setCounter(prevCounter => prevCounter - 1);
            }, 1000);
        }
        return () => {
            if (timer) {
                clearInterval(timer);
            }
        };
    }, [counter]);

    return <>

        <RBSheet
            ref={otpVerifyRef}
            onOpen={() => {
                setIsOtpVerifying(true);
            }}
            onClose={() => {
                setIsOtpVerifying(false);
            }}
            closeOnDragDown={false}
            closeOnPressMask={true}
            customStyles={{
                wrapper: {
                    backgroundColor: '#00000028',
                },
                draggableIcon: {
                    backgroundColor: '#0A0A0A',
                },
                container: {
                    borderTopStartRadius: 20,
                    borderTopEndRadius: 20,
                    height: 'auto',
                    paddingTop: 10,
                    paddingBottom: 60
                },
            }}>
            <View style={{ paddingHorizontal: 30, paddingVertical: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.otpHeading}>Enter passcode</Text>
                    <TouchableOpacity onPress={() => otpVerifyRef.current?.close()}>
                        <Image source={IMAGES.CLOSE_ICON} style={{ height: 30, width: 30 }} />
                    </TouchableOpacity>
                </View>
                <Text style={{ color: COLORS.dark }}>
                    We have sent a 4-digit Vedic Code on your mobile number +91
                    -{registerData.phone}
                </Text>
                <View
                    style={{
                        height: responsiveHeight(8),
                        width: responsiveWidth(62),
                        marginTop: 25,

                        // borderWidth:1
                    }}>
                    <OtpInputs
                        ref={ref}
                        clearTextOnFocus={false}
                        contextMenuHidden={true}
                        autofillFromClipboard={true}
                        autoFocus={true}
                        inputContainerStyles={{
                            backgroundColor: '#FFFFFF61',
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor: COLORS.dark,
                        }}
                        inputStyles={[
                            Platform.OS === 'ios'
                                ? {
                                    // borderWidth:1,
                                    // marginLeft: 18,
                                    // marginRight: 20,
                                    paddingHorizontal: 20,
                                    paddingVertical: 15,
                                    color: COLORS.dark,
                                }
                                : {
                                    // borderWidth:1,

                                    marginLeft: 13,
                                    marginRight: 5,
                                    marginVertical: 0,
                                    color: COLORS.dark,
                                },
                        ]}
                        handleChange={code => setCode(code)}
                        numberOfInputs={4}
                    />
                </View>
                {counter < 1 ? (
                    <View style={{ flexDirection: 'row' }}>
                        <Text
                            style={[
                                {
                                    fontFamily: FONTS.FONT_REGULAR,
                                    fontSize: 16,
                                    color: COLORS.dark,
                                    marginTop: 10
                                },
                            ]}>
                            Didn't get the code?{' '}
                        </Text>
                        <TouchableOpacity
                            onPress={() => {
                                handleResendOTP();
                            }}>
                            <Text
                                style={[
                                    {
                                        fontFamily: FONTS.FONT_REGULAR,
                                        fontSize: 16,
                                        color: '#c92f38',
                                        marginTop: 10

                                    },
                                ]}>
                                Resend Vedic Code
                            </Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <Text
                        style={[
                            {
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 16,
                                color: COLORS.dark,
                                marginTop: 10
                            },
                        ]}>
                        {`You can resend OTP in ${counter} seconds`}
                    </Text>
                )}
                <MainButton
                    onPress={verifyOtp}
                    title={'Verify'}
                    containerStyle={{ marginTop: 35, borderRadius: 40 }}
                />
            </View>
        </RBSheet>
        <PagerView
            initialPage={0}
            ref={pagerRef}
            scrollEnabled={false}
            onPageSelected={(e) => setActivePage(e.nativeEvent.position)}
            style={{ flex: 1 }}
        >
            <PhoneLoginCMP
                key='1'
                registerData={registerData}
                setRegisterData={setRegisterData}
                sendOtp={sendOtp}
                navigation={navigation}
            />
            <NameSelectionCMP
                key='2'
                registerData={registerData}
                setRegisterData={setRegisterData}
                continueHandler={() => {
                    handlePageChange(2)
                }}
            />
            <GenderSelectionCMP
                key='3'
                registerData={registerData}
                setRegisterData={setRegisterData}
                continueHandler={() => {
                    handlePageChange(3)
                }}
            />
            <DateOfBirthSelectionCMP
                key='4'
                registerData={registerData}
                setRegisterData={setRegisterData}
                navigation={navigation}
                continueHandler={() => {
                    handlePageChange(4)
                }}
            />
            <ProblemSelectionCMP
                key='5'
                registerData={registerData}
                setRegisterData={setRegisterData}
                continueHandler={() => {
                    handlePageChange(5)
                }}
            />
            <FinalMessageCMP
                key='6'
                activePage={activePage}
                timerComplete={() => {
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'app', params: { screen: _appScreens.home } }],
                    });
                }}
            />
        </PagerView>
    </>
}

const FinalMessageCMP = ({ activePage, timerComplete }) => {
    const [seconds, setSeconds] = React.useState(5);

    React.useEffect(() => {
        // Only start timer when activePage is 5
        if (activePage !== 5) return;

        let timer = setInterval(() => {
            setSeconds((prevSeconds) => {
                if (prevSeconds <= 1) {
                    clearInterval(timer);
                    timerComplete();
                    return 0;
                }
                return prevSeconds - 1;
            });
        }, 1000);

        // Cleanup on unmount
        return () => {
            if (timer) {
                clearInterval(timer);
            }
        };
    }, [activePage]);

    return (
        <View style={{ flex: 1, padding: 28, justifyContent: 'center', alignItems: 'center' }}>
            <View style={styles.iconContainer}>
                <Image
                    source={{ uri: 'https://media.istockphoto.com/id/1312818032/photo/lots-of-multi-coloured-cubes-moving-in-space-to-come-together-to-form-an-abstract-thumbs-up.webp?a=1&b=1&s=612x612&w=0&k=20&c=G6kFZxv4xx7Gg5ozLIrsvShTMkBbdaxyYEqifdiQhgc=' }} // Make sure to add your icon
                    style={styles.icon}
                    resizeMode="contain"
                />
                <View style={styles.dotAccent1} />
                <View style={styles.dotAccent2} />
                <View style={styles.dotAccent3} />
            </View>

            <View style={{ alignItems: 'center', gap: 20, marginTop: 40 }}>
                <Text style={styles.messageText}>
                    Tum toh leader banne hi aaye ho, lagta hai business karne ki soch rahe ho!
                </Text>

                <View style={{ alignItems: 'center', gap: 8 }}>
                    <Text style={styles.subText}>
                        Your app is about to be ready for you in
                    </Text>
                    <Text style={styles.timerText}>
                        {seconds}{'\n'}seconds
                    </Text>
                </View>
            </View>
        </View>
    );
};

const ProblemSelectionCMP = ({ registerData, setRegisterData, continueHandler }) => {
    const _problems = [
        { name: 'Depression', key: 'depression', image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/depression', bgColor: '#6B5B95' },
        { name: 'Career', key: 'career', image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/career', bgColor: '#55C1FF' },
        { name: 'Relationship', key: 'relationship', image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/relationship', bgColor: '#FF6B8A' },
        { name: 'Marriage', key: 'marriage', image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/marriage', bgColor: '#8B4513' },
        { name: 'Finance', key: 'finance', image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/finance', bgColor: '#3CB371' },
        { name: 'Exam', key: 'exam', image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/exam', bgColor: '#4B0082' },
        { name: 'Health', key: 'health', image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/health', bgColor: '#20B2AA' },
        { name: 'Family', key: 'family', image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/family', bgColor: '#FFA07A' },
    ];

    const toggleProblem = (key) => {
        setRegisterData(prev => {
            const currentProblems = prev.problems || [];
            if (currentProblems.includes(key)) {
                return {
                    ...prev,
                    problems: currentProblems.filter(p => p !== key)
                };
            }
            if (currentProblems.length >= 3) {
                // If already 3 problems selected, don't add more
                return prev;
            }
            return {
                ...prev,
                problems: [...currentProblems, key]
            };
        });
    };

    return (
        <View style={{ flex: 1, padding: 28, gap: 20 }}>
            <View>
                <Text style={{ fontSize: 32, fontWeight: '500', textAlign: 'center', color: '#000', marginBottom: 12 }}>
                    Problem Status
                </Text>
                <Text style={{ fontSize: 16, color: '#666', textAlign: 'center' }}>
                    Choose up to 3 Problems.......Pleaseeeee
                </Text>
            </View>

            <ScrollView
                contentContainerStyle={styles.problemGrid}
                showsHorizontalScrollIndicator={false}
            >
                {_problems.map((problem) => {
                    const isSelected = (registerData.problems || []).includes(problem.key);
                    return (
                        <TouchableOpacity
                            key={problem.key}
                            onPress={() => toggleProblem(problem.key)}
                            style={[
                                styles.problemItem,
                                { backgroundColor: problem.bgColor },
                                isSelected && styles.problemItemSelected
                            ]}
                        >
                            <Image
                                source={{ uri: 'https://images.unsplash.com/photo-1735615479436-6a697c3e0d48?q=80&w=1932&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D' }}
                                style={styles.problemImage}
                                resizeMode="contain"
                            />
                            <Text style={styles.problemText}>{problem.name}</Text>
                        </TouchableOpacity>
                    )
                })}
            </ScrollView>

            <TouchableOpacity
                onPress={continueHandler}
                style={[
                    styles.continueButton,
                    (!registerData.problems || registerData.problems.length === 0) && styles.continueButtonDisabled
                ]}
                disabled={!registerData.problems || registerData.problems.length === 0}
            >
                <Text style={styles.continueText}>Next</Text>
            </TouchableOpacity>
        </View>
    );
};

const DateOfBirthSelectionCMP = ({ registerData, setRegisterData, continueHandler }) => {
    const [showPicker, setShowPicker] = useState(false);

    return <View key="4" style={{ flex: 1, padding: 20, gap: 100 }}>
        <View style={{ flex: 1, justifyContent: 'center', gap: 100 }}>
            <View>
                <Text style={{ fontSize: 32, fontWeight: '500', textAlign: 'center', color: '#000', marginBottom: 12 }}>Your Date of Birth</Text>
                <Text style={{ fontSize: 16, color: '#666', marginBottom: 20, textAlign: 'center' }}>Your Birth Date is Very Beautiful Just Like You</Text>
            </View>

            <View style={styles.datePickerContainer}>
                <TouchableOpacity onPress={() => setShowPicker(true)}>
                    <Text style={{ fontSize: 28, color: '#666', textAlign: 'center', fontWeight: '500', paddingVertical: 4, letterSpacing: 4 }}>
                        {registerData.dob ? registerData.dob.toLocaleDateString() : 'Select Date of Birth'}
                    </Text>
                </TouchableOpacity>

                <DatePicker
                    modal
                    open={showPicker}
                    date={registerData.dob || new Date()}
                    mode="date"
                    onConfirm={(selectedDate) => {
                        setShowPicker(false);
                        setRegisterData(prev => ({
                            ...prev,
                            dob: selectedDate
                        }));
                    }}
                    onCancel={() => {
                        setShowPicker(false);
                    }}
                />
            </View>
        </View>

        <TouchableOpacity
            onPress={continueHandler}
            style={styles.continueButton}>
            <Text style={styles.continueText}>Next</Text>
        </TouchableOpacity>
    </View>
}

const NameSelectionCMP = ({ registerData, setRegisterData, continueHandler }) => {
    return <View key="2" style={{ flex: 1, padding: 20, justifyContent: 'center', gap: 100 }}>
        <View>
            <Text style={{ fontSize: 32, fontWeight: '500', textAlign: 'center', color: '#000', marginBottom: 12 }}>Your Name</Text>
            <Text style={{ fontSize: 16, color: '#000', marginBottom: 20, textAlign: 'center' }}>To make your journey happy, let's get to {'\n'}know you better</Text>
        </View>
        <TextInput
            value={registerData.name}
            onChangeText={(text) => {
                setRegisterData(_ => ({ ..._, name: text }))
            }}
            style={{ borderBottomWidth: 0.5, textAlign: 'center', color: '#666666', fontWeight: '700', fontSize: 26, marginHorizontal: 24 }}
            placeholder='Name'
        />
        <TouchableOpacity
            onPress={continueHandler}
            style={styles.continueButton}>
            <Text style={styles.continueText}>Next</Text>
        </TouchableOpacity>
    </View>
}

const GenderSelectionCMP = ({ registerData, setRegisterData, continueHandler }) => {
    return <View key="3" style={{ flex: 1, padding: 20, justifyContent: 'center', gap: 100 }}>
        <View>
            <Text style={{ fontSize: 32, fontWeight: '500', textAlign: 'center', color: '#000', marginBottom: 12 }}>Your Gender</Text>
            <Text style={{ fontSize: 16, color: '#000', marginBottom: 20, textAlign: 'center' }}>To make your journey happy, let's get to {'\n'}know your better</Text>
        </View>
        <View style={{ gap: 12, flex: 1 }}>
            <TouchableOpacity
                onPress={() => setRegisterData(prev => ({ ...prev, gender: 'male' }))}
                style={[
                    styles.genderButton,
                    registerData.gender === 'male' && styles.genderButtonActive
                ]}>
                <Text style={[
                    styles.genderButtonText,
                    registerData.gender === 'male' && styles.genderButtonTextActive
                ]}>Male</Text>
            </TouchableOpacity>
            <TouchableOpacity
                onPress={() => setRegisterData(prev => ({ ...prev, gender: 'female' }))}
                style={[
                    styles.genderButton,
                    registerData.gender === 'female' && styles.genderButtonActive
                ]}>
                <Text style={[
                    styles.genderButtonText,
                    registerData.gender === 'female' && styles.genderButtonTextActive
                ]}>Female</Text>
            </TouchableOpacity>
            <TouchableOpacity
                onPress={() => setRegisterData(prev => ({ ...prev, gender: 'binary' }))}
                style={[
                    styles.genderButton,
                    registerData.gender === 'binary' && styles.genderButtonActive
                ]}>
                <Text style={[
                    styles.genderButtonText,
                    registerData.gender === 'binary' && styles.genderButtonTextActive
                ]}>Binary</Text>
            </TouchableOpacity>
        </View>
        <TouchableOpacity
            onPress={continueHandler}
            style={styles.continueButton}>
            <Text style={styles.continueText}>Next</Text>
        </TouchableOpacity>
    </View>
}

const PhoneLoginCMP = ({
    sendOtp,
    registerData,
    setRegisterData,
    navigation
}) => {
    const inputRef = useRef();
    const [isShowToast, setIsShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const dispatch = useDispatch();

    const showToastMessage = (message) => {
        setToastMessage(message);
        setIsShowToast(true);
        setTimeout(() => {
            setIsShowToast(false);
        }, 2000);
    };

    const handlePhoneChange = (text) => {
        if (text.length > 10) {
            showToastMessage('Phone number cannot be more than 10 digits');
            return;
        }
        setRegisterData(_ => ({ ..._, phone: text }));
    };

    const handlePhoneBlur = () => {
        if (registerData.phone.length > 0 && registerData.phone.length < 10) {
            showToastMessage('Phone number must be 10 digits');
        }
    };
    const socialLogin = [
        { id: 1, title: 'Continue with Google', image: IMAGES.GOOGLE_ICON },
      ];

      const GoogleSignIn = async () => {
        try {
          await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
          const response = await GoogleSignin.signIn();
          console.log("response : ", JSON.stringify(response.data.user, null, 2));
          handleSocialLogin(response.data.user.name, response.data.user.email);
          await GoogleSignin.signOut();
        } catch (error) {
          console.log("error : ", error);
          showToast(error.message);
        }
      };

      const handleSocialLogin = async (name, email) => {
        const _payload = {
          userType: 'cons',
          email: email,
          name: name,
        };
        console.log("payload : ", JSON.stringify(_payload, null, 2));
        try {
            const { data, success, message } = await controller.auth.socialLogin(_payload);
            console.log("data : ", JSON.stringify(data, null, 2));
            if (!success) {
                showToast(message);
                return;
            }
            if(data?.isUserNew){
                navigation.navigate('SignUp_1', { name: name ? name : '', email: email });
                return;
            }
            if (data?.token && !data?.isUserNew) {
                // Store token in AsyncStorage
                await AsyncStorage.setItem(STORAGE_KEYS.userToken, data.token);

                // Update Redux store with token
                dispatch(setUser(data.consultant));

                // Wait for the modal to close (e.g., 300ms), then navigate
                setTimeout(() => {
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'app', params: { screen: _appScreens.home } }],
                    });
                }, 300);
                return;
            }
        } catch (error) {
          console.log("error : ", error);
          showToast(error.message);
          if (error?.response?.data?.code == 409) {
            // Linking.openURL('https://vedicmeet.com/consultant/registration');
            // navigation.navigate('SignUp_1', { name: name ? name : '', email: email });
          }
        }
      };
    return (
        <View key="1" style={{ flex: 1, backgroundColor: '#fff' }}>
            <StatusBar
                translucent={true}
                backgroundColor={'transparent'}
                barStyle={'dark-content'}
            />
            {isShowToast && (
                <View style={styles.toastContainer}>
                    <Text style={styles.toastText}>{toastMessage}</Text>
                </View>
            )}
            <ScrollView showsVerticalScrollIndicator={false}>
                <View
                    style={{
                        flexDirection: 'row',
                        justifyContent: 'center',
                        marginTop: responsiveHeight(15),
                    }}>
                    <Image source={IMAGES.LOGO} style={{ height: 208, width: 208 }} />
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
                    <Text
                        style={{
                            fontFamily: FONTS.FONT_REGULAR,
                            fontSize: 28,
                            color: '#4A4A4A',
                        }}>
                        Vedic Meet
                    </Text>
                </View>

                <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
                    <Text
                        style={{
                            color: '#4A4A4A',
                            fontSize: 16,
                            fontFamily: FONTS.FONT_REGULAR,
                            marginTop: 8,
                        }}>
                        Join us, Become Top Consultant Today!
                    </Text>
                </View>

                <View
                    style={{
                        flexDirection: 'row',
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginTop: 12,
                    }}>
                    <View
                        style={{
                            backgroundColor: '#4A4A4A',
                            height: 7,
                            width: 7,
                            borderRadius: 100,
                        }}
                    />
                    <View style={{ backgroundColor: '#4A4A4A', height: 1, width: 284 }} />
                    <View
                        style={{
                            backgroundColor: '#4A4A4A',
                            height: 7,
                            width: 7,
                            borderRadius: 100,
                        }}
                    />
                </View>
                <View
                    style={{
                        marginTop: 68,
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginHorizontal: 33,
                    }}>
                    <View style={styles.phoneInputContainer}>
                        <TouchableOpacity style={styles.countrySelector}>
                            <IndiaFlagIcon w={28} c={'#000'} />
                        </TouchableOpacity>
                        <View style={{
                            flex: 1, borderWidth: 1, borderColor: '#ddd', flexDirection: 'row',
                            alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 8
                        }}>
                            <Text style={{ color: '#000', fontSize: 16, fontWeight: '500', marginLeft: 10 }}>+91</Text>
                            <TextInput
                                keyboardType='numeric'
                                value={registerData.phone}
                                style={styles.phoneInput}
                                placeholderTextColor={'#000'}
                                placeholder="Enter Mobile Number"
                                onChangeText={handlePhoneChange}
                                onBlur={handlePhoneBlur}
                                maxLength={10}
                            />
                        </View>
                    </View>
                </View>

                <View
                    style={{
                        marginTop: 11,
                        flexDirection: 'row',
                        justifyContent: 'center',
                    }}>
                    <Text
                        style={{
                            color: '#4A4A4A',
                            fontFamily: FONTS.FONT_REGULAR,
                            fontSize: 16,
                        }}>
                        Don't have an account?{' '}
                    </Text>
                    <TouchableOpacity onPress={() => {
                        navigation.navigate('SignUp_1')
                        // Linking.openURL('https://vedicmeet.com/consultant/registration')
                    }}>
                        <Text
                            style={{
                                color: '#C92F38',
                                fontSize: 16,
                                fontFamily: FONTS.FONT_REGULAR,
                            }}>
                            signup
                        </Text>
                    </TouchableOpacity>
                </View>
            
                

                <View>
                    <ContinueButton
                        onPress={sendOtp}
                        disabled={registerData.phone.length < 10}
                        containerStyle={{
                            marginHorizontal: 33,
                            marginTop: 22,
                            marginBottom: 14,
                            padding: 8,
                        }}
                    />
                </View>
                <Text style={styles.footer}>
                    By continuing, you agree to Vedic Meet's{' '}
                    <Text
                        style={{ color: '#015FA4B2' }}
                        onPress={() => navigation.navigate('TnCContainer')}>
                        Terms & Conditions
                    </Text>{' '}
                    and{' '}
                    <Text
                        style={{ color: '#015FA4B2' }}
                        onPress={() =>
                            navigation.navigate('TnCContainer', { type: 'privacy' })
                        }>
                        Privacy Policy
                    </Text>
                </Text>
            </ScrollView>
        </View>
    )
}

const OTPVerifier = ({ code, setCode }) => {
    const inputRefs = React.useRef([
        React.createRef(),
        React.createRef(),
        React.createRef(),
        React.createRef()
    ]);

    const handleCodeChange = (text, index) => {
        const newCode = [...code];

        // Only allow numbers
        const numericText = text.replace(/[^0-9]/g, '');

        // Update the current input
        newCode[index] = numericText;
        setCode(newCode);

        if (numericText.length === 1) {
            // Move to next input if available
            if (index < 3) {
                inputRefs.current[index + 1].current.focus();
            }
        } else if (text.length === 0) {
            // On backspace/delete
            if (index > 0) {
                // Clear current field and move to previous
                newCode[index] = '';
                setCode(newCode);
                inputRefs.current[index - 1].current.focus();
            }
        }
    };
    return <View style={{ flexDirection: 'row', gap: 10, marginVertical: 12 }}>
        {[0, 1, 2, 3].map((index) => (
            <TextInput
                key={index}
                ref={inputRefs.current[index]}
                keyboardType='numeric'
                maxLength={1}
                value={code[index]}
                onChangeText={(text) => handleCodeChange(text, index)}
                style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 8, alignItems: 'center', justifyContent: 'center', width: 50, textAlign: 'center', height: 50, fontSize: 20, fontWeight: '500' }}
            />
        ))}
    </View>
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    backgroundImage: {
        position: 'absolute',
        width: '100%',
        height: '100%',
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        padding: 20,
    },
    trustText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: 'white',
        marginTop: 40,
        marginBottom: 40,
    },
    formContainer: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 20,
    },
    welcomeText: {
        fontSize: 24,
        fontWeight: '500',
        color: '#000',
        marginBottom: 8,
    },
    signUpText: {
        fontSize: 16,
        color: '#000',
        marginBottom: 24,
    },
    reigsterText: {
        fontSize: 16,
        color: '#000',
        textAlign: 'center',
        marginTop: 13

    },
    phoneInputContainer: {
        flexDirection: 'row',
        overflow: 'hidden',
        gap: 10,
    },
    countrySelector: {
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ddd',
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderColor: '#ddd'
    },
    flagIcon: {
        width: 24,
        height: 16,
        marginRight: 5,
    },
    phoneInput: {
        flex: 1,
        padding: 10,
        color: '#000'
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 10,
    },
    divider: {
        flex: 1,
        height: 1,
        backgroundColor: '#000',
    },
    orText: {
        marginHorizontal: 10,
        color: '#000',
        fontWeight: '500',
    },
    appleButton: {
        alignSelf: 'center',
        backgroundColor: '#f5f5f5',
        padding: 12,
        borderRadius: 100,
        alignItems: 'center',
        marginBottom: 20,
    },
    appleIcon: {
        width: 24,
        height: 24,
    },
    termsText: {
        textAlign: 'center',
        fontSize: 12,
        color: '#000',
        marginBottom: 20,
        marginHorizontal: 20
    },
    linkText: {
        color: '#e41e31',
    },
    continueButton: {
        backgroundColor: '#C92F38',
        padding: 12,
        borderRadius: 100,
        alignItems: 'center',
    },
    continueText: {
        color: 'white',
        fontSize: 20,
        fontWeight: '500',
    },
    genderButton: {
        padding: 16,
        borderRadius: 12,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#eee',
    },
    genderButtonActive: {
        backgroundColor: '#ffe6e8',
        borderColor: '#e41e31',
    },
    genderButtonText: {
        fontSize: 16,
        textAlign: 'center',
        color: '#666666',
    },
    genderButtonTextActive: {
        color: '#e41e31',
    },
    datePickerContainer: {
        backgroundColor: '#fff',
        borderRadius: 12,
        overflow: 'hidden',
        marginHorizontal: 20,
    },
    problemGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 20
    },
    problemItem: {
        width: '47%',
        aspectRatio: 1,
        borderRadius: 16,
        padding: 15,
        justifyContent: 'center',
        alignItems: 'center',
    },
    problemItemSelected: {
        borderWidth: 3,
        borderColor: '#fff',
    },
    problemImage: {
        width: '60%',
        height: '60%',
        marginBottom: 10,
    },
    problemText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '500',
    },
    continueButtonDisabled: {
        opacity: 0.5,
    },
    iconContainer: {
        position: 'relative',
        width: 80,
        height: 80,
        justifyContent: 'center',
        alignItems: 'center',
    },
    icon: {
        width: 60,
        height: 60,
    },
    dotAccent1: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#55C1FF',
    },
    dotAccent2: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FF6B8A',
    },
    dotAccent3: {
        position: 'absolute',
        top: '50%',
        right: -4,
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#3CB371',
    },
    messageText: {
        fontSize: 24,
        fontWeight: '500',
        textAlign: 'center',
        color: '#000',
        lineHeight: 32,
    },
    subText: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
    },
    timerText: {
        fontSize: 20,
        fontWeight: '500',
        color: '#000',
        textAlign: 'center',
    },
    footer: {
        marginHorizontal: '8%',
        textAlign: 'left',
        marginVertical: calculateHeight(1),
    },
    toastContainer: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 50 : 30,
        left: 20,
        right: 20,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        padding: 15,
        borderRadius: 8,
        zIndex: 999,
        alignItems: 'center',
    },
    toastText: {
        color: '#fff',
        fontSize: 14,
        textAlign: 'center',
    },
    otpHeading: {
        fontSize: 24,
        fontWeight: '600',
        color: COLORS.dark,
        fontFamily: FONTS.FONT_REGULAR,
    },
});