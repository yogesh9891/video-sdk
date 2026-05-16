import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    user: null,
    app: null
};

const userSlice = createSlice({
    name: 'user',
    initialState: initialState,
    reducers: {
        setUser: (state, { payload }) => {
            state.user = payload;
        },
        setAppStore: (state, { payload }) => {
            state.app = payload;
        },
        updateSessionsStatus: (state, { payload }) => {
            state.user.sessionsStatus = payload;
        },
    },
});

export const { setUser, setAppStore, updateSessionsStatus } = userSlice.actions;
export default userSlice.reducer;
