import { View, Text, FlatList, BackHandler, Modal, Animated, ScrollView, Platform } from 'react-native'
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { getConsultantList } from './PopularConsultant/PopularConsultantAPI';
import ConsultantCard from './PopularConsultant/smallComponent.js';
import { useDispatch, useSelector } from 'react-redux';
import controller from '../utils/controller/_index'
import { _appScreens } from './_names.js';
import { navigate } from './_index.js';
import { CongratulationCMP } from './login.js';
import Image from 'react-native-fast-image'
import { COLORS } from '../utils/constant.js';
import { ConsultantViewJSX } from '../components/uniques/consultant-view.js';
import { useIsFocused } from '@react-navigation/native';
import useUnifiedAnalytics from '../hooks/useUnifiedAnalytics.js';
import IMAGES from '../constants/Images.js';
import { getUserDataGraphologyAsync } from '../redux/features/userDetailsSlice.js';

// Optimized timer hook - uses ref to avoid re-renders, only updates when needed
const THIRTY_MINUTES = 30 * 60 * 1000;
const useTimer30Minutes = (fromTime) => {
    const [timer, setTimer] = useState("30:00");
    const intervalRef = useRef(null);

    function formatTimeLeft(ms) {
        const totalSeconds = Math.max(0, Math.floor(ms / 1000));
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        return `${minutes < 10 ? "0" : ""}${minutes}:${seconds < 10 ? "0" : ""
            }${seconds}`;
    }

    useEffect(() => {
        if (!fromTime) return;

        const startTime = new Date(fromTime).getTime();

        function updateTimer() {
            const now = Date.now();

            const elapsed = now - startTime;

            // how many 30-min slots already passed
            const cyclesPassed = Math.floor(elapsed / THIRTY_MINUTES);

            // end of the CURRENT running 30-min slot
            const currentCycleEnd =
                startTime + (cyclesPassed + 1) * THIRTY_MINUTES;

            const msLeft = currentCycleEnd - now;

            setTimer(formatTimeLeft(msLeft));
        }

        updateTimer();
        intervalRef.current = setInterval(updateTimer, 1000);

        return () => clearInterval(intervalRef.current);
    }, [fromTime]);

    return timer;
};



export default function Screen({ navigation, route }) {
    const _need1stFree5Minutes = route?.params?.need1stFree5Minutes;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const dispatch = useDispatch();
    const _isFocused = useIsFocused();
    const { logEvent, logScreenView } = useUnifiedAnalytics();
    const textMessages = useSelector(state => state.app.textMessages);

    useEffect(() => {
        if (_isFocused) {
            dispatch(getUserDataGraphologyAsync());
            logScreenView('ConsultantDirectCallScreen');
        }
    }, [_isFocused]);
    const [shouldShowModal, setShouldShowModal] = useState(() => {
        return _need1stFree5Minutes;
    });
    const [state, setState] = useState({
        coupon: '',
        couponResponse: {}
    });
    const [consultantList, setConsultantList] = useState([]);
    const [loader, setLoader] = useState(true);
    const [viewConsultantFormRequest, setViewConsultantFormRequest] = useState(null);
    const { user: USERINFO } = useSelector(item => item?.user);
    const expiresIn = useTimer30Minutes(USERINFO?.createdAt || new Date());

    // Animation values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    const getList = useCallback(() => {
        const data = {
            page: '1',
            limit: '100',
            search: undefined,
            filter: {
                gender: undefined,
                skills: undefined,//USERINFO.details?.problems[0],
                language: undefined,
                expertise: undefined,// USERINFO.details?.problems[0],
                isOnline: true
            },
            boostType: ['CHAT', 'CALL']
        };

        getConsultantList(data)
            .then(item => {
                if (item?.success) {
                    setLoader(false);
                    // Filter to show only online or busy consultants (exclude offline)
                    const filteredList = item?.result?.list?.filter(consultant => {
                        const sessionsStatus = consultant?.sessionsStatus || {};
                        // Include consultants who have at least one session type active (online or busy)
                        return sessionsStatus.isChatLive === true ||
                            sessionsStatus.isVoiceLive === true
                    }) || [];

                    if (filteredList.length == 0) {
                        navigate('app', {
                            screen: _appScreens.home,
                            params: { screen: 'ConsultancyScreen' }
                        });
                        return;
                    }
                    setConsultantList(filteredList);
                } else if (item?.code == 404) {
                    return;
                }
            })
            .catch(err => {
                console.log("err -> ", err);
            })
            .finally(() => {
                setLoader(false);
            });
    }, []);

    const setAvailableCoupon = useCallback(async () => {
        const _availableCoupon = await controller.commons.availableCoupon();
        if (_availableCoupon?.success && _availableCoupon?.data?.coupon !== null) {
            setState(prev => ({
                ...prev,
                coupon: _availableCoupon?.data.coupon.code,
                couponResponse: _availableCoupon?.data.coupon
            }));
        }
    }, []);

    const topLevelPresshandler = useCallback((consultantItem) => {
        setViewConsultantFormRequest(consultantItem?._consultantWaitlistStatus?.consultantId);
    }, []);

    const showModalWithAnimation = useCallback(() => {
        setIsModalOpen(true);
        // Reset animation values
        fadeAnim.setValue(0);
        scaleAnim.setValue(0.8);

        // Start animations
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 50,
                friction: 7,
                useNativeDriver: true,
            })
        ]).start();
    }, [fadeAnim, scaleAnim]);

    const hideModalWithAnimation = useCallback(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
                toValue: 0.8,
                duration: 200,
                useNativeDriver: true,
            })
        ]).start(() => {
            setIsModalOpen(false);
        });
    }, [fadeAnim, scaleAnim]);

    // Memoized render item for FlatList
    const renderConsultantItem = useCallback(({ item, index }) => {
        return (
            <View style={{ marginHorizontal: 24 }}>
                <ConsultantCard
                    {...{
                        navigation,
                        item: item,
                        index,
                        topLevelPressHandler: topLevelPresshandler
                    }}
                />
            </View>
        );
    }, [navigation, topLevelPresshandler]);

    // Memoized header component to prevent re-renders on timer updates
    const listHeaderComponent = useMemo(() => (
        <View>
            <Text style={{ fontSize: 20, fontWeight: '400', color: '#000', textAlign: 'center' }}>Best Consultants for you</Text>

            {/* Timer Display */}
            <View style={{
                marginTop: 15,
                marginHorizontal: 22,
                borderRadius: 16,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: '#d4f8df',
            }}>
                <View style={{
                    backgroundColor: '#fff',
                    elevation: 1,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.08,
                    shadowRadius: 3,
                    alignItems: 'center',
                    paddingVertical: 14,
                    borderRadius: 16,
                }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' }}>
                        <Image
                            source={IMAGES.VEDIC_COIN}
                            style={{
                                width: 17,
                                height: 17,
                                resizeMode: 'contain',
                                marginRight: 3
                            }}
                        />
                        <Text style={{
                            color: COLORS.black,
                            fontSize: 15,
                            fontWeight: '500',
                            flexDirection: 'row',
                            alignItems: 'baseline',
                            marginTop: -8
                        }}>
                            1/min Offer <Text style={{ fontWeight: '800', color: '#c92f38' }}>Expires in {expiresIn}</Text>  ⏳
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    ), [expiresIn]);

    useEffect(() => {
        const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
            if (_isFocused) {
                // Prevent back navigation only when this screen is focused
                return true;
            }
            // Allow default behavior when screen is not focused
            return false;
        });

        return () => backHandler.remove();
    }, [_isFocused]);

    useEffect(() => {
        if (USERINFO) {
            getList();
            setAvailableCoupon();

            // Show modal with delay if needed
            if (shouldShowModal) {
                const timer = setTimeout(() => {
                    showModalWithAnimation();
                }, 1500); // 1.5 second delay

                return () => clearTimeout(timer);
            }
        }
    }, [USERINFO, _need1stFree5Minutes, shouldShowModal]);

    return <>
        <Modal
            visible={isModalOpen}
            transparent={true}
            animationType="none"
        >
            <Animated.View style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.5)',
                justifyContent: 'center',
                alignItems: 'center',
                opacity: fadeAnim
            }}>
                <Animated.View style={{
                    transform: [{ scale: scaleAnim }]
                }}>
                    <CongratulationCMP
                        continueHandler={() => {
                            hideModalWithAnimation();
                        }}
                        textMessages={textMessages}
                    />
                </Animated.View>
            </Animated.View>
        </Modal>
        <View
            key="1"
            style={{ flex: 1, padding: 10, paddingTop: 70 }}>
            {consultantList?.length > 0 ? (
                <FlatList
                    ListHeaderComponent={listHeaderComponent}
                    contentContainerStyle={{ paddingBottom: 65, paddingTop: 20 }}
                    data={consultantList}
                    refreshing={loader}
                    keyExtractor={(item, index) => item?._id || `consultant-${index}`}
                    renderItem={renderConsultantItem}
                    showsVerticalScrollIndicator={false}
                    removeClippedSubviews={Platform.OS === 'android'}
                    maxToRenderPerBatch={5}
                    windowSize={5}
                    initialNumToRender={5}
                    updateCellsBatchingPeriod={100}
                />
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ flexGrow: 1 }}
                >
                    <View>
                        <Text style={{ fontSize: 20, fontWeight: '400', color: '#000', textAlign: 'center' }}>Best Consultants for you</Text>

                        {/* Timer Display */}
                        <View style={{
                            marginTop: 15,
                            marginHorizontal: 22,
                            borderRadius: 16,
                            overflow: 'hidden',
                            borderWidth: 1,
                            borderColor: '#d4f8df',
                        }}>
                            <View style={{
                                backgroundColor: '#fff',
                                elevation: 1,
                                shadowColor: '#000',
                                shadowOffset: { width: 0, height: 1 },
                                shadowOpacity: 0.08,
                                shadowRadius: 3,
                                alignItems: 'center',
                                paddingVertical: 14,
                                borderRadius: 16,
                            }}>
                                <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' }}>
                                    <Image
                                        source={IMAGES.VEDIC_COIN}
                                        style={{
                                            width: 17,
                                            height: 17,
                                            resizeMode: 'contain',
                                            marginRight: 3
                                        }}
                                    />
                                    <Text style={{
                                        color: COLORS.black,
                                        fontSize: 15,
                                        fontWeight: '500',
                                        flexDirection: 'row',
                                        alignItems: 'baseline',
                                        marginTop: -8
                                    }}>
                                        1/min Offer <Text style={{ fontWeight: '800', color: '#c92f38' }}>Expires in {expiresIn}</Text>  ⏳
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </ScrollView>
            )}
            {viewConsultantFormRequest && <ConsultantViewJSX
                id={viewConsultantFormRequest}
                closeCons={() => { setViewConsultantFormRequest(null) }}
                _rechargeScreenProps={{ from: 'consultant-direct-call' }}
            />}
        </View>
    </>
}