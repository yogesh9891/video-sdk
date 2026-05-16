import { useEffect } from 'react';
import controller from '../utils/controller/_index';
import { Platform, AppState, NativeModules } from 'react-native';
import { store } from '../store/root';
import { useDispatch } from 'react-redux';
import { updateIsCallRecieving } from '../store/slices/app';
import RNCallKeep from 'react-native-callkeep';

const useAppOpens = (isConnected, socket, _state) => {
    const dispatch = useDispatch();
    useEffect(() => {
        const fetchCallStatus = async () => {
            const { data, success } = await controller.home.callsStatus({ type: 'pick' });
            if (success && data) {
                const isAcceptedByConsultantForVOIP = data?.isAcceptedByConsultantForVOIP;
                if (isAcceptedByConsultantForVOIP) {
                    RNCallKeep.endAllCalls();
                }

                // IMPORTANT: IF VOIP CALL IS ACCEPTED BY CONSULTANT FOR FIRST TIME, THEN NO NEED TO SHOW INCOMING CALL
                const _isCallAlreadyAccepted = data?.isAcceptedByConsultant; // for first time it gives false || false, true, true
                if (_isCallAlreadyAccepted) {
                    return;
                }

                const consultantPayload = data?.consultantPayload;
                dispatch(updateIsCallRecieving({
                    isCallRecieving: true,
                    currentCallData: {
                        callUUID: consultantPayload?.callId,
                        callerName: consultantPayload?.callerName,
                        callerImage: consultantPayload?.callerImage,
                        sessionId: consultantPayload?.sessionId,
                        callMode: consultantPayload?.callMode,
                        callType: 'incoming',
                        autoAccept: true,
                        callTimestamp: Date.now(), // Add unique timestamp
                    },
                    isCallOnGoing: null
                }));
            }
        };

        const handleAppStateChange = (nextAppState) => {
            if (nextAppState === 'active' && isConnected && socket && Platform.OS === 'ios') {
                setTimeout(() => {
                    fetchCallStatus();
                }, 500)
            }
        };

        // Check if app is already active when hook mounts
        if (AppState.currentState === 'active' && isConnected && socket && Platform.OS === 'ios') {
            setTimeout(() => {
                fetchCallStatus();
            }, 500)
        }

        // Listen for app state changes
        const subscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            subscription?.remove();
        };
    }, [isConnected, socket, _state]);

    return null;
};

export default useAppOpens;