import React, { useEffect } from 'react'
import { Platform } from 'react-native'
import Video from 'react-native-video';

import controller from '../utils/controller/_index';
import { setUser } from '../store/slices/user';
import { _appScreens } from './_names';
import { useDispatch } from 'react-redux';
import { useIsFocused } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../utils/constants';

const SPLASH_URI = 'https://vedic-meet-bucket.s3.ap-south-1.amazonaws.com/Vedic_Meet/general/splash.mp4';
// const SPLASH_URI = 'https://videos.pexels.com/video-files/29251873/12621636_360_640_30fps.mp4';

export const getStoreURL = () => {
    if (Platform.OS === 'ios') {
        return 'https://apps.apple.com/in/app/consultant-portal/id6745083433';
    } else {
        return 'https://play.google.com/store/apps/details?id=com.vedicmeet.consultant';
    }
};

export default function Screen({ navigation }) {

    const dispatch = useDispatch();
    const isFocused = useIsFocused();

    const getUser = async () => {
        let retryCount = 0;
        let maxRetries = 5;
        let retryTimer = null;

        const attemptGetUser = async () => {

            const token = await AsyncStorage.getItem(STORAGE_KEYS.userToken);
            if (!token) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'login' }],
                });
                return;
            }

            const response = await controller.auth.verifyToken();
            const { success, data, message } = response;

            if (!success && retryCount < maxRetries) {
                retryCount++;
                retryTimer = setTimeout(() => {
                    attemptGetUser();
                }, 2000);
                return;
            }

            if (success && data?.consultant) {
                dispatch(setUser(data.consultant));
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
        if (isFocused) {
            getUser();
        }
        // Optional: add cleanup in case component unmounts during retries
        return () => {
            // No timers to cleanup because retryTimer is closed in local scope
        }
    }, [isFocused]);


    return <Video
        source={{ uri: SPLASH_URI }}
        style={{ height: '100%', flex: 1 }}
        repeat={true}
        resizeMode="cover"
        bufferingStrategy="DependingOnMemory"
    />
}