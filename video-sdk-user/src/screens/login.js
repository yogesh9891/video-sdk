import { View, Text, Image, TouchableOpacity, TextInput, StyleSheet, ImageBackground, Modal, Pressable, ScrollView, StatusBar, KeyboardAvoidingView, TouchableWithoutFeedback, Linking, Button, Animated, Dimensions, BackHandler, Platform } from 'react-native'
import LinearGradient from 'react-native-linear-gradient';
import PagerView from 'react-native-pager-view'
import React, { useEffect, useRef, useState, useCallback, useMemo, memo } from 'react'
import { useDispatch, useSelector } from 'react-redux';
import { Keyboard } from 'react-native';
import OtpInputs from 'react-native-otp-inputs';

import controller from '../utils/controller/_index';
import { setUser } from '../store/slices/user';
import { AppleIcon, IndiaFlagIcon } from '../utils/icons';
import { _appScreens } from './_names';
import { STORAGE_KEYS } from '../utils/constant';
import { getValueFromAsyncStorage, setValueInAsyncStorage, showToast } from '../utils/functions/commons';
import FONTS from '../constants/Fonts';
import { responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions';
import IMAGES from '../constants/Images';
import { calculateHeight } from '../constants/Dimensions';
import RBSheet from 'react-native-raw-bottom-sheet';
import MainButton from '../components/ButtonComponent/MainButton';
import COLORS from '../constants/Colors';
import FastImage from 'react-native-fast-image';
import { updateUserData } from '../redux/features/userDetailsSlice';
import useFirebaseMessaging, { firebaseToken } from '../utils/firebase';
import RNRestart from 'react-native-restart';
import { getDeviceId } from '../utils/devices';
import { AutoCompleteText } from '../components/styled';
import { CustomDatePickerModal, DatePickerModal } from '../components/commons';
import useUserIP from '../hooks/useUserIP';
import { getConfettiHTML } from '../assets/confetti-animation.js';
import { WebView } from 'react-native-webview';
import { getStoredTrackingParams } from '../utils/urlTracking';
import useUnifiedAnalytics from '../hooks/useUnifiedAnalytics';
import { AppEventsLogger } from 'react-native-fbsdk-next';
import { requestNotificationPermissions } from '../utils/notifications/index.js';
const { sendReferrerToBackend } = require('../utils/referrerTracking');


const problems = ['Depression', 'Stress', 'Relationship', 'Anxiety', 'Career', 'Finance', 'Health', 'Marriage', 'Exam', 'Family'];


export default function Screen({ navigation }) {
    const { logEvent, logScreenView, logSignup } = useUnifiedAnalytics();
    useFirebaseMessaging();
    const dispatch = useDispatch();
    const [activePage, setActivePage] = React.useState(0);
    const [isOtpVerifying, setIsOtpVerifying] = React.useState(false);
    const [code, setCode] = React.useState(['', '', '', '']);
    const [counter, setCounter] = useState(0);
    const ref = useRef();
    const otpVerifyRef = useRef(null);
    const [isOtpSheetOpen, setIsOtpSheetOpen] = useState(false);
    const [otpSheetBusy, setOtpSheetBusy] = useState(false);
    const { ipAddress } = useUserIP();

    const timerRef = useRef(null);

    const getFirebaseToken = useCallback(async () => {
        const _firebaseToken = await firebaseToken();
        if (_firebaseToken) {
            setRegisterData(e => ({ ...e, fcmToken: _firebaseToken }));
        }
    }, []);

    // Optimized counter timer with proper cleanup
    useEffect(() => {
        if (counter > 0) {
            timerRef.current = setTimeout(() => {
                setCounter(oldVal => (oldVal > 0 ? oldVal - 1 : 0));
            }, 1000);
        }
        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };
    }, [counter]);

    const [totalConsultancyTaken, setTotalConsultancyTaken] = useState(0);

    const [registerData, setRegisterData] = React.useState({
        name: '',
        phone: '',
        // email: '',
        phonePrefix: '91',
        // gender: '',
        // dob: new Date(),
        // timeOfBirth: '',
        // placeOfBirth: null,
        // placeLatLong: null,
        // problems: [],
        userType: 'user',
        fcmToken: '',
        deviceUUID: null
    });

    const checkConsultationStatusWithThisDevice = useCallback(async () => {
        try {
            const _deviceUUID = getDeviceId();
            const _response = await controller.auth.checkConsultationStatusWithThisDevice({
                deviceUUID: _deviceUUID
            });
            if (_response?.success) {
                setTotalConsultancyTaken(_response?.data || 0);
            }
        } catch (error) {
            setTotalConsultancyTaken(0);
        }
    }, []);

    useEffect(() => {
        getFirebaseToken();
        checkConsultationStatusWithThisDevice();

        const _deviceId = getDeviceId();
        if (_deviceId) {
            setRegisterData(e => ({
                ...e,
                deviceUUID: _deviceId
            }))
        }
    }, [getFirebaseToken, checkConsultationStatusWithThisDevice]);

    // Disable device back button on sign-up screens
    useEffect(() => {
        const backAction = () => {
            // Return true to prevent default back button behavior
            return true;
        };

        const backHandler = BackHandler.addEventListener(
            "hardwareBackPress",
            backAction
        );

        const checkPermissions = async () => {
            await requestNotificationPermissions();
        };
        checkPermissions();

        return () => backHandler.remove();
    }, []);



    const pagerRef = React.useRef(null);

    const handlePageChange = useCallback((index) => {
        setActivePage(index);
        pagerRef.current?.setPage(index);
    }, []);

    const sendOtp = useCallback(async () => {
        console.log('registerData : ', registerData);
        const { data, success, message } = await controller.auth.login(registerData);
        console.log('data : ', data);
        if (!success) {
            showToast(message || 'Something went wrong');
            return;
        }
        openOtpSheet();
    }, [registerData]);

    const handleResendOTP = useCallback(async () => {
        const { data, success, message } = await controller.auth.resendOtp(registerData);
        if (!success) {
            showToast(message || 'Something went wrong');
            return;
        }
        openOtpSheet();
    }, [registerData]);

    const verifyOtp = useCallback(async () => {
        try {
            const { data, success, message } = await controller.auth.verifyOtp({
                ...registerData,
                otp: code
            });
            if (!success) {
                showToast(message || 'Something went wrong');
                return;
            };

            otpVerifyRef.current?.close();
            setIsOtpVerifying(false);

            if (data?.isNewUser) {
                handlePageChange(1);
            } else {
                setTimeout(async () => {
                    dispatch(setUser(data.user));
                    await setValueInAsyncStorage(STORAGE_KEYS.userToken, data.token);
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'app', params: { screen: _appScreens.home } }],
                    });
                }, 350); // Slightly more than the close animation
            }
        } catch (error) {
            console.error("Error in verifyOtp:", error);
            showToast('Something went wrong');
            // Ensure components are closed even on error
            otpVerifyRef.current?.close();
            setIsOtpVerifying(false);
        }
    }, [registerData, code, handlePageChange, dispatch, navigation]);

    const registerUser = useCallback(async () => {
        // Get tracking parameters
        const trackingParams = await getStoredTrackingParams();

        // Add source tracking to registration data
        const registrationDataWithSource = {
            ...registerData,
            source: trackingParams?.source || null,
            utm_source: trackingParams?.utm_source || null,
            utm_medium: trackingParams?.utm_medium || null,
            utm_campaign: trackingParams?.utm_campaign || null,
            utm_term: trackingParams?.utm_term || null,
            utm_content: trackingParams?.utm_content || null,
        };

        const { data, success, message } = await controller.auth.register(registrationDataWithSource);
        if (!success) {
            showToast(message || 'Something went wrong');
            return;
        }

        // Log signup event with platform-specific names
        let params = {
            ipAddress: ipAddress,
            user_id: data?.user?.details?.phone,
            user_userId: data?.user?.userId,
            name: data?.user?.name,
            phone: data?.user?.details?.phone,
            source: trackingParams?.source || 'direct',
            ipAddress: ipAddress,
            platform: "android",
            // email: data.user?.details?.email || null,
            registration_method: "phone_otp",
            timestamp: new Date().toISOString(),
        }

        await logSignup(params);

        await setValueInAsyncStorage(STORAGE_KEYS.userToken, data?.token);
        await setValueInAsyncStorage('completeRegistration', JSON.stringify(params));
        dispatch(setUser(data?.user));
        dispatch(updateUserData(data?.user));

        // Send referrer data to backend after successful registration
        try {
            await sendReferrerToBackend(data?.user?.details?.phone);
        } catch (error) {
            console.log('Error sending referrer after registration:', error);
        }
        // Set a flag to indicate this user just registered
        // 1. if call continue active : then call no matter start it
        // 2. if not active then navigate to consultant list or available consultant 
        if (data?.navigateToConsultant?.isActive) {
            await setValueInAsyncStorage(STORAGE_KEYS.continueToConsultantScreen, JSON.stringify({
                at: new Date(),
                isReallyNewUser: totalConsultancyTaken === 0,
                consultantID: data?.navigateToConsultant?.consultantID
            }));
        };

        RNRestart.restart();
    }, [registerData, ipAddress, logSignup, dispatch, totalConsultancyTaken]);

    const openOtpSheet = useCallback(() => {
        if (!isOtpSheetOpen && !otpSheetBusy) {
            setOtpSheetBusy(true);
            otpVerifyRef.current?.open();
        }
    }, [isOtpSheetOpen, otpSheetBusy]);


    // const socialLogin = [
    //     {
    //         id: 1,
    //         title: 'Continue with Google',
    //         image: IMAGES.GOOGLE_ICON,
    //         onPress: async () => {
    //             try {
    //                 await GoogleSignin.hasPlayServices();
    //                 const usrInfo = await GoogleSignin.signIn();
    //                 if (usrInfo.data.user.email) {
    //                     const body1 = {
    //                         userType: 'user',
    //                         email: usrInfo.data.user.email,
    //                         deviceType: Platform.OS
    //                     };
    //                     setRegisterData(e => ({ ...e, email: usrInfo.data.user.email }));
    //                     controller.auth.SocialLogin(body1)
    //                         .then(async data => {
    //                             console.log("response : ", data)
    //                             if (data.success) {
    //                                 // await setValueInAsyncStorage(
    //                                 //     'UserToken',
    //                                 //     data?.result?.accessToken,
    //                                 // );
    //                                 // await setValueInAsyncStorage(STORAGE_KEYS.userToken, data.token);
    //                                 // await setValueInAsyncStorage('UserAlreadySignin', 'true');
    //                                 if (data?.success && data?.data?.data?.isUserNew) {
    //                                     handlePageChange(1);
    //                                 } else if (data?.success && !data?.data?.data?.isUserNew && data?.data?.data?.user) {
    //                                     dispatch(setUser(data.data.data.user));
    //                                     await setValueInAsyncStorage(STORAGE_KEYS.userToken, data.data.data.token);
    //                                     navigation.reset({
    //                                         index: 0,
    //                                         routes: [{ name: 'app', params: { screen: _appScreens.home } }],
    //                                     });
    //                                 }
    //                             }
    //                         })
    //                         .catch(error => {
    //                             console.log(error);
    //                         });
    //                 }
    //                 // setUserInfo(usrInfo?.user);
    //             } catch (error) {
    //                 setLoading(false);
    //                 console.log(error);
    //                 if (error.code === statusCodes.SIGN_IN_CANCELLED) {
    //                     // user cancelled the login flow
    //                 } else if (error.code === statusCodes.IN_PROGRESS) {
    //                     // operation (e.g. sign in) is in progress already
    //                 } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
    //                     // play services not available or outdated
    //                 } else {
    //                     // some other error happened
    //                 }
    //             }
    //         }
    //     },
    // ];

    // Memoize RBSheet custom styles
    const rbSheetCustomStyles = useMemo(() => ({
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
    }), []);

    const handleOtpSheetOpen = useCallback(() => {
        setIsOtpSheetOpen(true);
        setOtpSheetBusy(false);
    }, []);

    const handleOtpSheetClose = useCallback(() => {
        setIsOtpSheetOpen(false);
        setOtpSheetBusy(false);
    }, []);

    const handleCloseOtpSheet = useCallback(() => {
        otpVerifyRef.current?.close();
    }, []);

    const handleResendOtpPress = useCallback(() => {
        handleResendOTP();
        setCounter(30);
        ref.current?.reset();
    }, [handleResendOTP]);

    const handleSendOtpPress = useCallback(() => {
        sendOtp();
        setCounter(30);
    }, [sendOtp]);

    return <>

        <RBSheet
            ref={otpVerifyRef}
            onOpen={handleOtpSheetOpen}
            onClose={handleOtpSheetClose}
            closeOnDragDown={false}
            closeOnPressMask={true}
            customStyles={rbSheetCustomStyles}>
            <View style={styles.otpSheetContainer}>
                <View style={styles.otpHeader}>
                    <Text style={styles.otpHeading}>Enter passcode</Text>
                    <TouchableOpacity onPress={handleCloseOtpSheet}>
                        <Image source={IMAGES.CLOSE_ICON} style={styles.closeIcon} />
                    </TouchableOpacity>
                </View>
                <Text style={styles.otpParagraph}>
                    We have sent a 4-digit Vedic Code on your mobile number +91
                    -{registerData?.phone}
                </Text>
                <View style={styles.otpInputContainer}>
                    <OtpInputs
                        ref={ref}
                        clearTextOnFocus={false}
                        contextMenuHidden={true}
                        autofillFromClipboard={true}
                        autoFocus={true}
                        inputContainerStyles={styles.otpInputContainerStyle}
                        inputStyles={Platform.OS === 'ios' ? styles.otpInputStyleIOS : styles.otpInputStyleAndroid}
                        handleChange={code => setCode(code.toString())}
                        numberOfInputs={4}
                    />
                </View>
                {counter < 1 ? (
                    <View style={styles.resendContainer}>
                        <Text style={styles.resendText}>
                            Didn't get the code?{' '}
                        </Text>
                        <TouchableOpacity onPress={handleResendOtpPress}>
                            <Text style={styles.resendLinkText}>
                                Resend Vedic Code
                            </Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <Text style={styles.resendTimerText}>
                        {`You can resend OTP in (${counter} second)`}
                    </Text>
                )}
                <MainButton
                    onPress={verifyOtp}
                    title={'Verify'}
                    containerStyle={styles.verifyButtonContainer}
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
                key='0'
                registerData={registerData}
                setRegisterData={setRegisterData}
                navigation={navigation}
                isActive={activePage === 0}
                // socialLogin={socialLogin}
                sendOtp={handleSendOtpPress}
            />
            <FinalMessageCMP
                key='1'
                activePage={activePage}
                isPageActive={activePage === 1}
                timerComplete={registerUser}
            />
        </PagerView>
    </>
}

const FinalMessageCMP = memo(({ activePage, timerComplete, dob, isPageActive, registerData }) => {
    const { logEvent, logScreenView } = useUnifiedAnalytics();
    const countdownTimerRef = useRef(null);

    useEffect(() => {
        if (isPageActive) {
            logScreenView('FinalMessageCMP');
        }
    }, [isPageActive, logScreenView]);

    const [countdown, setCountdown] = useState(5);

    // Optimized countdown timer with proper cleanup
    useEffect(() => {
        if (isPageActive && countdown > 0) {
            countdownTimerRef.current = setInterval(() => {
                setCountdown((prevCount) => {
                    if (prevCount <= 1) {
                        timerComplete();
                        return 0;
                    }
                    return prevCount - 1;
                });
            }, 1000);
        }
        return () => {
            if (countdownTimerRef.current) {
                clearInterval(countdownTimerRef.current);
            }
        };
    }, [isPageActive, countdown, timerComplete]);


    return (
        <>
            <View style={styles.mainContainer}>
                <FastImage
                    source={IMAGES.LOADING_SQUARE_GIF}
                    style={styles.loadingImage}
                    resizeMode='contain'
                />
                {/* <Text style={styles.headingStyle}>{message}</Text> */}
                <Text style={styles.headingStyle}>We are Connecting you with our best consultants</Text>
                {/* <Text style={styles.subHeadingStyle}>
                    No Worries at all your first Five Minutes Chats is absolutely Free!
                </Text> */}
                <Text style={styles.subHeadingStyle}>
                    {String(countdown).padStart(2, '0')}
                </Text>
                <Text style={styles.secondsText}>seconds</Text>
                <FastImage
                    source={IMAGES.CIRCLE_LOADING_GIF}
                    style={styles.loadingImage}
                    resizeMode='contain'
                />
            </View>
        </>
    );
});

const ConfettiAnimation = memo(({ fullscreen = false }) => {
    const htmlContent = useMemo(() => getConfettiHTML(), []);
    const windowDimensions = useMemo(() => Dimensions.get('window'), []);

    const containerStyle = useMemo(() => fullscreen ? {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1000,
        width: windowDimensions.width,
        height: windowDimensions.height,
    } : {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1,
    }, [fullscreen, windowDimensions]);

    return (
        <View style={[containerStyle, { pointerEvents: 'none' }]}>
            <WebView
                source={{ html: htmlContent }}
                style={{
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'transparent',
                }}
                scrollEnabled={false}
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                startInLoadingState={false}
                mixedContentMode="compatibility"
                allowsInlineMediaPlayback={true}
                mediaPlaybackRequiresUserAction={false}
                pointerEvents="none"
            />
        </View>
    );
});

export const CongratulationCMP = memo(({ isModalOpen, continueHandler, textMessages }) => {
    const { logEvent, logScreenView } = useUnifiedAnalytics();

    useEffect(() => {
        if (isModalOpen) {
            logScreenView('CongratulationCMP');
        }
    }, [isModalOpen, logScreenView]);
    return (
        <>
            {/* Fullscreen Confetti Animation */}
            <ConfettiAnimation fullscreen={true} />

            <View key="4" style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                padding: 10
            }}>
                <View style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 40,
                    padding: 40,
                    alignItems: 'center',
                    shadowColor: '#000',
                    shadowOffset: {
                        width: 0,
                        height: 4,
                    },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    elevation: 8,
                    width: '90%',
                    maxWidth: 400
                }}>
                    <Text style={{
                        fontSize: 28,
                        fontWeight: 'bold',
                        color: '#D93025',
                        textAlign: 'center',
                        marginBottom: 20
                    }}>
                        Congratulations!!
                    </Text>

                    <Text style={{
                        fontSize: 18,
                        color: '#333333',
                        textAlign: 'center',
                        marginBottom: 8,
                        lineHeight: 24
                    }}>
                        <Text style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', fontSize: 18, color: '#333333', textAlign: 'center', marginBottom: 8, lineHeight: 24 }}>
                            {textMessages?.direct_screen_message || <> You get the <Image
                                source={IMAGES.VEDIC_COIN}
                                style={{
                                    width: 20,
                                    height: 20,
                                    resizeMode: 'contain',
                                    marginHorizontal: 2,
                                    marginBottom: -2
                                }}
                            /> 1/min offer with Top 3% Celebrity Astrologer!</>}
                        </Text>
                    </Text>

                    <Text style={{
                        fontSize: 20,
                        fontWeight: 'bold',
                        color: '#333333',
                        textAlign: 'center',
                        marginBottom: 30
                    }}>
                        Expires in 30 Minutes!!
                    </Text>

                    <TouchableOpacity
                        onPress={continueHandler}
                        style={{
                            backgroundColor: '#D93025',
                            paddingVertical: 12,
                            paddingHorizontal: 40,
                            borderRadius: 25,
                            width: '100%',
                            alignItems: 'center'
                        }}
                    >
                        <Text style={{
                            color: '#ffffff',
                            fontSize: 16,
                            fontWeight: '500',
                            textAlign: 'center'

                        }}>
                            Consult Now
                        </Text>
                    </TouchableOpacity>
                </View>
            </View >
        </>
    )
});

const ProblemSelectionCMP = ({ registerData, setRegisterData, continueHandler, isActive }) => {
    const { logEvent, logScreenView } = useUnifiedAnalytics();

    useEffect(() => {
        if (isActive) {
            logScreenView('ProblemSelectionCMP');
        }
    }, [isActive]);
    const _problems = [
        { name: 'Depression', key: 'depression', image: IMAGES.DEPRESSION_ICON, bgColor: '#5C6885', bgColor2: '#5E2A65' },
        { name: 'Career', key: 'career', image: IMAGES.CAREER_IMAGE, bgColor: '#217CDF', bgColor2: '#ACEEFC' },
        { name: 'Relationship', key: 'relationship', image: IMAGES.RELATIONSHIP_IMAGE, bgColor: '#BD3266', bgColor2: '#6A2872' },
        { name: 'Marriage', key: 'marriage', image: IMAGES.MARRIAGE_IMAGE, bgColor: '#F7539E', bgColor2: '#FE737B' },
        { name: 'Finance', key: 'finance', image: IMAGES.FINANCE_IMAGE, bgColor: '#215F6D', bgColor2: '#55C383' },
        { name: 'Exam', key: 'exam', image: IMAGES.EXAM_IMAGE, bgColor: '#533B86', bgColor2: '#23BCD4' },
        { name: 'Health', key: 'health', image: IMAGES.HEALTH_IMAGE, bgColor: '#F38C82', bgColor2: '#FBD988' },
        { name: 'Family', key: 'family', image: IMAGES.FAMILY_IMAGE, bgColor: '#3BB8B3', bgColor2: '#43DF9A' },
    ];

    const selectedProblems = registerData?.problems || [];
    const maxProblems = 1;

    const toggleProblem = (key) => {
        setRegisterData(prev => {
            const currentProblems = prev.problems || [];
            if (currentProblems.includes(key)) {
                return {
                    ...prev,
                    problems: currentProblems.filter(p => p !== key)
                };
            }
            if (currentProblems.length >= maxProblems) {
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
        <View style={{ flex: 1, padding: 28, gap: 20, marginTop: 20 }}>
            <View style={{}}>
                <Text style={{ fontSize: 32, fontWeight: '500', textAlign: 'center', color: '#000', marginBottom: 12 }}>
                    Problem Status
                </Text>
                <Text style={{ fontSize: 16, color: '#666', textAlign: 'center' }}>
                    Choose up to 1 Problem.......Pleaseeeee
                </Text>
            </View>
            <View style={styles.problemGrid}>
                {_problems.map((problem) => {
                    const isSelected = selectedProblems.includes(problem.key);
                    const isDisabled = !isSelected && selectedProblems.length >= maxProblems;

                    return (
                        <TouchableOpacity
                            key={problem.key}
                            onPress={() => toggleProblem(problem.key)}
                            disabled={isDisabled}
                            style={[
                                styles.problemItem,
                                { backgroundColor: 'transparent' },
                                // isSelected && styles.problemItemSelected,
                                isDisabled && styles.problemItemDisabled
                            ]}
                        >
                            <LinearGradient
                                colors={[problem.bgColor, problem.bgColor2]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 0, y: 1 }}
                                style={[
                                    styles.problemItemGradient,
                                    // isSelected && styles.problemItemSelected,
                                    isDisabled && styles.problemItemDisabled
                                ]}
                            >
                                <Image
                                    source={problem.image}
                                    style={[styles.problemImage, isDisabled && { opacity: 0.5 }]}
                                    resizeMode="contain"
                                />
                                <Text style={[styles.problemText, isDisabled && { opacity: 0.5 }]}>{problem.name}</Text>
                                <View style={styles.checkmarkContainer}>
                                    <Image source={isSelected ? IMAGES.TICK_ICON_NEW : IMAGES.BEFORESELECTION} style={styles.checkmark} resizeMode="contain" />
                                </View>
                            </LinearGradient>
                        </TouchableOpacity>
                    )
                })}
            </View>
            <TouchableOpacity
                onPress={continueHandler}
                style={[
                    styles.continueButton,
                    selectedProblems.length === 0 && styles.continueButtonDisabled
                ]}
                disabled={selectedProblems.length === 0}
            >
                <Text style={styles.continueText}>Next</Text>
            </TouchableOpacity>
        </View>
    );
};

const DateOfBirthSelectionCMP = ({ registerData, setRegisterData, continueHandler, isActive }) => {
    const { logEvent, logScreenView } = useUnifiedAnalytics();

    useEffect(() => {
        if (isActive) {
            logScreenView('DateOfBirthSelectionCMP');
        }
    }, [isActive]);
    const [showPicker, setShowPicker] = useState(false);
    const [tempDate, setTempDate] = useState(registerData?.dob || new Date());
    const _dateOfBirth = registerData?.dob ? registerData.dob.toLocaleDateString() : 'Date of Birth';

    return <View key="4" style={{ flex: 1, padding: 20, gap: 100 }}>
        <View style={{ flex: 1, justifyContent: 'center', gap: 100 }}>
            <View>
                <Text style={{ fontSize: 32, fontWeight: '500', textAlign: 'center', color: '#000', marginBottom: 12 }}>Your Date of Birth</Text>
                <Text style={{ fontSize: 16, color: '#666', marginBottom: 20, textAlign: 'center' }}>Your Birth Date is Very Beautiful Just Like You</Text>
            </View>

            <View style={styles.datePickerContainer}>
                <TouchableOpacity onPress={() => {
                    setTempDate(registerData?.dob || new Date());
                    setShowPicker(true);
                }}>
                    <Text style={{ fontSize: 28, color: '#666', textAlign: 'center', fontWeight: '500', paddingVertical: 4, letterSpacing: 4 }}>
                        {_dateOfBirth}
                    </Text>
                </TouchableOpacity>
                <CustomDatePickerModal
                    isVisible={showPicker}
                    setIsVisible={setShowPicker}
                    mode="date"
                    onConfirm={(value, readableDate) => {
                        setRegisterData(prev => ({ ...prev, dob: value }));
                    }}
                />
            </View>
        </View>

        <TouchableOpacity
            onPress={() => {
                if (!registerData?.dob) {
                    showToast('Please select your date of birth');
                    return;
                }
                continueHandler()
            }}
            style={styles.continueButton}>
            <Text style={styles.continueText}>Next</Text>
        </TouchableOpacity>
    </View>
}

const TimeOfBirthSelectionCMP = ({ registerData, setRegisterData, continueHandler, isActive }) => {
    const { logEvent, logScreenView } = useUnifiedAnalytics();

    useEffect(() => {
        if (isActive) {
            logScreenView('TimeOfBirthSelectionCMP');
        }
    }, [isActive]);
    const [showPicker, setShowPicker] = useState(false);
    const [tempDate, setTempDate] = useState(registerData?.timeOfBirth || new Date());

    return <View key="5" style={{ flex: 1, padding: 20, gap: 100 }}>
        <View style={{ flex: 1, justifyContent: 'center', gap: 100 }}>
            <View>
                <Text style={{ fontSize: 32, fontWeight: '500', textAlign: 'center', color: '#000', marginBottom: 12 }}>Your Time of Birth</Text>
                <Text style={{ fontSize: 16, color: '#666', marginBottom: 20, textAlign: 'center' }}>Your Birth Date is Very Beautiful Just Like You</Text>
            </View>

            <View style={styles.datePickerContainer}>
                <TouchableOpacity onPress={() => {
                    setTempDate(registerData?.timeOfBirth || new Date());
                    setShowPicker(true);
                }}>
                    <Text style={{ fontSize: 28, color: '#666', textAlign: 'center', fontWeight: '500', paddingVertical: 4, letterSpacing: 4 }}>
                        {registerData?.timeOfBirth ? registerData.timeOfBirth.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Time of Birth'}
                    </Text>
                </TouchableOpacity>

                <CustomDatePickerModal
                    isVisible={showPicker}
                    setIsVisible={setShowPicker}
                    mode="time"
                    onConfirm={(value, readableDate) => {
                        setRegisterData(prev => ({ ...prev, timeOfBirth: value }));
                    }}
                />
            </View>
        </View>

        <TouchableOpacity
            onPress={() => {
                if (!registerData?.timeOfBirth) {
                    showToast('Please select your time of birth');
                    return;
                }
                continueHandler()
            }}
            style={styles.continueButton}>
            <Text style={styles.continueText}>Next</Text>
        </TouchableOpacity>
    </View>
}

const PlaceOfBirthSelectionCMP = ({ registerData, setRegisterData, continueHandler, isActive }) => {
    const { logEvent, logScreenView } = useUnifiedAnalytics();

    useEffect(() => {
        if (isActive) {
            logScreenView('PlaceOfBirthSelectionCMP');
        }
    }, [isActive]);
    return <View key="6" style={{ flex: 1, padding: 20, gap: 100 }}>
        <View style={{ flex: 1, justifyContent: 'center', gap: 100 }}>
            <View>
                <Text style={{ fontSize: 32, fontWeight: '500', textAlign: 'center', color: '#000', marginBottom: 12 }}>Your Place of Birth</Text>
            </View>
            <AutoCompleteText
                value={registerData?.placeOfBirth}
                onChange={(value) => {
                    setRegisterData(prev => ({ ...prev, placeOfBirth: value }))
                }}
                error={null}
                touched={false}
                onPlaceSelection={_loc => {
                    setRegisterData(prev => ({ ...prev, placeLatLong: _loc }))
                }}
                _styles={{
                    autocompleteContainer: {
                        marginBottom: 0,
                        zIndex: 9999,
                        elevation: 9999,
                        position: 'relative',
                        backgroundColor: 'transparent',
                        borderWidth: 0,
                    },
                    input: {
                        fontSize: 16,
                        color: '#4A4A4A',
                        backgroundColor: 'transparent',
                    }
                }}
            />
            <Text style={{ fontSize: 14, textAlign: 'center', color: '#000', marginTop: 24 }}>*Please select place of birth from suggestion list</Text>
        </View>

        <TouchableOpacity
            onPress={() => {
                if (!registerData?.placeLatLong) {
                    showToast('Please select your place of birth');
                    return;
                }
                continueHandler()
            }}
            style={styles.continueButton}>
            <Text style={styles.continueText}>Next</Text>
        </TouchableOpacity>
    </View>
}

const NameSelectionCMP = ({ registerData, setRegisterData, continueHandler, isActive }) => {
    const { logEvent, logScreenView } = useUnifiedAnalytics();

    useEffect(() => {
        if (isActive) {
            logScreenView('NameSelectionCMP');
        }
    }, [isActive]);
    return <View key="2" style={{ flex: 1, padding: 20, justifyContent: 'center', gap: 100 }}>
        <View>
            <Text style={{ fontSize: 32, fontWeight: '500', textAlign: 'center', color: '#000', marginBottom: 12 }}>Your Name</Text>
            <Text style={{ fontSize: 16, color: '#000', marginBottom: 20, textAlign: 'center' }}>To make your journey happy, let's get to {'\n'}know you better</Text>
        </View>
        <TextInput
            value={registerData?.name}
            onChangeText={(text) => {
                setRegisterData(_ => ({ ..._, name: text }))
            }}
            style={{ borderBottomWidth: 0.5, textAlign: 'center', color: '#666666', fontWeight: '700', fontSize: 26, marginHorizontal: 24 }}
            placeholder='Name'
            placeholderTextColor="#000"
        />
        <TouchableOpacity
            onPress={continueHandler}
            style={styles.continueButton}>
            <Text style={styles.continueText}>Next</Text>
        </TouchableOpacity>
    </View>
}

const GenderSelectionCMP = ({ registerData, setRegisterData, continueHandler, isActive }) => {
    const { logEvent, logScreenView } = useUnifiedAnalytics();

    useEffect(() => {
        if (isActive) {
            logScreenView('GenderSelectionCMP');
        }
    }, [isActive]);
    return <View key="3" style={{ flex: 1, padding: 20, justifyContent: 'center', gap: 100 }}>
        <View style={{ flex: 1, gap: 70, marginTop: 120 }}>
            <View>
                <Text style={{ fontSize: 32, fontWeight: '500', textAlign: 'center', color: '#000', marginBottom: 12 }}>Your Gender</Text>
                <Text style={{ fontSize: 16, color: '#000', marginBottom: 20, textAlign: 'center' }}>To make your journey happy, let's get to {'\n'}know your better</Text>
            </View>
            <View style={{ gap: 12 }}>
                <TouchableOpacity
                    onPress={() => setRegisterData(prev => ({ ...prev, gender: 'male' }))}
                    style={[
                        styles.genderButton,
                        registerData?.gender === 'male' && styles.genderButtonActive
                    ]}>
                    <Text style={[
                        styles.genderButtonText,
                        registerData?.gender === 'male' && styles.genderButtonTextActive
                    ]}>Male</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => setRegisterData(prev => ({ ...prev, gender: 'female' }))}
                    style={[
                        styles.genderButton,
                        registerData?.gender === 'female' && styles.genderButtonActive
                    ]}>
                    <Text style={[
                        styles.genderButtonText,
                        registerData?.gender === 'female' && styles.genderButtonTextActive
                    ]}>Female</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => setRegisterData(prev => ({ ...prev, gender: 'binary' }))}
                    style={[
                        styles.genderButton,
                        registerData?.gender === 'binary' && styles.genderButtonActive
                    ]}>
                    <Text style={[
                        styles.genderButtonText,
                        registerData?.gender === 'binary' && styles.genderButtonTextActive
                    ]}>Non-Binary</Text>
                </TouchableOpacity>
            </View>
        </View>
        <TouchableOpacity
            onPress={continueHandler}
            style={styles.continueButton}>
            <Text style={styles.continueText}>Next</Text>
        </TouchableOpacity>
    </View>
}



const PhoneLoginCMP = memo(({
    sendOtp,
    registerData,
    setRegisterData,
    navigation,
    isActive,
    // socialLogin
}) => {
    const inputRef = useRef();
    const { logEvent, logScreenView } = useUnifiedAnalytics();
    const animationIntervalRef = useRef(null);

    useEffect(() => {
        if (isActive) {
            logScreenView('PhoneLoginCMP');
        }
    }, [isActive, logScreenView]);

    const [animatedText, setAnimatedText] = useState(problems[0]);
    const slideAnim = useRef(new Animated.Value(0)).current;
    const opacityAnim = useRef(new Animated.Value(1)).current;

    // Optimize animation to only run when component is active
    useEffect(() => {
        if (!isActive) return;

        animationIntervalRef.current = setInterval(() => {
            // Start exit animation
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: -50,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                })
            ]).start(() => {
                // Change text and reset position
                setAnimatedText(problems[Math.floor(Math.random() * problems.length)]);
                slideAnim.setValue(50);
                opacityAnim.setValue(0);

                // Start enter animation
                Animated.parallel([
                    Animated.timing(slideAnim, {
                        toValue: 0,
                        duration: 300,
                        useNativeDriver: true,
                    }),
                    Animated.timing(opacityAnim, {
                        toValue: 1,
                        duration: 300,
                        useNativeDriver: true,
                    })
                ]).start();
            });
        }, 2000);

        return () => {
            if (animationIntervalRef.current) {
                clearInterval(animationIntervalRef.current);
            }
        };
    }, [isActive, slideAnim, opacityAnim]);

    const handlePhoneChange = useCallback((text) => {
        setRegisterData(prev => ({ ...prev, phone: text }));
    }, [setRegisterData]);

    const handleTermsPress = useCallback(() => {
        Linking.openURL('https://vedicmeet.com/terms-conditions');
    }, []);

    const handlePrivacyPress = useCallback(() => {
        Linking.openURL('https://vedicmeet.com/privacy-policy');
    }, []);

    const animatedTextStyle = useMemo(() => ({
        color: COLORS.PRIMARY_COLOR,
        fontSize: 28,
        fontWeight: '500',
        textAlign: 'left',
        transform: [{ translateY: slideAnim }],
        opacity: opacityAnim
    }), [slideAnim, opacityAnim]);
    return (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View key="1" style={{ flex: 1 }}>
                    <ImageBackground
                        source={IMAGES.LOGIN_IMAGE}
                        style={{ flex: 1, justifyContent: 'center', padding: 34 }}
                    >
                        <Text style={{ color: '#000', fontSize: 28, fontWeight: '500', textAlign: 'center', marginTop: 20 }}>
                            Solve Your
                        </Text>
                        <View style={styles.animatedTextContainer}>
                            <Animated.Text style={animatedTextStyle}>
                                {animatedText}
                            </Animated.Text>
                            <Text style={styles.todayText}>Today</Text>
                        </View>
                    </ImageBackground>
                    <View style={styles.loginFormContainer}>
                        <Text style={styles.welcomeText}>Welcome!</Text>
                        <Text style={styles.signUpText}>Sign Up! To Solve Your Problems</Text>
                        <View style={styles.phoneInputContainer}>
                            <TouchableOpacity style={styles.countrySelector}>
                                <IndiaFlagIcon w={28} c={'#000'} />
                            </TouchableOpacity>
                            <View style={styles.phoneInputWrapper}>
                                <Text style={styles.phonePrefix}>+91</Text>
                                <TextInput
                                    keyboardType='numeric'
                                    value={registerData?.phone}
                                    style={styles.phoneInput}
                                    placeholder="Enter Mobile Number"
                                    onChangeText={handlePhoneChange}
                                    placeholderTextColor="#000"
                                />
                            </View>
                        </View>

                        {/* <View style={styles.dividerContainer}>
                            <View style={styles.divider} />
                            <Text style={styles.orText}>or</Text>
                            <View style={styles.divider} />
                        </View>
                        {Platform.OS === 'android' ? <View style={{
                            flexDirection: 'row', justifyContent: 'center', gap: 24, marginBottom: 10
                        }}>
                            {socialLogin.map(item => (
                                <View key={item.id}>
                                    <SocialButton
                                        containerStyle={{ marginTop: 20 }}
                                        onPress={() => {
                                            console.log("here run")
                                            item.onPress(),
                                                setRegisterData('')
                                        }}
                                        image={item.image}
                                        title={item.title}
                                    />
                                </View>
                            ))}
                        </View> :
                            <TouchableOpacity style={styles.appleButton}   >
                                <AppleIcon w={32} c={'#000'} />
                            </TouchableOpacity>
                        } */}


                        <Text style={styles.termsText}>
                            By "Continuing" you are accepting Vedic Meet's{' '}
                            <Text onPress={handleTermsPress} style={styles.linkText}>Terms & Conditions</Text> and{' '}
                            <Text onPress={handlePrivacyPress} style={styles.linkText}>Privacy Policy</Text>
                        </Text>

                        <TouchableOpacity onPress={sendOtp} style={styles.continueButton} disabled={registerData?.phone?.length < 10}>
                            <Text style={styles.continueText}>Continue</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
    )
});

const OTPVerifier = ({ code, setCode, isActive }) => {
    const { logEvent, logScreenView } = useUnifiedAnalytics();

    useEffect(() => {
        if (isActive) {
            logScreenView('OTPVerifier');
        }
    }, [isActive]);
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
    return (
        <KeyboardAvoidingView>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View style={{ flexDirection: 'row', gap: 10, marginVertical: 12 }}>
                    {[0, 1, 2, 3].map((index) => (
                        <TextInput
                            key={index}
                            ref={inputRefs.current[index]}
                            keyboardType='numeric'
                            maxLength={1}
                            value={code[index]}
                            onChangeText={(text) => handleCodeChange(text, index)}
                            style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 8, alignItems: 'center', justifyContent: 'center', width: 50, textAlign: 'center', height: 50, fontSize: 20, fontWeight: '500' }}
                            placeholderTextColor="#000"
                        />
                    ))}
                </View>
            </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    otpHeading: {
        fontSize: 24,
        fontWeight: '500',
        color: '#000'
    },
    otpParagraph: {
        fontSize: 16,
        color: '#000',
        marginBottom: 20,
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
    phoneInputContainer: {
        flexDirection: 'row',
        overflow: 'hidden',
        gap: 10,
        marginBottom: 30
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
        color: '#000',
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 20,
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
        backgroundColor: '#e41e31',
        borderColor: '#e41e31',
    },
    genderButtonText: {
        fontSize: 16,
        textAlign: 'center',
        color: '#666666',
    },
    genderButtonTextActive: {
        color: '#fff',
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
        alignItems: 'flex-start',
        gap: 4,
        flex: 1,
        paddingBottom: 10,
    },
    problemItem: {
        width: '48%',
        height: responsiveHeight(17), // Fixed height instead of aspectRatio
        borderRadius: 28,
        marginBottom: 8,
    },
    problemItemGradient: {
        width: '100%',
        height: '100%',
        borderRadius: 28,
        padding: 12,
        paddingBottom: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    problemItemSelected: {
        borderWidth: 3,
        borderColor: '#fff',
        position: 'relative',
    },
    problemItemDisabled: {
        opacity: 0.6,
    },
    problemImage: {
        width: '35%',
        height: '35%',
        marginBottom: 8,
    },
    problemText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '400'
    },
    checkmarkContainer: {
        marginTop: 10,
        position: 'absolute',
        bottom: 10,
        alignSelf: 'center'
    },
    checkmark: {
        width: 24,
        height: 24,
        resizeMode: 'contain',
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
        marginTop: 10,
        fontSize: 16,
        color: '#000',
        marginHorizontal: '8%',
        textAlign: 'left',
        marginVertical: calculateHeight(1),
        lineHeight: 24
    },
    mainContainer: {
        flex: 1,
        paddingHorizontal: '10%',
        paddingTop: 30,
    },
    headingStyle: {
        color: COLORS.BLACK,
        fontSize: 25,
        fontFamily: FONTS.FONT_REGULAR,
        marginTop: '15%',
        alignSelf: 'center',
        justifyContent: 'center',
        fontWeight: '600',
        textAlign: 'center',
    },
    subHeadingStyle: {
        color: COLORS.TUNDORA,
        fontSize: 18,
        fontFamily: FONTS.FONT_REGULAR,
        marginTop: "20%",
        alignSelf: 'center',
        justifyContent: 'center',
        textAlign: 'center',
    },
    loadingImage: {
        width: responsiveWidth(40),
        height: responsiveHeight(25),
        alignSelf: 'center',
        justifyContent: 'center',
        marginTop: '20%',
    },
    otpSheetContainer: {
        paddingHorizontal: 30,
        paddingVertical: 16,
    },
    otpHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    closeIcon: {
        height: 30,
        width: 30,
    },
    otpInputContainer: {
        height: responsiveHeight(8),
        width: responsiveWidth(62),
        marginTop: 25,
    },
    otpInputContainerStyle: {
        backgroundColor: '##FFFFFF61',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.BLACK,
    },
    otpInputStyleIOS: {
        paddingHorizontal: 20,
        paddingVertical: 15,
        color: COLORS.BLACK,
    },
    otpInputStyleAndroid: {
        marginLeft: 13,
        marginRight: 5,
        marginVertical: 0,
        color: COLORS.BLACK,
    },
    resendContainer: {
        flexDirection: 'row',
    },
    resendText: {
        fontFamily: FONTS.FONT_REGULAR,
        fontSize: 16,
        color: COLORS.BLACK,
        marginTop: 10,
    },
    resendLinkText: {
        fontFamily: FONTS.FONT_REGULAR,
        fontSize: 16,
        color: '#c92f38',
        marginTop: 10,
    },
    resendTimerText: {
        fontFamily: FONTS.FONT_REGULAR,
        fontSize: 16,
        color: COLORS.BLACK,
    },
    verifyButtonContainer: {
        marginTop: 35,
        borderRadius: 40,
    },
    secondsText: {
        color: COLORS.TUNDORA,
        fontSize: 18,
        fontFamily: FONTS.FONT_REGULAR,
        marginTop: 10,
        alignSelf: 'center',
        justifyContent: 'center',
        textAlign: 'center',
    },
    animatedTextContainer: {
        height: 40,
        justifyContent: 'center',
        alignItems: 'flex-start',
        marginTop: 10,
        position: 'relative',
        paddingHorizontal: 34,
        flexDirection: 'row',
    },
    todayText: {
        color: '#000',
        fontSize: 28,
        fontWeight: '500',
        textAlign: 'left',
        marginLeft: 8,
    },
    loginFormContainer: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
        padding: 20,
        marginTop: -20,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: -4,
        },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 8,
    },
    phoneInputWrapper: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#ddd',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        borderRadius: 8,
    },
    phonePrefix: {
        color: '#000',
        fontSize: 16,
        fontWeight: '500',
        marginLeft: 10,
    },
});