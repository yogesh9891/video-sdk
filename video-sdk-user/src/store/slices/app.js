import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    isCallRecieving: false,
    currentCallData: null,
    isLoading: false,
    hideTopNotification: false,
    topNotificationData: null,
    appActiveStateMode: null,// 'chat', 'voice-call', 'video-call'
    appActiveStateMeta: null,// 'chat', 'voice-call', 'video-call'
    onCall: 'test-call',
    textMessages: {}
};

const appSlice = createSlice({
    name: 'app_state',
    initialState: initialState,
    reducers: {
        toggleTopNotification: (state, { payload }) => {
            const { hideTopNotification } = payload;
            if (hideTopNotification) {
                state.hideTopNotification = hideTopNotification;
            } else {
                state.hideTopNotification = Boolean(!state.hideTopNotification);
            }
        },
        setTopNotificationData: (state, { payload }) => {
            state.topNotificationData = payload;
        },
        setAppModeContected: (state, { payload }) => {
            const { mode, meta, hideTopNotification, topNotificationData } = payload;
            state.appActiveStateMode = mode;
            state.appActiveStateMeta = meta;
            state.hideTopNotification = hideTopNotification || state.hideTopNotification;
            if (topNotificationData) {
                state.topNotificationData = topNotificationData;
            }
        },
        updateIsCallRecieving: (state, { payload }) => {
            if (payload == null) {
                state.isCallRecieving = false;
                state.currentCallData = null;
            } else {
                const { isCallRecieving, currentCallData } = payload;
                state.isCallRecieving = Boolean(isCallRecieving);
                state.currentCallData = currentCallData;
            }
        },
        updateTextMessages: (state, { payload }) => {
            state.textMessages = payload;
        }
    },
});

export const { toggleTopNotification, setAppModeContected, setTopNotificationData, updateIsCallRecieving, updateTextMessages } = appSlice.actions;
export default appSlice.reducer;
