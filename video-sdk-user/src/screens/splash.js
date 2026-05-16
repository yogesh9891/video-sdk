import React, { useEffect } from 'react'
import { View, Dimensions, Alert, Linking, Platform, Image } from 'react-native'

import controller from '../utils/controller/_index';
import { setUser, updateUserState } from '../store/slices/user';
import { _appScreens } from './_names';
import { useDispatch } from 'react-redux';
import axiosInstance from '../utils/axios';
import { getStoredTrackingParams } from '../utils/urlTracking';
import useUnifiedAnalytics from '../hooks/useUnifiedAnalytics';
import { initializeReferrerTracking, sendReferrerToBackend } from '../utils/referrerTracking';
import { updateTextMessages } from '../store/slices/app';
import { getDeviceId } from '../utils/devices';
import { COLORS } from '../utils/constant';


export const getStoreURL = () => {
    if (Platform.OS === 'ios') {
        return 'https://apps.apple.com/in/app/vedic-meet-personal-guidance/id6745199967';
    } else {
        return 'https://play.google.com/store/apps/details?id=com.vedicmeet.user';
    }
};

export default function Screen({ navigation }) {
    const dispatch = useDispatch();
    const { identifyUser, logAppLaunch, } = useUnifiedAnalytics();

    const setTextMessages = async () => {
        const response = await axiosInstance.get(`/user/seed/messages`);
        if (response.success) {
            dispatch(updateTextMessages(response.data || {}));
        }
    }
    // Initialize referrer tracking on app launch
    useEffect(() => {
        const initReferrer = async () => {
            try {
                await initializeReferrerTracking();
            } catch (error) {
                console.log('Error initializing referrer tracking:', error);
            }
        };
        initReferrer();
        setTextMessages();
    }, []);

    const getUser = async () => {
        let retryCount = 0;
        let retryInterval;

        const attemptGetUser = async () => {
            const response = await controller.auth.verifyToken();
            const { success, data, message } = response;
            const WaitlistStatusResponse = await axiosInstance.get(`/user/session/waitlist-status`);
            let isReallyNewUser = false;
            if (WaitlistStatusResponse.success) {
                isReallyNewUser = (WaitlistStatusResponse.data.totalConsultationTaken === 0);
            }

            if (WaitlistStatusResponse?.data?.userMasterSettings) {
                dispatch(updateUserState({
                    key: 'minimumRechargeAmount',
                    value: WaitlistStatusResponse?.data?.userMasterSettings?.minimumPaymentAmount || 50
                }));

                dispatch(updateUserState({
                    key: 'minimumRechargeForFirstConsultancy',
                    value: WaitlistStatusResponse?.data?.firstMinimumConsultancyMinutes
                }));
            }

            if (success && data?.user) {
                dispatch(setUser(data.user));

                // Get tracking parameters
                const trackingParams = await getStoredTrackingParams();
                const source = trackingParams?.source || null;

                // Prepare user properties with source tracking
                const userProperties = {
                    'Name': data.user.name,
                    'Identity': data.user.details.phone,
                    'Email': data.user.details?.email || null,
                    'Phone': `+${data.user.details.phonePrefix}${data.user.details.phone}`,
                    'Gender': data.user.details?.gender == 'male' ? 'M' : 'F',
                    'Problems': data.user.details?.problems,
                    'Wallet': data.user.wallet,
                    'Zodiac': data.user.zodiac,
                    'ProfileImage': data.user?.profileImage,
                    'Status': data.user.status,
                    'IsDeleted': false,
                    'Streak': data.user?.streak,
                    'Timezone': 'INDIA',
                    'TodayStreak': data.user?.todayStreak,
                    'UpdatedAt': data.user?.updatedAt,
                    'UserId': data.user?.userId,
                    'VoipToken': data.user.voipToken,
                    'MSG-email': true,
                    'MSG-push': true,
                    'MSG-sms': true,
                    'MSG-whatsapp': true,
                };

                // Add source tracking if available
                if (source) {
                    userProperties['Source'] = source;
                    userProperties['UTM_Source'] = trackingParams?.utm_source || null;
                    userProperties['UTM_Medium'] = trackingParams?.utm_medium || null;
                    userProperties['UTM_Campaign'] = trackingParams?.utm_campaign || null;
                }

                // CLEVER TAP USER LOGIN
                // Identify user with unified analytics (includes source tracking)
                await identifyUser(data.user.details.phone, userProperties);

                // Send referrer data to backend (now that user is logged in)
                try {
                    await sendReferrerToBackend(data.user.details.phone);
                } catch (error) {
                    console.log('Error sending referrer to backend:', error);
                }

                // Backend handles app launch tracking automatically from API calls
                await logAppLaunch({
                    ...userProperties, user_id: data.user.details.phone, fb_mobile_launch_source: 'app',
                    app_launch_timestamp: new Date().toISOString(),
                    manual_trigger: true
                });
                // check is user ongoing consultation
                if (WaitlistStatusResponse?.data?.isUserOnCall) {
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'app', params: { screen: _appScreens.home } }],
                    });
                    return;
                }

                if (isReallyNewUser) {
                    navigation.reset({
                        index: 0,
                        routes: [{
                            name: 'app',
                            params: {
                                screen: _appScreens.consultantDirectCall,
                                params: {
                                    need1stFree5Minutes: true
                                }
                            }
                        }],
                    });
                    return;
                }
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'app', params: { screen: _appScreens.home } }],
                });
            } else {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'login' }],
                });
            }
        };

        // Initial attempt
        attemptGetUser();
    };

    useEffect(() => {
        getUser();
    }, []);


    return (
        <View style={{ flex: 1, backgroundColor: COLORS.PRIMARY_COLOR }}>
            <Image
                source={require('../assets/images/SplashScreen.jpg')}
                style={{ height: '100%', width: '100%', flex: 1 }}
                resizeMode="cover"
            />
        </View>
    )
}