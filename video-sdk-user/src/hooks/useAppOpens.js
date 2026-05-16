import { useEffect } from 'react';
import controller from '../utils/controller/_index';
import { Platform, AppState } from 'react-native';
import { useDispatch } from 'react-redux';
import { updateIsCallRecieving } from '../store/slices/app';
import RNCallKeep from 'react-native-callkeep';

const useAppOpens = (isConnected, socket) => {
    const dispatch = useDispatch();
    useEffect(() => {
        const fetchCallStatus = async () => {
            const { data, success } = await controller.home.callStatus({type:'pick'});
            if (success && data) {
                const isAcceptedByUserForVOIP = data?.isAcceptedByUserForVOIP;
                if(isAcceptedByUserForVOIP){
                    RNCallKeep.endAllCalls();
                }
                const userPayload = data?.userPayload;
                dispatch(updateIsCallRecieving({
                    isCallRecieving: true,
                    currentCallData: {
                        callUUID: userPayload?.callId,
                        callerName: userPayload?.callerName,
                        callerImage: userPayload?.callerImage,
                        sessionId: userPayload?.sessionId,
                        callMode: userPayload?.callMode,
                        callType: 'incoming',
                        autoAccept: true,
                    },
                    isCallOnGoing: null
                }));
            }
        };

        const handleAppStateChange = (nextAppState) => {
            if (nextAppState === 'active' && isConnected && socket && Platform.OS === 'ios') {
                fetchCallStatus();
            }
        };

        // Check if app is already active when hook mounts
        if (AppState.currentState === 'active' && isConnected && socket && Platform.OS === 'ios') {
            fetchCallStatus();
        }

        // Listen for app state changes
        const subscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            subscription?.remove();
        };
    }, [isConnected, socket]);

    return null;
};

export default useAppOpens;