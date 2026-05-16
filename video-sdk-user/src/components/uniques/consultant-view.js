import { View, Text, Modal, StyleSheet, TouchableOpacity, Image, TextInput, ActivityIndicator, Alert, Dimensions, ScrollView, Pressable, Keyboard, Platform, Linking, PermissionsAndroid, KeyboardAvoidingView } from 'react-native'
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import controller from '../../utils/controller/_index'
import { navigate } from '../../screens/_index';
import { _appScreens } from '../../screens/_names';
import PagerView from 'react-native-pager-view';
import { useSelector } from 'react-redux';
import { TimerText } from '../styled';
import IMAGES from '../../constants/Images';
import { checkConsultantFixedSession, followConsultant } from '../../screens/PopularConsultant/PopularConsultantAPI';
import { showToast } from '../../utils/functions/commons';
import DeviceInfo from 'react-native-device-info';
import { getStoreURL } from '../../screens/splash';
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';
import { useIsFocused } from '@react-navigation/native';
import { handlePress } from '../../screens/HomeScreen/home';
import RBSheet from 'react-native-raw-bottom-sheet';
import { AvailableSessions } from '../../screens/PopularConsultant/ConsultantDetailPage';
import MainButton from '../ButtonComponent/MainButton';
import { checkMicrophonePermission } from '../checkPermission';
import { PERMISSIONS, request, openSettings } from 'react-native-permissions';
import { addMinutesToTime } from '../../utils/commons';
import BookSessionModal from './BookSessionModal';

const { width, height } = Dimensions.get('window');

export function ConsultantViewJSX({ id, closeCons, _rechargeScreenProps }) {
    const [loading, setLoading] = useState(false);
    const pagerRef = useRef(null);
    const [profileImage, setProfileImage] = useState(null);
    const [activeState, setActiveState] = useState(0);
    const [keyboardClicked, setKeyboardClicked] = useState(false);
    const minimumRechargeAmount = useSelector(it => it?.user?.minimumRechargeAmount);
    const minimumRechargeForFirstConsultancy = useSelector(it => it?.user?.minimumRechargeForFirstConsultancy);
    const [bookedSession, setBookedSession] = useState([]);
    const textMessages = useSelector(state => state.app.textMessages);
    const { user, ...userSeedInfo } = useSelector(state => state.user);
    const [selectedDuration, setSelectedDuration] = useState(15);
    const [selectedTime, setSelectedTime] = useState(null);
    const isFocused = useIsFocused();
    const consultantModalRef = useRef();
    const [slotStart, setSlotStart] = useState('');
    const [state, setState] = useState({
        visible: false,
        sessionBookVisible: false,
        loading: false,
        consultant: null,
        isFollowed: false,
        availabilitySessions: null,
        waitlist: null,
        coupon: '',
        couponResponse: null,
        isSystemCoupon: false
    });
    const [insufficientBalanceModal, setInsufficientBalanceModal] = useState({
        visible: false,
        title: '',
        message: '',
        message2: '',
        onCancel: null,
        onRecharge: null
    });


    const closeConsModal = useCallback(() => {
        consultantModalRef.current?.close();
        setState({
            visible: false,
            sessionBookVisible: false,
            loading: false,
            consultant: null,
            isFollowed: false,
            coupon: '',
            couponResponse: null
        });
        closeCons();
    }, []);

    const checkConsultantFixedSessionAvailability = (id) => {
        checkConsultantFixedSession({
            consultantId: id,
        })
            .then(it => {
                setSlotStart(it?.result)
            })
            .catch(err => {
                console.log('error checkConsultantFixedSession', err);
            })
    }

    const bookSessionHandler = () => {
        closeConsModal()
        // check is user has enough coins 
        const discount = { 15: 0.2, 30: 0.15, 60: 0.1 }[selectedDuration] || 0,
            discountedPrice = ((state?.consultant?.price?.default * selectedDuration) * (1 - discount)).toFixed(2);

        if (user?.wallet < Math.ceil(discountedPrice)) {
            Alert.alert('Insufficient Coins', `Need ${Math.ceil(discountedPrice) - user?.wallet} more coins to book this session`);
            return;
        }

        setLoading(true);
        const _day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
        const _screenProps = {
            mode: 'session-book',
            slotDay: _day.toLowerCase(),
            duration: selectedDuration,
            slotTime: {
                from: selectedTime,
                to: addMinutesToTime(selectedTime, selectedDuration)
            },
            consultantId: id,
            hideLeftHeaderOptions: true
        };
        setState(prev => ({ ...prev, sessionBookVisible: true }));
        setSelectedTime(null);
        navigate('app', { screen: _appScreens.requestForm, params: _screenProps })
        setLoading(false);
    }

    const checkMicrophonePermissionForCall = async () => {
        const hasMicrophonePermission = await checkMicrophonePermission();

        if (!hasMicrophonePermission) {
            let permissionGranted = false;
            try {
                if (Platform.OS === 'ios') {
                    const audioStatus = await request(PERMISSIONS.IOS.MICROPHONE);

                    if (audioStatus === 'granted') {
                        permissionGranted = true;
                    } else if (audioStatus === 'blocked') {
                        Alert.alert(
                            'Microphone Permission Required',
                            'Microphone access is blocked. Please enable it in Settings to use audio calls.',
                            [
                                {
                                    text: 'Cancel',
                                    style: 'cancel'
                                },
                                {
                                    text: 'Open Settings',
                                    onPress: () => openSettings()
                                }
                            ]
                        );
                        return false;
                    } else {
                        permissionGranted = false;
                    }
                } else {
                    console.log('Requesting Android microphone permission...');
                    const granted = await PermissionsAndroid.request(
                        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                        {
                            title: 'Microphone Permission',
                            message: 'This app needs access to your microphone to make audio calls.',
                            buttonNeutral: 'Ask Me Later',
                            buttonNegative: 'Cancel',
                            buttonPositive: 'OK',
                        }
                    );
                    console.log('Android permission result:', granted);

                    if (granted === PermissionsAndroid.RESULTS.GRANTED) {
                        permissionGranted = true;
                    } else if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
                        // Permission is permanently denied, show alert to go to settings
                        Alert.alert(
                            'Microphone Permission Required',
                            'Microphone access is blocked. Please enable it in Settings to use audio calls.',
                            [
                                {
                                    text: 'Cancel',
                                    style: 'cancel'
                                },
                                {
                                    text: 'Open Settings',
                                    onPress: () => openSettings()
                                }
                            ]
                        );
                        return false;
                    } else {
                        permissionGranted = false;
                    }
                }
            } catch (error) {
                console.error('Error requesting microphone permission:', error);
                permissionGranted = false;
            }

            if (!permissionGranted) {
                showToast('Microphone permission is required to use audio calls.');
                return false;
            }
        }

        return true;
    };

    const handleAction = useCallback(async (type, metaInfo) => {
        if (type === 'follow') {
            // Immediate visual feedback
            const wasFollowed = state.isFollowed;
            setState(prev => ({ ...prev, isFollowed: !wasFollowed }));

            let formData = new FormData();
            formData.append('type', 'FOLLOW');
            formData.append('consultantId', id);
            formData.append('userId', user?._id);
            formData.append('userType', 'user');
            followConsultant(formData)
                .then(it => {
                    if (it?.success) {
                        if (!wasFollowed) showToast('Follow successfully');
                    } else {
                        // Revert the state if API call failed
                        setState(prev => ({ ...prev, isFollowed: wasFollowed }));
                    }
                })
                .catch(err => {
                    // Revert the state if API call failed
                    setState(prev => ({ ...prev, isFollowed: wasFollowed }));
                });

        } else if (type === 'coupon') {
            const { success, message, data } = await controller.sessions.couponStatus({
                consultantId: id,
                coupon: state.coupon
            });
            if (!success) {
                return showToast(message || 'Something went wrong')
            } else {
                setState(prev => ({
                    ...prev,
                    coupon: '',
                    couponResponse: null,
                    isSystemCoupon: false
                }));
            }
            showToast(message || 'Coupon applied successfully')
            if (success) {
                setState(prev => ({
                    ...prev,
                    couponResponse: data,
                    isSystemCoupon: Boolean(data?.couponType === 'COUPON')
                }));
            }
        } else if (type === 'requestForm') {
            const _screenProps = {
                ...metaInfo,
                consultantId: state.consultant._id,
                coupon: state.couponResponse ? state.couponResponse._id : null,
                bookType: metaInfo.bookType,
                bookTypeDiscount: metaInfo?.bookTypeDiscount || null,
                hideLeftHeaderOptions: true
            };

            const { success, data, message } = await controller.auth.verifyToken();
            const { APP_VERSION, TYPE_OF_UPDATE } = data.appDetails;
            const currentVersion = DeviceInfo.getVersion();
            console.log('APP_VERSION : ', APP_VERSION);
            console.log('currentVersion : ', currentVersion);
            if (success && currentVersion !== APP_VERSION) {
                if (TYPE_OF_UPDATE === 'force') {
                    Alert.alert(
                        'Update Required',
                        'We need you to update the app to continue',
                        [
                            {
                                text: 'Update',
                                onPress: () => {
                                    Linking.openURL(getStoreURL());
                                }
                            },
                            {
                                text: 'Cancel',
                                style: 'cancel',
                                onPress: () => { }
                            }
                        ]
                    );
                    return;
                } else {
                    // Non-force update - show alert and handle user choice
                    return new Promise((resolve) => {
                        Alert.alert(
                            'Update Available',
                            'A new version is available',
                            [
                                {
                                    text: 'Update',
                                    onPress: () => {
                                        Linking.openURL(getStoreURL());
                                        resolve(false); // Exit the function when user chooses update
                                    }
                                },
                                {
                                    text: 'Cancel',
                                    style: 'cancel',
                                    onPress: () => {
                                        // Continue with the original flow when user cancels
                                        resolve(true);
                                    }
                                }
                            ]
                        );
                    }).then(async (shouldContinue) => {
                        if (!shouldContinue) {
                            return;
                        }
                        // Only continue if user didn't choose update (or if they did, this won't execute due to app store redirect)
                        navigate('app', { screen: _appScreens.requestForm, params: _screenProps })
                        closeConsModal()
                    });
                }
            }

            navigate('app', { screen: _appScreens.requestForm, params: _screenProps })
            closeConsModal()
        } else if (type === 'session-book') {
            const _screenProps = {
                ...metaInfo,
                consultantId: state.consultant._id,
                hideLeftHeaderOptions: true
            };
            navigate('app', { screen: _appScreens.requestForm, params: _screenProps })
            closeConsModal()
        }
    }, [state]);

    // Dynamically replace placeholders using regex
    const _minimumRechargeAmount1 = (textMessages?.insufficient_balance_info_1 || "You need at least {coin} coins to start a chat with {consultant_name}")
        .replace(/{\s*coin\s*}/g, minimumRechargeAmount)
        .replace(/{\s*consultant_name\s*}/g, state?.consultant?.accountName || '');
    const _minimumRechargeAmount2 = textMessages?.insufficient_balance_info_2

    const renderContent = useMemo(() => {
        const { consultant, isFollowed, loading } = state;
        if (loading) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#CC4D4D" />
                </View>
            );
        }
        if (!consultant) return null;

        const buttons = [
            { type: 'Chat', key: 'chat', status: consultant.sessionsStatus?.isChatLive, price: consultant.price?.default },
            { type: 'Audio Call', key: 'audio', status: consultant.sessionsStatus?.isVoiceLive, price: consultant.price?.default },

            // { type: 'Video Call', key: 'video', status: consultant.sessionsStatus?.isVideoLive, price: consultant.price?.default },
        ];

        return (
            <>
                <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
                    <View style={styles.headerSection}>
                        <View style={styles.profileInfo}>
                            <Image
                                source={{ uri: profileImage }}
                                style={styles.profileImage}
                                defaultSource={{ uri: 'https://images.unsplash.com/photo-1511367461989-f85a21fda167' }}
                            />
                            <View style={styles.nameContainer}>
                                <Text style={styles.name}>{consultant.accountName}</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, gap: 12 }}>
                                    <View>
                                        {(state?.waitlist.isBusy) ? <TimerText
                                            seconds={state?.waitlist?.totalEstimatedTime}
                                            style={{ fontSize: 10, fontWeight: 'bold', color: '#222' }}
                                            onCompleteText={'Available'}
                                        /> : <Text style={{ fontSize: 10, color: '#888', fontWeight: '600' }}>Available</Text>}
                                        <Text style={{ fontSize: 10, color: '#888', fontWeight: '600' }}>Estimated wait time</Text>
                                    </View>
                                    <View style={{ width: 1, height: 18, backgroundColor: '#eee', marginHorizontal: 2 }} />
                                    <View>
                                        <Text style={{ fontSize: 10, color: '#000', fontWeight: '600' }}>{state?.waitlist?.waitlistCount ?? 0}</Text>
                                        <Text style={{ fontSize: 10, color: '#888', fontWeight: '600' }}>Users in Queue</Text>
                                    </View>
                                </View>
                            </View>
                        </View>

                        <View style={styles.statusContainer}>
                            <TouchableOpacity
                                onPress={() => handleAction('follow')}
                                style={[styles.followButton, isFollowed && styles.followingButton]}>
                                <Text style={[styles.followButtonText, isFollowed && styles.followingButtonText]}>
                                    {isFollowed ? 'Following' : 'Follow'}
                                </Text>
                            </TouchableOpacity>
                            <Text style={[styles.statusText, { color: consultant.sessionsStatus?.isVoiceLive || consultant.sessionsStatus?.isChatLive ? '#4CAF50' : '#757575' }]}>
                                {(state?.waitlist?.isBusy === true) ? 'Busy' : consultant.sessionsStatus?.isVoiceLive || consultant.sessionsStatus?.isChatLive ? 'Online' : 'Offline'}
                            </Text>
                        </View>
                    </View>

                    <PagerView
                        style={{ flex: 1, height: height * 0.3 }}
                        ref={pagerRef}
                        initialPage={activeState}
                        scrollEnabled={false}
                        onPageSelected={(e) => {
                            const targetStep = e.nativeEvent.position;
                            setActiveState(targetStep);
                        }}
                    >
                        <View style={{ flex: 1 }} key="0">
                            <ScrollView
                                style={{ flex: 1 }}
                                contentContainerStyle={{ paddingBottom: 5 }}
                                showsVerticalScrollIndicator={false}
                            >
                                <View style={styles.callButtons}>
                                    {buttons.map((btn, idx) => {
                                        const { text: _price, bookType, bookTypeDiscount } = getFinalPrice({
                                            mode: btn.key,
                                            userSeedInfo,
                                            consultant,
                                            coupon: state?.couponResponse || null,
                                            textMessages
                                        });
                                        return (
                                            <TouchableOpacity
                                                onPress={async () => {
                                                    let isMinimumBalance = false;
                                                    let requiredBalance = 0;

                                                    if (state?.coupon && state?.couponResponse && state?.couponResponse?.couponType === 'COUPON') {
                                                        requiredBalance = state?.consultant.price.default * (1 - (state?.couponResponse?.couponDiscount || 0) / 100) * 5;
                                                        isMinimumBalance = (user?.wallet || 0) < requiredBalance;
                                                    } else if (btn.key == 'chat' && bookType == 'DEFAULT') {
                                                        isMinimumBalance = (user?.wallet) / (state?.consultant.price.default) < 5;
                                                        requiredBalance = state?.consultant.price.default * 5;
                                                    } else if (btn.key == 'audio' && bookType == 'DEFAULT') {
                                                        isMinimumBalance = (user?.wallet) / (state?.consultant.price.default) < 5;
                                                        requiredBalance = state?.consultant.price.default * 5;
                                                    } else if (bookType == '1COINPERMIN_ENDLESS') {
                                                        if (btn.key == 'chat') {
                                                            requiredBalance = minimumRechargeForFirstConsultancy?.chatSessionTime || 5;
                                                            isMinimumBalance = (user?.wallet) < requiredBalance;
                                                        } else if (btn.key == 'audio') {
                                                            requiredBalance = minimumRechargeForFirstConsultancy?.AudioSessionTime || 5;
                                                            isMinimumBalance = (user?.wallet) < requiredBalance;
                                                        } else {
                                                            isMinimumBalance = (user?.wallet) < 5;
                                                            requiredBalance = 5;
                                                        }
                                                    } else if (bookType == '5COINSPERMINUTE' || bookType == '5COINSPERMIN_ENDLESS') {
                                                        isMinimumBalance = (user?.wallet) < 25;
                                                        requiredBalance = 25;
                                                    }
                                                    if (isMinimumBalance) {
                                                        setInsufficientBalanceModal({
                                                            visible: true,
                                                            title: 'Insufficient Balance',
                                                            message: _minimumRechargeAmount1,
                                                            message2: _minimumRechargeAmount2,
                                                            onCancel: () => {
                                                                console.log('Cancel Pressed')
                                                            },
                                                            onRecharge: () => {
                                                                navigate('app', {
                                                                    screen: _appScreens.topUp,
                                                                    params: {
                                                                        ..._rechargeScreenProps,
                                                                    }
                                                                })
                                                                closeConsModal()
                                                            }
                                                        });
                                                        return;
                                                    }
                                                    if (btn.status) {
                                                        // Check microphone permission for audio calls
                                                        if (btn.key === 'audio') {
                                                            const hasPermission = await checkMicrophonePermissionForCall();
                                                            if (!hasPermission) {
                                                                return;
                                                            }
                                                        }
                                                        handleAction('requestForm', { mode: btn.key, bookType, bookTypeDiscount })
                                                    } else {
                                                        Alert.alert(state?.waitlist?.isBusy ? 'Consultant is Busy' : 'Consultant is not online?', 'You can join there waitlist.', [
                                                            {
                                                                text: 'Decline',
                                                                onPress: () => console.log('Cancel Pressed'),
                                                                style: 'cancel',
                                                            },
                                                            {
                                                                text: 'Join Waitlist', onPress: () => {
                                                                    handleAction('requestForm', { mode: btn.key, bookType, bookTypeDiscount, ConsultantOff: !state?.waitlist?.isBusy })
                                                                }
                                                            },
                                                        ]);
                                                    }
                                                }}
                                                key={idx}
                                                style={[styles.callButton, {
                                                    backgroundColor: btn.status
                                                        ? (consultant.sessionsStatus?.isCallLive || consultant.sessionsStatus?.isChatLive || consultant.sessionsStatus?.isVideoLive || consultant.isActive == 'online' ? '#4CAF50' : '#CC4D4D')
                                                        : '#E67676'
                                                }]}
                                            >
                                                <Text style={styles.callButtonText}>{btn.type}</Text>
                                                <View style={{ flexDirection: 'row', gap: 12 }}>
                                                    <Text style={[styles.priceText]}>{_price} </Text>
                                                </View>
                                            </TouchableOpacity>
                                        )
                                    })}

                                    {(userSeedInfo?.totalConsultationTaken == 1) && <View>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 16 }}>
                                            <View style={{ flex: 1, height: 1, backgroundColor: '#191919', opacity: 0.2 }} />
                                            <Text style={{ marginHorizontal: 12, color: '#191919', fontWeight: '600', fontSize: 16, opacity: 0.65 }}>or</Text>
                                            <View style={{ flex: 1, height: 1, backgroundColor: '#191919', opacity: 0.2 }} />
                                        </View>
                                        <TouchableOpacity
                                            onPress={async () => {
                                                let isMinimumBalance = (user?.wallet < 99);
                                                const requiredBalance = 99;

                                                if (isMinimumBalance) {
                                                    setInsufficientBalanceModal({
                                                        visible: true,
                                                        title: 'Insufficient Balance',
                                                        message: `You need at least ${requiredBalance} coins of balance to start a chat with ${state?.consultant.accountName}.\n\n Tip : 90% of users consult for 10 minutes or longer.`,
                                                        onCancel: () => {
                                                            console.log('Cancel Pressed')
                                                        },
                                                        onRecharge: () => {
                                                            navigate('app', {
                                                                screen: _appScreens.topUp,
                                                                params: {
                                                                    ..._rechargeScreenProps,
                                                                }
                                                            })
                                                            closeConsModal()
                                                        }
                                                    });
                                                    return;
                                                }

                                                handleAction('requestForm', { mode: "chat", bookType: '99FORINFINITE', bookTypeDiscount: 0 })
                                            }}
                                            key="limitless-consultation"
                                            style={{
                                                borderColor: '#E1E1E1',
                                                borderWidth: 1,
                                                backgroundColor: '#fff',
                                                borderRadius: 12,
                                                paddingVertical: 17,
                                                paddingHorizontal: 18,
                                                flexDirection: 'row',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                marginHorizontal: 6,
                                                marginTop: 4,
                                                shadowColor: '#000',
                                                shadowOpacity: 0.07,
                                                shadowOffset: { width: 0, height: 2 },
                                                shadowRadius: 4,
                                                elevation: 1
                                            }}
                                        >
                                            <Text style={{
                                                fontSize: 16,
                                                color: '#181818',
                                                fontWeight: '500',
                                                flex: 1,
                                                textAlign: 'left'
                                            }}>
                                                Limitless Consultation
                                            </Text>
                                            <Text style={{
                                                fontSize: 17,
                                                color: '#181818',
                                                fontWeight: '600',
                                                textAlign: 'right'
                                            }}>
                                                99{' '}
                                                <Image
                                                    source={IMAGES.VEDIC_COIN}
                                                    style={{ width: 20, height: 20, resizeMode: 'contain', marginLeft: 4 }}
                                                />
                                            </Text>
                                        </TouchableOpacity>
                                    </View>}
                                </View>
                                <Image
                                    source={{ uri: IMAGES.CONSULTANT_VIEW_BOTTOM_HERO }}
                                    style={{
                                        width: '90%', height: 35, resizeMode: 'cover', marginTop: 6,
                                        alignSelf: 'center'
                                    }}
                                />
                                {/* <TouchableOpacity
                                    onPress={() => {
                                        handlePress();
                                        //   checkConsultantFixedSessionAvailability(id)
                                        // consultantModalRef.current?.close()
                                        // setBookSessionModalVisible(true)
                                        setState(prev => ({ ...prev, sessionBookVisible: true }))
                                    }}
                                    style={[
                                        {
                                            borderWidth: 1,
                                            flexDirection: 'row',
                                            paddingVertical: 18,
                                            paddingHorizontal: 16,
                                            //   marginHorizontal: 24,
                                            marginTop: 19,
                                        },
                                        styles.container4,
                                    ]}>
                                    <View style={{ flex: 1, flexDirection: "column", gap: 20 }}>

                                        <View style={{ flex: 1, flexDirection: "row", gap: 20, position: 'relative', zIndex: 1 }}>
                                            <Image
                                                style={{ width: 18, height: 20, zIndex: 2 }}
                                                resizeMode="contain"
                                                source={IMAGES.BOOKING_SESSION_ICON}
                                            />
                                            <View style={{ flex: 1, position: 'relative', zIndex: 2, flexDirection: "row", justifyContent: "space-between" }}>
                                                <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: COLORS.BLACK, fontWeight: "500" }}>
                                                    Fixed Session
                                                </Text>
                                                <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: "#c92f38" }}> {BookSessionModalVisible ? 'Close' : 'Book Now'}</Text>
                                            </View>

                                            <View style={{
                                                position: 'absolute',
                                                zIndex: 0,
                                                right: width * 0.25,
                                                top: -2
                                            }}>
                                                <View style={{
                                                    backgroundColor: COLORS.PRIMARY_COLOR,// '#ff4757',
                                                    paddingHorizontal: 12,
                                                    paddingVertical: 3,
                                                    paddingBottom: 4,
                                                    transform: [{ rotate: '-10deg' }],
                                                    borderRadius: 12,
                                                    shadowColor: COLORS.GRAY_29,// '#ff4757',
                                                    shadowOffset: {
                                                        width: 0,
                                                        height: 2,
                                                    },
                                                    shadowOpacity: 0.3,
                                                    shadowRadius: 4,
                                                    elevation: 5,
                                                }}>
                                                    <Text style={{
                                                        color: 'white',
                                                        fontSize: 12,
                                                        fontWeight: '600',
                                                        fontFamily: FONTS.FONT_REGULAR,
                                                        textAlign: 'center'
                                                    }}>Must Try</Text>
                                                </View>
                                            </View>
                                        </View>
                                    </View>

                                </TouchableOpacity> */}
                                {/* <View style={styles.couponContainer}>
                                    <TextInput
                                        onFocus={() => {
                                            setKeyboardClicked(true);
                                        }}
                                        onBlur={() => {
                                            setKeyboardClicked(false);
                                        }}
                                        style={styles.couponInput}
                                        value={state.coupon}
                                        onChangeText={(text) => setState(prev => ({ ...prev, coupon: text }))}
                                        placeholder="Enter coupon code"
                                        placeholderTextColor="#666"
                                    />
                                    <TouchableOpacity
                                        style={[styles.applyCouponButton, { backgroundColor: state?.couponResponse ? '#D3D3D3' : '#c92f38' }]}
                                        onPress={() => handleAction('coupon')}
                                    >
                                        <Text style={styles.applyCouponText}>{state?.couponResponse ? 'Applied' : 'Apply'}</Text>
                                    </TouchableOpacity>
                                </View> */}
                            </ScrollView>
                        </View>
                        <View key="1" style={{ flex: 1 }}>
                            <TouchableOpacity
                                style={styles.backButton}
                                onPress={() => pagerRef.current?.setPage(0)}
                            >
                                <Text style={styles.backButtonText}>← Back</Text>
                            </TouchableOpacity>
                            <ScrollView
                                style={{ flex: 1 }}
                                contentContainerStyle={{ paddingBottom: 20 }}
                                showsVerticalScrollIndicator={false}
                                bounces={true}
                            >
                                <View style={styles.scheduleContainer}>
                                    {Object.entries(consultant?.availabilitySessions || {}).map(([day, slots]) => (
                                        <View key={day} style={styles.dayContainer}>
                                            <Text style={styles.dayText}>{day.charAt(0).toUpperCase() + day.slice(1)}</Text>
                                            <View style={styles.slotsContainer}>
                                                {slots.map((slot, idx) => {
                                                    const isOccupied = state?.availabilitySessions?.find(s => s.slotDay == day && s.slotTime.from == slot.from && s.slotTime.to == slot.to)
                                                    return <Pressable onPress={() => {
                                                        if (isOccupied) {
                                                            return showToast('Slot is already occupied')
                                                        }
                                                        handleAction('session-book', { mode: 'session-book', slotDay: day, slotTime: slot })
                                                    }}
                                                        key={`${day}-${slot.from}-${slot.to}`}
                                                        style={[styles.slotItem, isOccupied && styles.occupiedSlot]}>
                                                        <Text style={styles.timeText}>{slot.from} - {slot.to}</Text>
                                                        <Text style={styles.durationText}>
                                                            {getDuration(slot.from, slot.to)} min {isOccupied && <Text style={{ color: 'white', fontSize: 7 }}>Occupied</Text>}
                                                        </Text>
                                                    </Pressable>
                                                })}
                                            </View>
                                        </View>
                                    ))}
                                </View>
                            </ScrollView>
                        </View>
                    </PagerView>
                </KeyboardAvoidingView>
            </>
        );
    }, [state, handleAction]);

    useEffect(() => {
        const fetchConsultant = async () => {
            setState(prev => ({ ...prev, loading: true }));
            const { success, data } = await controller.commons.consultantDetails(id);
            if (success) {
                setProfileImage(data?.profileImage);
                setState(prev => ({
                    ...prev,
                    consultant: data.consultant,
                    profileImage: data?.profileImage,
                    isFollowed: data?.userConsRel?.isUserFollowed || false,
                    availabilitySessions: data?.consultantSlotsBook || null,
                    waitlist: data?.waitlistStatus || null,
                    visible: true,
                    loading: false
                }));
                consultantModalRef.current?.open();

                const _availableCoupon = await controller.commons.availableCoupon();
                if (_availableCoupon?.success && _availableCoupon?.data?.coupon !== null) {
                    setState(prev => ({
                        ...prev,
                        coupon: _availableCoupon?.data.coupon.code,
                        couponResponse: _availableCoupon?.data.coupon
                    }));
                }
            } else {
                setState(prev => ({ ...prev, loading: false }));
            }
        };
        fetchConsultant();
        checkConsultantFixedSession({
            consultantId: id,
        })
            .then(it => {
                // Filter sessions for today only
                const today = new Date();
                const filteredSessions = it?.result?._fixedSession?.filter(session => {
                    const sessionDate = new Date(session.date);
                    return sessionDate.toDateString() === today.toDateString() && session.status == 'waiting';
                });
                setBookedSession(filteredSessions);
            })
            .catch(err => {
                console.log('sesson response error : ', err)
            });
    }, [id, isFocused]);

    return (
        <>
            <Modal
                visible={state.visible}
                transparent
                animationType="slide"
                onRequestClose={closeConsModal}
            >
                <TouchableOpacity
                    style={styles.modalContainer}
                    activeOpacity={1}
                    onPress={closeConsModal}>
                    <TouchableOpacity
                        activeOpacity={1}
                        onPress={(e) => e.stopPropagation()}
                        style={[
                            styles.bottomSheet,
                            {
                                maxHeight: height * 0.95,
                                // height: (userSeedInfo?.totalConsultationTaken == 1) ? height * 0.45 : height * 0.3,
                                height: (userSeedInfo?.totalConsultationTaken == 1) ? 440 : 320
                            }
                        ]}
                    >
                        <View style={styles.bottomSheetHandle} />
                        {renderContent}
                    </TouchableOpacity>
                </TouchableOpacity>

                <BookSessionModal
                    BookSessionModalVisible={state.sessionBookVisible}
                    slotStart={slotStart}
                    selectedDuration={selectedDuration}
                    setSelectedDuration={setSelectedDuration}
                    setSelectedTime={setSelectedTime}
                    setBookSessionModalVisible={(_value) => setState(prev => ({ ...prev, sessionBookVisible: _value }))}
                    selectedTime={selectedTime}
                    state={state}
                    onBookSession={bookSessionHandler}
                    loading={loading}
                    bookedSession={bookedSession}
                />

                {/* Custom Insufficient Balance Modal */}
                <Modal
                    visible={insufficientBalanceModal.visible}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setInsufficientBalanceModal(prev => ({ ...prev, visible: false }))}
                >
                    <TouchableOpacity
                        style={styles.alertOverlay}
                        activeOpacity={1}
                        onPress={() => setInsufficientBalanceModal(prev => ({ ...prev, visible: false }))}
                    >
                        <TouchableOpacity
                            activeOpacity={1}
                            onPress={(e) => e.stopPropagation()}
                            style={styles.alertContainer}
                        >
                            <Text style={styles.alertTitle}>{insufficientBalanceModal.title}</Text>
                            <Text style={styles.alertMessage}>{insufficientBalanceModal.message}</Text>
                            <Text style={styles.alertMessage2}><Text style={{ fontWeight: '600' }}>Tip : </Text>{insufficientBalanceModal.message2}</Text>
                            <View style={styles.alertButtonContainer}>
                                <TouchableOpacity
                                    style={[styles.alertButton, styles.alertCancelButton]}
                                    onPress={() => {
                                        if (insufficientBalanceModal.onCancel) {
                                            insufficientBalanceModal.onCancel();
                                        }
                                        setInsufficientBalanceModal(prev => ({ ...prev, visible: false }));
                                    }}
                                >
                                    <Text style={styles.alertCancelButtonText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.alertButton, styles.alertRechargeButton]}
                                    onPress={() => {
                                        if (insufficientBalanceModal.onRecharge) {
                                            insufficientBalanceModal.onRecharge();
                                        }
                                        setInsufficientBalanceModal(prev => ({ ...prev, visible: false }));
                                    }}
                                >
                                    <Text style={styles.alertRechargeButtonText}>Recharge</Text>
                                </TouchableOpacity>
                            </View>
                        </TouchableOpacity>
                    </TouchableOpacity>
                </Modal>

            </Modal>
        </>
    );
}

const getDuration = (from, to) => {
    const [fromHour, fromMin] = from.split(':').map(Number);
    const [toHour, toMin] = to.split(':').map(Number);

    let duration = (toHour * 60 + toMin) - (fromHour * 60 + fromMin);
    if (duration < 0) {
        duration += 24 * 60; // Add 24 hours if the time crosses midnight
    }
    return duration;
};

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    bottomSheet: {
        backgroundColor: 'white',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        // Add smooth transition
        transition: Platform.OS === 'ios' ? 'all 0.3s ease' : undefined,
    },
    container4: {
        borderRadius: 12,
        backgroundColor: '#FFF',
        ...Platform.select({
            ios: {
                shadowColor: 'rgba(0, 0, 0, 0.10)',
                shadowOffset: { width: 1, height: 1 },
                shadowOpacity: 1,
                shadowRadius: 3,
            },
            android: {
                elevation: 3,
            },
        }),
    },
    bottomSheetHandle: {
        width: 40,
        height: 4,
        backgroundColor: '#e0e0e0',
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 20,
    },
    loadingContainer: {
        padding: 40,
        alignItems: 'center'
    },
    headerSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    profileInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    profileImage: {
        width: 60,
        height: 60,
        borderRadius: 30,
        marginRight: 12,
    },
    nameContainer: { flex: 1 },
    name: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1a1a1a',
        marginBottom: 4,
    },
    location: {
        fontSize: 14,
        color: '#666',
    },
    statusContainer: {
        alignItems: 'flex-end',
        gap: 8,
    },
    followButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#C54141',
    },
    followingButton: { backgroundColor: '#C54141' },
    followButtonText: {
        color: '#C54141',
        fontSize: 14,
        fontWeight: '600',
    },
    followingButtonText: { color: 'white' },
    statusText: {
        fontSize: 14,
        fontWeight: '600',
    },
    callButtons: { gap: 12 },
    callButton: {
        backgroundColor: '#CC4D4D',
        padding: 16,
        borderRadius: 4,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    callButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: '600',
    },
    priceText: {
        color: 'white',
        fontSize: 14,
    },
    couponContainer: {
        marginTop: 20,
        flexDirection: 'row',
        gap: 10
    },
    couponInput: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 4,
        padding: 10,
        color: '#666'
    },
    applyCouponButton: {
        padding: 12,
        paddingHorizontal: 20,
        borderRadius: 4,
        justifyContent: 'center'
    },
    applyCouponText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    aboutSection: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1a1a1a',
        marginBottom: 10,
    },
    aboutText: {
        fontSize: 14,
        color: '#666',
        lineHeight: 20,
    },
    expertiseSection: {
        marginBottom: 20,
    },
    expertiseTags: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    expertiseTag: {
        backgroundColor: '#f0f0f0',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    expertiseTagText: {
        color: '#666',
        fontSize: 14,
    },
    backButton: {
        marginBottom: 15,
        paddingVertical: 8,
    },
    backButtonText: {
        color: '#CC4D4D',
        fontSize: 16,
        fontWeight: '600',
    },
    scheduleContainer: {
        gap: 20,
    },
    dayContainer: {
        backgroundColor: '#f8f8f8',
        borderRadius: 8,
        padding: 12,
    },
    dayText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1a1a1a',
        marginBottom: 8,
    },
    slotsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    slotItem: {
        backgroundColor: '#CC4D4D',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 4,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    occupiedSlot: {
        backgroundColor: '#E67676',
    },
    timeText: {
        color: 'white',
        fontSize: 14,
        fontWeight: '500',
    },
    durationText: {
        color: 'white',
        fontSize: 12,
        opacity: 0.8,
    },
    // Custom Alert Modal Styles
    alertOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    alertContainer: {
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 20,
        minWidth: 280,
        maxWidth: 420,
        alignItems: 'center',
        ...Platform.select({
            ios: {
                shadowColor: 'rgba(0, 0, 0, 0.25)',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 1,
                shadowRadius: 8,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    alertTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1a1a1a',
        marginBottom: 12,
        textAlign: 'center',
    },
    alertMessage: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 20,
    },
    alertMessage2: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 20,
        backgroundColor: '#fffbe7',
        borderRadius: 6,
        boxShadow: '0px 4px 12px rgba(255, 223, 93, 0.3)', // web only, for RN use shadow* props below
        ...Platform.select({
            ios: {
                shadowColor: '#ffd600',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.18,
                shadowRadius: 8,
            },
            android: {
                elevation: 5,
            },
        }),
        paddingVertical: 6,
        paddingHorizontal: 10,
    },
    alertButtonContainer: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    alertButton: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    alertCancelButton: {
        backgroundColor: '#f0f0f0',
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    alertRechargeButton: {
        backgroundColor: '#c92f38',
    },
    alertCancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666',
    },
    alertRechargeButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'white',
    },
});


const getFinalPrice = ({ mode, userSeedInfo, consultant, coupon, textMessages }) => {
    const renderOfferPrice = (offerType) => {
        const offer = consultant?.offer?.find(e => e?.userType === offerType);
        const discountedPrice = (consultant.price.default * (100 - offer.couponDiscount)) / 100;
        return {
            text: (
                <Text style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ textDecorationLine: 'line-through', fontWeight: '600', fontSize: 14 }}>{consultant?.price.default}</Text> {discountedPrice} {' '}
                    <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{ height: 14, width: 14, marginLeft: 4 }}
                        resizeMode="contain"
                    />{' '}
                    /min
                </Text>
            ),
            discount: offer.couponDiscount
        };
    };

    const isFirst5MinFree = userSeedInfo?.consultancyAccessbilities?.isFirst5MinFree;
    const totalTaken = userSeedInfo?.totalConsultationTaken ?? 0;

    // if (!isFirst5MinFree) {
    //     if (totalTaken === 0 && consultant?.offer?.some(e => e?.userType === "NEWUSERS")) {
    //         const { text, discount } = renderOfferPrice("NEWUSERS");
    //         return { text: text, bookType: 'NEWUSERS', bookTypeDiscount: discount };
    //     }
    //     if (totalTaken > 0 && consultant?.offer?.some(e => e?.userType === "LOYALUSERS")) {
    //         const { text, discount } = renderOfferPrice("LOYALUSERS");
    //         return { text: text, bookType: 'LOYALUSERS', bookTypeDiscount: discount };
    //     }

    //     if (coupon && coupon?.couponType === 'COUPON') {
    //         return {
    //             text: <Text>{coupon.couponDiscount}% off</Text>,
    //             bookType: 'COUPON',
    //             bookTypeDiscount: coupon.couponDiscount
    //         };
    //     }

    //     return {
    //         text: (
    //             <Text style={{ flexDirection: 'row', alignItems: 'center' }}>
    //                 {consultant.price.default} {' '}
    //                 <Image
    //                     source={IMAGES.VEDIC_COIN}
    //                     style={{ height: 14, width: 14, marginLeft: 4 }}
    //                     resizeMode="contain"
    //                 /> {' '}
    //                 /min
    //             </Text>
    //         ),
    //         bookType: 'DEFAULT'
    //     };
    // } else {
    //     // Free 5 min logic

    // }

    if ([0, 1].includes(totalTaken)) {
        if (totalTaken === 0 && (mode === 'chat')) return {
            text: <Text>
                <Text style={{ textDecorationLine: 'line-through', fontWeight: '600', fontSize: 14 }}>
                    {consultant?.price.default}{''}
                    <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{ height: 14, width: 14, marginLeft: 4 }}
                        resizeMode="contain"
                    />
                </Text>

                {'  '}1
                <Image
                    source={IMAGES.VEDIC_COIN}
                    style={{ height: 14, width: 14, marginLeft: 4 }}
                    resizeMode="contain"
                />{' '}/min

                {' '}<Text style={{ fontSize: 14, fontWeight: '600', color: '#fff' }}>{textMessages?.endless_call_message}</Text>
            </Text>,
            bookType: '1COINPERMIN_ENDLESS'
        };
        if (totalTaken === 0 && (mode === 'audio')) return {
            text: <Text>
                <Text style={{ textDecorationLine: 'line-through', fontWeight: '600', fontSize: 14 }}>
                    {consultant?.price.default}{''}
                    <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{ height: 14, width: 14, marginLeft: 4 }}
                        resizeMode="contain"
                    />
                </Text>

                {'  '}5
                <Image
                    source={IMAGES.VEDIC_COIN}
                    style={{ height: 14, width: 14, marginLeft: 4 }}
                    resizeMode="contain"
                />{' '}/min

                {' '}<Text style={{ fontSize: 14, fontWeight: '600', color: '#fff' }}>{textMessages?.endless_call_message}</Text>
            </Text>,
            bookType: '5COINSPERMIN_ENDLESS'
        };
        if ((totalTaken === 1) && (mode == 'chat' || mode == 'audio')) return {
            text: (
                <Text style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ textDecorationLine: 'line-through', fontWeight: '600', fontSize: 14 }}>{consultant?.price.default}</Text>
                    {'  '} 5 {''}
                    <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{ height: 14, width: 14, marginLeft: 4 }}
                        resizeMode="contain"
                    />{' '}
                    /min
                </Text>
            ),
            bookType: '5COINSPERMINUTE'
        };
    } else {
        if (totalTaken === 0 && consultant?.offer?.some(e => e?.userType === "NEWUSERS")) {
            const { text, discount } = renderOfferPrice("NEWUSERS");
            return { text: text, bookType: 'NEWUSERS', bookTypeDiscount: discount };
        }
        if (totalTaken > 0 && consultant?.offer?.some(e => e?.userType === "LOYALUSERS")) {
            const { text, discount } = renderOfferPrice("LOYALUSERS");
            return { text: text, bookType: 'LOYALUSERS', bookTypeDiscount: discount };
        }
        if (coupon && coupon?.couponType === 'COUPON') {
            return {
                text: <Text>
                    <Text style={{ textDecorationLine: 'line-through', fontWeight: '600', fontSize: 14 }}>{consultant?.price.default}</Text>
                    {'  '} {consultant?.price.default * (1 - (coupon?.couponDiscount || 0) / 100)} {''}
                    <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{ height: 14, width: 14, marginLeft: 4 }}
                        resizeMode="contain"
                    />{' '}
                    /min</Text>,
                bookType: 'COUPON',
                bookTypeDiscount: coupon.couponDiscount
            };
        }
    }

    return {
        text: (
            <Text style={{ flexDirection: 'row', alignItems: 'center' }}>
                {consultant.price.default}
                <Image
                    source={IMAGES.VEDIC_COIN}
                    style={{ height: 14, width: 14, marginLeft: 4 }}
                    resizeMode="contain"
                />{' '}
                /min
            </Text>
        ),
        bookType: 'DEFAULT'
    };
}