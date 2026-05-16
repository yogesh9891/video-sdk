import { useEffect } from 'react';
import { BackHandler } from 'react-native';

const useBackHandler = (handler) => {
    useEffect(() => {
        const backAction = () => {
            const shouldHandle = handler();
            // Return `true` to indicate the event is handled and prevent default behavior
            // Return `false` to allow default behavior (e.g., exiting the app)
            return shouldHandle;
        };

        const backHandlerListener = BackHandler.addEventListener(
            'hardwareBackPress',
            backAction
        );

        return () => backHandlerListener?.remove();
    }, [handler]);
};

export default useBackHandler;
