import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  ongoingCall: false,
  windowVisible: false,
  oncallUser: null,
  onCallLast10Messages: [],
  onCallType: null,
};

const CommunicationSlice = createSlice({
  name: 'communication',
  initialState: initialState,
  reducers: {
    updateOngoingCall: (state, payload) => {
      state.ongoingCall = payload.payload;
    },
    updateWindowVisibility: (state, payload) => {
      state.windowVisible = payload.payload;
      if (payload.payload == false) {
        state.oncallUser = null;
      }
    },
    updateOnCallType: (state, payload) => {
      state.onCallType = payload.payload;
    },
    onlineOnCallUser: (state, payload) => {
      state.oncallUser = payload.payload;
    },
    updateOnCallLast10Messages: (state, payload) => {
      const newMessages = state.onCallLast10Messages.concat(payload.payload);
      state.onCallLast10Messages = newMessages.slice(-10);
    }
  },
});

export const { updateOnCallLast10Messages, updateOngoingCall, updateWindowVisibility, onlineOnCallUser, updateOnCallType } =
  CommunicationSlice.actions;
export default CommunicationSlice.reducer;
