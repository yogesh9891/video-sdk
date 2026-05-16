import { useState } from 'react';
import { runOnJS } from 'react-native-reanimated';
import { Dimensions } from 'react-native';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export const useReplyMessage = () => {
    const [replyTo, setReplyTo] = useState(null);

    const handleGestureEvent = (event, message) => {
        const DRAG_THRESHOLD = 50; // Minimum drag distance to trigger reply
        
        if (event.translationX < DRAG_THRESHOLD) {
            setReplyTo(message);
        }
    };

    const clearReply = () => {
        setReplyTo(null);
    };

    return {
        replyTo,
        handleGestureEvent,
        clearReply
    };
};